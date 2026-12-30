import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const script = fileURLToPath(new URL('../scripts/optimise-photos.ts', import.meta.url))
const repository = fileURLToPath(new URL('../', import.meta.url))

async function fixture(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), 'ray-photo-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const input = join(root, 'originals')
  const output = join(root, 'optimised')
  await mkdir(input)
  return { input, output }
}

function run(...args: string[]) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })
}

test('local command shrinks photos, respects orientation and keeps originals intact', async (t) => {
  const { input, output } = await fixture(t)
  const large = await sharp({
    create: { width: 2000, height: 1000, channels: 3, background: '#c45' },
  }).withMetadata({ orientation: 6 }).png().toBuffer()
  const small = await sharp({
    create: { width: 80, height: 120, channels: 3, background: '#acf' },
  }).png().toBuffer()
  await writeFile(join(input, '01.PNG'), large)
  await writeFile(join(input, '02.png'), small)
  await writeFile(join(input, 'notes.txt'), 'Not a photo')

  const result = run(input, output)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual((await readdir(output)).sort(), ['01.webp', '02.webp'])
  const converted = await sharp(await readFile(join(output, '01.webp'))).metadata()
  assert.equal(converted.format, 'webp')
  assert.equal(converted.width, 800)
  assert.equal(converted.height, 1600)
  assert.equal(converted.orientation, undefined)
  assert.equal(converted.exif, undefined)
  assert.ok((await readFile(join(output, '01.webp'))).length < large.length)
  const unchangedSize = await sharp(await readFile(join(output, '02.webp'))).metadata()
  assert.equal(unchangedSize.width, 80)
  assert.equal(unchangedSize.height, 120)
  assert.deepEqual(await readFile(join(input, '01.PNG')), large)
  assert.deepEqual(await readFile(join(input, '02.png')), small)
  assert.match(result.stdout, /Skipped.*notes\.txt/)
  assert.match(result.stdout, /Total:.*bytes.*bytes/)
})

test('local command refuses existing output rather than overwriting files', async (t) => {
  const { input, output } = await fixture(t)
  await sharp({
    create: { width: 40, height: 40, channels: 3, background: '#c45' },
  }).png().toFile(join(input, 'photo.png'))
  await mkdir(output)
  await writeFile(join(output, 'photo.webp'), 'Keep this file')
  const result = run(input, output)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /exist/i)
  assert.equal(await readFile(join(output, 'photo.webp'), 'utf8'), 'Keep this file')
})

test('local command strips stacked image extensions but preserves other dots in names', async (t) => {
  const { input, output } = await fixture(t)
  await sharp({
    create: { width: 40, height: 40, channels: 3, background: '#c45' },
  }).webp().toFile(join(input, 'holiday.2026.JPG.WEBP'))
  const result = run(input, output)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(await readdir(output), ['holiday.2026.webp'])
})

test('local command rejects colliding WebP names before creating output', async (t) => {
  const { input, output } = await fixture(t)
  const image = sharp({
    create: { width: 40, height: 40, channels: 3, background: '#c45' },
  })
  await writeFile(join(input, 'photo.jpg'), await image.jpeg().toBuffer())
  await writeFile(join(input, 'Photo.png'), await image.png().toBuffer())
  const result = run(input, output)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /same.*filename/i)
  await assert.rejects(readdir(output), { code: 'ENOENT' })
})

test('local command rejects repository folders and reports invalid inputs', async (t) => {
  const { input, output } = await fixture(t)
  for (const args of [
    [],
    [input, output, 'unexpected'],
    [input, output],
    [input, input],
    [repository, output],
    [input, join(repository, 'private-photos-output')],
  ]) {
    const result = run(...args)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /Usage:|No supported photos|different|outside.*repository/)
  }
  assert.deepEqual(await readdir(input), [])
})
