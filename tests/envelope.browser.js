// Run with a Playwright Page pointed at the Vite app.
export async function verifyMemoryImagesLoad(page) {
  await page.reload()
  await page.getByRole('button', { name: 'Open your envelope' }).click()
  const images = await page.locator('.memory img').evaluateAll(async (elements) =>
    Promise.all(elements.map(async (image) => {
      try {
        await image.decode()
        return image.naturalWidth > 0
      } catch {
        return false
      }
    })),
  )
  if (images.length !== 8 || images.some((loaded) => !loaded)) {
    throw new Error(`Expected eight decodable memory images; loaded ${images.filter(Boolean).length} of ${images.length}`)
  }
}

export async function verifyMemoryColors(page) {
  await page.reload()
  await page.getByRole('button', { name: 'Open your envelope' }).click()
  const filters = await page.locator('.memory img').evaluateAll((images) =>
    images.map((image) => getComputedStyle(image).filter),
  )
  if (filters.length !== 8 || filters.some((filter) => filter !== 'none' && filter !== 'hue-rotate(0deg)')) {
    throw new Error(`Memory photos must preserve their source colors; received ${JSON.stringify(filters)}`)
  }
}

export async function verifyEnvelope(page) {
  const check = (condition, message) => {
    if (!condition) throw new Error(message)
  }

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.reload()
  const envelope = page.getByRole('button', { name: 'Open your envelope' })
  check(await envelope.count() === 1, 'The closed envelope must be an accessible button')
  check(await envelope.getAttribute('aria-expanded') === 'false', 'Envelope must start closed')
  check(await page.getByRole('heading', { name: 'Happy New Year! I <3 you', exact: true }).count() === 0, 'Greeting must be hidden before opening')
  await page.waitForTimeout(1800)
  check(await page.locator('.envelope-intro').evaluate((element) => element.getAnimations().every((animation) => animation.playState === 'finished')), 'Intro shake must stop')
  const resting = await envelope.boundingBox()
  check(Math.abs(resting.x + resting.width / 2 - 640) < 2, 'Closed envelope must be horizontally centered')
  check(Math.abs(resting.y + resting.height / 2 - 450) < 2, 'Closed envelope must be vertically centered')
  await envelope.hover()
  await page.waitForTimeout(350)
  const lifted = await envelope.boundingBox()
  check(lifted.y < resting.y - 5, 'Hover must lift the envelope')
  await envelope.click()
  await envelope.click()
  check(await envelope.getAttribute('aria-expanded') === 'true', 'Repeated clicks must keep the envelope open')
  await page.waitForTimeout(2400)
  check(await page.getByRole('heading', { name: 'Happy New Year! I <3 you', exact: true }).isVisible(), 'Opening must reveal the greeting')
  const photos = await page.locator('.memory').all()
  check(photos.length === 8, 'Opening must reveal eight photos')
  const boxes = await Promise.all(photos.map((photo) => photo.boundingBox()))
  const greeting = await page.locator('.greeting').boundingBox()
  const openEnvelope = await envelope.boundingBox()
  for (const box of boxes) {
    check(box && box.y > greeting.y + greeting.height, 'Greeting must stay above all photos')
    check(box && box.y + box.height < openEnvelope.y, 'Every photo must settle above the envelope')
  }
  check(boxes[1].y > boxes[0].y && boxes[2].y > boxes[3].y, 'First row must form a gentle curve')
  check(boxes[5].y > boxes[4].y && boxes[6].y > boxes[7].y, 'Second row must form a gentle curve')
  check(Math.min(...boxes.slice(4).map((box) => box.y)) > Math.max(...boxes.slice(0, 4).map((box) => box.y + box.height)), 'Photo rows must not overlap')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 375, height: 667 })
  await page.reload()
  await envelope.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
  check(await envelope.getAttribute('aria-expanded') === 'true', 'Keyboard activation must open the envelope')
  check(await page.getByRole('heading', { name: 'Happy New Year! I <3 you', exact: true }).isVisible(), 'Reduced motion must still reveal the greeting')
  const mobileBoxes = await Promise.all((await page.locator('.memory').all()).map((photo) => photo.boundingBox()))
  const mobileGreeting = await page.locator('.greeting').boundingBox()
  for (const box of mobileBoxes) {
    check(box && box.y > mobileGreeting.y + mobileGreeting.height, 'Mobile greeting must stay above all photos')
    check(box && box.x >= 0 && box.x + box.width <= 375 && box.y >= 0 && box.y + box.height <= 667, 'Mobile photos must stay within the viewport')
  }
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Mobile layout must not overflow horizontally')
  for (const viewport of [{ width: 320, height: 568 }, { width: 600, height: 800 }, { width: 900, height: 600 }]) {
    await page.setViewportSize(viewport)
    await page.reload()
    const centered = await envelope.boundingBox()
    check(Math.abs(centered.y + centered.height / 2 - viewport.height / 2) < 2, 'Envelope must remain centered on smaller screens')
    await envelope.press('Space')
    const heading = await page.locator('.greeting').boundingBox()
    const photoBoxes = await Promise.all((await page.locator('.memory').all()).map((photo) => photo.boundingBox()))
    for (const box of photoBoxes) {
      check(box && box.y > heading.y + heading.height, 'Greeting must not overlap photos on smaller screens')
    }
  }
  console.log('PASS: centered envelope, hover, opening, two curved photo rows, repeated clicks, keyboard, reduced motion, mobile bounds')
}
