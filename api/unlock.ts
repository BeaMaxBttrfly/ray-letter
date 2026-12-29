import { issueSignedToken, list, presignUrl } from '@vercel/blob'

const PHOTO_PREFIX = 'secret/'
const DISPLAYABLE = /\.(jpe?g|png|webp|gif)$/i
const LINK_LIFETIME_MS = 10 * 60 * 1000
const MAX_ANSWER_LENGTH = 200

type Dependencies = {
  env: Record<string, string | undefined>
  listPhotos: () => Promise<string[]>
  signUrl: (pathname: string) => Promise<string>
}

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

// Phones like to add capitals, curly apostrophes and punctuation.
const normalise = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’‘]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

export function createUnlockHandlers({ env, listPhotos, signUrl }: Dependencies) {
  const settings = () => {
    const question = env.SECRET_QUESTION?.trim()
    const answers = (env.SECRET_ANSWERS ?? '').split('|').map(normalise).filter(Boolean)
    return question && answers.length ? { question, answers } : null
  }
  const unavailable = () => reply({ error: 'The secret is not set up yet.' }, 503)

  return {
    GET(): Response {
      const secret = settings()
      return secret ? reply({ question: secret.question }) : unavailable()
    },

    async POST(request: Request): Promise<Response> {
      const secret = settings()
      if (!secret) return unavailable()

      const body = (await request.json().catch(() => null)) as { answer?: unknown } | null
      const answer = body?.answer
      if (typeof answer !== 'string' || answer.length > MAX_ANSWER_LENGTH) {
        return reply({ error: 'Send an answer.' }, 400)
      }
      if (!secret.answers.includes(normalise(answer))) {
        return reply({ error: 'Not quite.' }, 401)
      }

      try {
        const pathnames = (await listPhotos()).filter((path) => DISPLAYABLE.test(path)).sort()
        return reply({ photos: await Promise.all(pathnames.map(signUrl)) })
      } catch (error) {
        console.error(error)
        return reply({ error: 'The photos could not be loaded.' }, 500)
      }
    },
  }
}

async function listSecretPhotos() {
  const pathnames: string[] = []
  let cursor: string | undefined
  do {
    const page = await list({ prefix: PHOTO_PREFIX, cursor })
    pathnames.push(...page.blobs.map((blob) => blob.pathname))
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  return pathnames
}

async function signPhotoUrl(pathname: string) {
  const validUntil = Date.now() + LINK_LIFETIME_MS
  const token = await issueSignedToken({ pathname, operations: ['get'], validUntil })
  const { presignedUrl } = await presignUrl(token, {
    operation: 'get',
    pathname,
    access: 'private',
    validUntil,
  })
  return presignedUrl
}

export const { GET, POST } = createUnlockHandlers({
  env: process.env,
  listPhotos: listSecretPhotos,
  signUrl: signPhotoUrl,
})
