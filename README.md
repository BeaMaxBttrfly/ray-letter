# A little letter for you

A React + TypeScript New Year greeting built with Vite. The envelope shakes
briefly on arrival, lifts on hover or keyboard focus, and opens on click, Enter,
or Space. Eight photo cards fly into two curved rows above it. Reduced-motion
preferences reveal the greeting and cards without animation.

## Development

- `npm start` starts Vite.
- `npm run build` type-checks and creates the production site in `dist`.
- `npm run lint` checks the source.
- `npm test` checks the secret page's server function and the local photo optimiser.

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

### Optimise private photos before uploading

Blob serves the uploaded files as-is; displaying a photo smaller does not make
its download smaller. Run this local command before uploading new photos:

```powershell
npm run optimise:photos -- "C:\Photos\originals" "C:\Photos\optimised"
```

Both folders must be **outside this repository**. The input folder must exist,
and the output folder must be new with an existing parent directory. The command
does not upload anything or modify originals. It processes JPEG, PNG, WebP, AVIF
and TIFF files directly inside the input folder (not subfolders). Convert HEIC
separately; GIFs are skipped and animated or multi-page inputs are rejected.

Copies are WebP at quality 80, with a maximum edge of 1600 pixels, no cropping
or enlargement, phone orientation applied, and metadata such as GPS removed.
For example, `01.jpg` or `01.jpg.webp` becomes `01.webp`. Other dots in filenames
are preserved. If inputs would produce the same filename (ignoring case), the
command stops before creating the output folder; rename those inputs first.
Each file's size and the total size before and after conversion are printed.
Already-compressed images may not get
smaller; the command warns when a copy is larger or the same size. If processing
fails, it exits with an error; any copies already created remain in the output
folder.

Upload the smaller copies to the **private** store under `secret/`. For existing
photos, check the new copies first, then remove the corresponding old uploads
from `secret/` to avoid duplicates. Filename order determines gallery order.
Optimisation runs entirely on your computer, so it adds no Vercel image
transformation charges. Normal Blob storage and download charges still apply.
The answer gate and expiring photo links are unchanged.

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
