import test from 'node:test'
import assert from 'node:assert/strict'
import { createUnlockHandlers } from '../api/unlock.ts'

type Deps = Parameters<typeof createUnlockHandlers>[0]

const env = { SECRET_QUESTION: 'Test question?', SECRET_ANSWERS: "Ray's Café|second one|" }

function setup(overrides: Partial<Deps> = {}) {
  let listed = 0
  const handlers = createUnlockHandlers({
    env,
    listPhotos: async () => { listed++; return ['secret/b.JPG', 'secret/', 'secret/c.heic', 'secret/a.png'] },
    signUrl: async (path) => `signed:${path}`,
    ...overrides,
  })
  const post = (body: string) => handlers.POST(new Request('http://x/api/unlock', { method: 'POST', body }))
  return { handlers, post, listed: () => listed }
}
const answer = (value: string) => JSON.stringify({ answer: value })

test('GET returns only the question', async () => {
  const response = setup().handlers.GET()
  assert.deepEqual(await response.json(), { question: 'Test question?' })
  assert.equal(response.headers.get('cache-control'), 'no-store')
})

test('forgiving match returns signed images in name order', async () => {
  for (const value of ['  RAYS CAFE! ', 'ray’s café', 'Second   one.']) {
    const response = await setup().post(answer(value))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { photos: ['signed:secret/a.png', 'signed:secret/b.JPG'] })
  }
})

test('hyphens and spaces never decide a match', async () => {
  for (const configured of ['Anne-Marie', 'Anne Marie', 'Annemarie']) {
    const { post } = setup({ env: { ...env, SECRET_ANSWERS: configured } })
    for (const value of ['Anne-Marie', 'anne marie', 'Annemarie']) {
      assert.equal((await post(answer(value))).status, 200, `${value} for ${configured}`)
    }
  }
})

test('wrong or blank answers never touch the photos', async () => {
  for (const value of ['nope', '', '   ', '?!']) {
    const { post, listed } = setup()
    assert.equal((await post(answer(value))).status, 401)
    assert.equal(listed(), 0)
  }
})

test('bad bodies are rejected', async () => {
  for (const body of ['not json', 'null', '{}', '{"answer":5}', answer('a'.repeat(201))]) {
    assert.equal((await setup().post(body)).status, 400)
  }
})

test('missing settings lock everything', async () => {
  for (const broken of [{}, { SECRET_QUESTION: 'q' }, { SECRET_ANSWERS: 'a' }]) {
    const { handlers, post } = setup({ env: broken })
    assert.equal(handlers.GET().status, 503)
    assert.equal((await post(answer('a'))).status, 503)
  }
})

test('storage failure does not leak details', async () => {
  const { post } = setup({ listPhotos: async () => { throw new Error('token abc') } })
  const response = await post(answer('second one'))
  assert.equal(response.status, 500)
  assert.doesNotMatch(await response.text(), /abc/)
})
