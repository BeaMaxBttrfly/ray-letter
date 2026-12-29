# A little letter for you

A React + TypeScript New Year greeting built with Vite. The envelope shakes
briefly on arrival, lifts on hover or keyboard focus, and opens on click, Enter,
or Space. Eight photo cards fly into two curved rows above it. Reduced-motion
preferences reveal the greeting and cards without animation.

## Development

- `npm start` starts Vite.
- `npm run build` type-checks and creates the production site in `dist`.
- `npm run lint` checks the source.
- `npm test` checks the secret page's server function.

GitHub Actions runs the tests, lint and build on pull requests and pushes to
`master`. The browser checks are not included.

Styles are authored in SCSS: `src/index.scss` contains global styles and
`src/App.scss` contains the envelope scene, animations, and responsive rules.
Vite compiles them using the `sass` development dependency; no additional
Vite configuration or separate Sass command is needed.

## Add your photos

The eight cards use photos in `src/assets`. To replace a photo, add a
compressed WebP or JPEG image there, import it in `src/App.tsx`, and update the
corresponding `memories` entry's `src` and `caption`:

```tsx
import photo01 from './assets/photo-01.webp?url'

// In the memories array:
{ src: photo01, caption: 'Our first adventure', x: 20, y: 32, tilt: -9, hue: 0 },
```

Import paths must match the filenames exactly, including capitalization. Import
the files using `?url` instead of literal `src/assets/...` strings so Vite
includes them in the production build, including files with uppercase
extensions. Commit the photo files as well as the imports before deploying
from Git.

Set **all `hue` values to `0`** for real photos: the color variations are only
for the placeholders. Captions also provide each image's accessible description;
replace the placeholder-specific `alt` text in the image element with
`alt={memory.caption}` when adding your real photos.

For this small gallery, keeping photos in the project is recommended. Vite
bundles the imported files and your site deployment hosts them alongside the
page, with no separate image service required. Images around 600-800 pixels
wide are sufficient for these cards; aim for roughly 100-200 KB each.

External image hosting is useful for large galleries or updates without
redeploying. Images shipped with a public site are publicly downloadable:
an unlisted URL is not privacy protection. Use access-controlled hosting if
the photos need to stay private.

## Secret page

Once the envelope is open, `A secret, just for Ray` asks a question. The right
answer shows a private photo gallery. `api/unlock.ts` runs on Vercel, so the
answer and photos are never in this repository or the built site. **This
repository is public: never commit the question, answer, photos or tokens.**

### Set it up in Vercel

1. In the project's **Storage** tab, create a Blob store with **Private** access
   and connect it to the project.
2. Upload photos so their paths start with `secret/`, using the dashboard or:

   ```sh
   npx vercel link
   npx vercel env pull
   npx vercel blob put "C:\path\to\photo.jpg" --pathname secret/01.jpg --access private
   ```

   Use JPEG, PNG, WebP or GIF (convert iPhone HEIC photos first). They show in
   filename order. Keep the originals outside this project folder.
3. Under **Settings > Environment Variables**, add `SECRET_QUESTION` and
   `SECRET_ANSWERS`. Separate accepted answers with `|`, for example
   `first answer|another spelling`. Capitals, accents, punctuation and spaces
   are ignored.
4. **Redeploy.** Changes to these variables need a new deployment.
5. Under **Firewall**, add a rule: request path equals `/api/unlock` and method
   equals `POST`, action **Rate Limit**, 5 requests per 60 seconds by IP.
   Publish it.

Pick a question with many possible answers. Anyone who learns the answer can see
and save the photos. Photo links expire after 10 minutes.

### Run it locally

`npm start` does not run the function. Use `npx vercel env pull` followed by
`npx vercel dev`.

## Browser verification

`tests/secret.browser.js` exports `verifySecret(page)`, which mocks the function
to check the question and gallery. `npm test` checks the function itself.

`tests/envelope.browser.js` exports `verifyEnvelope(page)` for a Playwright
Page pointed at the running Vite site. It checks centering, hover lift, opening,
repeated clicks, both curved rows, keyboard activation, reduced motion, and
mobile photo bounds. No browser-testing dependencies are added to this template.
`verifyMemoryImagesLoad(page)` checks that all eight images decode; run it
against `npm run preview` after building to verify production assets.
