import { mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SUPPORTED = /(?:\.(?:jpe?g|png|webp|avif|tiff?))+$/i

function isInside(parent: string, child: string) {
  const path = relative(parent, child)
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path))
}

async function main() {
  const args = process.argv.slice(2)
  if (args.length !== 2) {
    throw new Error('Usage: npm run optimise:photos -- "originals-folder" "new-output-folder"')
  }

  const input = await realpath(resolve(args[0]))
  const requestedOutput = resolve(args[1])
  const output = join(await realpath(dirname(requestedOutput)), basename(requestedOutput))
  const repository = await realpath(fileURLToPath(new URL('../', import.meta.url)))
  if (isInside(repository, input) || isInside(repository, output)) {
    throw new Error('Keep private input and output folders outside this repository.')
  }
  if (isInside(input, output)) {
    throw new Error('Use different, non-nested input and output folders.')
  }

  const entries = (await readdir(input, { withFileTypes: true }))
    .sort((a, b) => a.name.localeCompare(b.name))
  const photos = entries
    .filter((entry) => entry.isFile() && SUPPORTED.test(entry.name))
    .map((entry) => ({ name: entry.name, outputName: entry.name.replace(SUPPORTED, '.webp') }))
  if (!photos.length) {
    throw new Error('No supported photos found. Use JPEG, PNG, WebP, AVIF or TIFF.')
  }
  if (new Set(photos.map((photo) => photo.outputName.toLowerCase())).size !== photos.length) {
    throw new Error('Some photos would have the same WebP filename. Rename matching input files before retrying.')
  }
  await mkdir(output)
  for (const entry of entries) {
    if (!entry.isFile() || !SUPPORTED.test(entry.name)) {
      console.log(`Skipped: ${entry.name} (not a supported photo; subfolders are not scanned)`)
    }
  }

  let totalBefore = 0
  let totalAfter = 0
  for (const photo of photos) {
    const original = await readFile(join(input, photo.name))
    const image = sharp(original)
    if (((await image.metadata()).pages ?? 1) > 1) {
      throw new Error(`Animated or multi-page image: ${photo.name}. Convert it separately.`)
    }
    const optimised = await image
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer()
    await writeFile(join(output, photo.outputName), optimised, { flag: 'wx' })
    totalBefore += original.length
    totalAfter += optimised.length
    console.log(`${photo.name}: ${original.length} bytes -> ${optimised.length} bytes`)
    if (optimised.length >= original.length) {
      console.warn(`No size saving for ${photo.name}; keep the smaller original if preferred.`)
    }
  }
  const saving = ((1 - totalAfter / totalBefore) * 100).toFixed(1)
  console.log(`Total: ${totalBefore} bytes -> ${totalAfter} bytes (${saving}% smaller)`)
  console.log(`Copies saved to ${output}. Originals were not changed. Nothing was uploaded.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
