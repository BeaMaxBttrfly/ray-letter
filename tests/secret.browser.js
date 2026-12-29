// Run with a Playwright Page pointed at the Vite app. The API is mocked.
export async function verifySecret(page) {
  const check = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const photo = (width, height) =>
    `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#c45"/></svg>`)}`
  const json = (body, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })

  let requests = 0
  let posts = 0
  let reply
  let delay = 0
  await page.unroute('**/api/unlock')
  await page.route('**/api/unlock', async (route) => {
    requests++
    if (route.request().method() !== 'POST') return route.fulfill(json({ question: 'Mock question?' }))
    posts++
    if (delay) await page.waitForTimeout(delay)
    return route.fulfill(reply)
  })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.reload()
  const link = page.getByRole('button', { name: 'A secret, just for Ray' })
  check(await link.count() === 0 && requests === 0, 'Nothing secret may appear or be requested before opening')
  const envelope = page.getByRole('button', { name: 'Open your envelope' })
  await envelope.click()
  const opened = await envelope.boundingBox()
  await link.click({ timeout: 4000 })
  await page.getByRole('heading', { name: 'Mock question?' }).waitFor({ timeout: 4000 })

  const input = page.getByLabel('Your answer')
  const unlock = page.getByRole('button', { name: 'Unlock' })
  for (const [response, message] of [
    [json({ error: 'x' }, 401), 'Not quite, try again.'],
    [{ status: 429, contentType: 'text/plain', body: 'Too Many Requests' }, 'Too many tries. Wait a minute and try again.'],
    [{ status: 200, contentType: 'text/html', body: '<p>oops</p>' }, 'Something went wrong. Please try again.'],
    [json({ photos: [] }), 'There are no photos here yet.'],
  ]) {
    reply = response
    await input.fill('guess')
    await unlock.click()
    await page.getByRole('alert').filter({ hasText: message }).waitFor({ timeout: 4000 })
    check(await input.isEditable(), `Input must stay usable after "${message}"`)
  }
  const gallery = page.getByRole('dialog', { name: 'Photos for Ray' })
  check(await gallery.count() === 0, 'An empty photo list must not open the gallery')

  reply = json({ photos: [photo(400, 800), photo(800, 400)] })
  delay = 600
  posts = 0
  await input.fill('right')
  await input.press('Enter')
  await page.waitForTimeout(100)
  check(await unlock.isDisabled(), 'Unlock must be disabled while waiting')
  await unlock.click({ force: true })
  await input.press('Enter')
  await gallery.waitFor({ timeout: 4000 })
  check(posts === 1, `A double submit must send one request; sent ${posts}`)

  await page.setViewportSize({ width: 375, height: 667 })
  for (const [index, ratio] of [[0, 0.5], [1, 2]]) {
    const image = gallery.getByRole('img', { name: `Photo ${index + 1} for Ray` })
    await image.evaluate((element) => element.decode())
    const box = await image.boundingBox()
    check(box.x >= 0 && box.x + box.width <= 375, 'Photos must fit a phone screen')
    const picture = await image.evaluate((element) => {
      const style = getComputedStyle(element)
      return (element.clientWidth - 2 * parseFloat(style.paddingLeft)) / (element.clientHeight - 2 * parseFloat(style.paddingTop))
    })
    check(Math.abs(picture - ratio) < 0.02, `Photos must not be cropped or stretched; ratio ${picture}`)
  }
  check(await gallery.evaluate((element) => element.scrollWidth <= element.clientWidth), 'Gallery must not scroll sideways')

  await page.getByRole('button', { name: 'Back to the letter' }).click()
  check(await gallery.count() === 0, 'Back must close the gallery')
  check(await envelope.getAttribute('aria-expanded') === 'true', 'Envelope must still be open')

  await page.setViewportSize({ width: 1280, height: 900 })
  const after = await envelope.boundingBox()
  check(Math.abs(after.x - opened.x) < 2 && Math.abs(after.y - opened.y) < 2, 'The secret link must not move the envelope')
  await page.reload()
  check(await gallery.count() === 0 && await link.count() === 0, 'Refreshing must lock the secret again')
  await page.unroute('**/api/unlock')
  console.log('PASS: secret link, question, messages, single submit, gallery, lock on refresh')
}
