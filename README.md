# Prime Associates — website

Design, print & branding studio in Indiranagar, Bengaluru.

The whole site is built around one idea: **a print shop**. The background is a live halftone
screen that picks up ink as you move; the hero is a real ID card on a lanyard you can drag and
flip; the values section is a job separated into C, M, Y and K plates that lock into register
as you scroll.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS 4 (tokens live in `src/styles/index.css`)
- three.js / React Three Fiber / drei — hero lanyard, Print Lab products
- Custom WebGL halftone background (`src/three/halftone.ts`)
- GSAP + ScrollTrigger + SplitText, Lenis smooth scrolling
- EmailJS for the quote form (same service/template as the old site)

## Where things are

| What | Where |
| --- | --- |
| Copy, services, clients, projects, contact details | `src/data/content.ts` |
| Sections | `src/components/*.tsx` |
| 3D (lanyard, product stage, card/strap textures) | `src/three/` |
| Optimised images, plates, video | `public/media/` (generated) |

## Adding or changing work photos

Originals live in `works/`. The media script resizes them to WebP, builds blur placeholders and
writes `src/data/media.json`:

```bash
npm run media
```

Add a new photo by adding a line to `JOBS` in `scripts/build-media.mjs`, run the script, then use
its slug in `src/data/content.ts`.

## Old site

The 2024 version is kept untouched in `legacy/`.

## Contributing

Work happens on feature branches off `develop`. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.
