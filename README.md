# FaviconForge

**Live site: [faviconforge.deadlymind.com](https://faviconforge.deadlymind.com)**

A free favicon and app icon generator that runs entirely in the browser. There is no backend, database, authentication or paid API: images are read, drawn, encoded and zipped on the user's device.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and the new one. The button in the header changes between them, and a cookie remembers the choice. This branch holds the classic design; the new one is in the branch [`new-design`](https://github.com/Deadlymind/faviconforge/tree/new-design). `.github/workflows/publish.yml` builds both and publishes them together, and `src/design/` explains how the change works.

## Features

- **Three sources**: an uploaded image (PNG, JPEG, WebP or SVG, up to 25 MB), text or initials (seven bundled fonts, up to three weights, any colour), or an emoji.
- **Styling**: solid colour, two-colour gradient with an angle, or no background; square, rounded (adjustable radius) or circle; content size and offset; optional border. Six one-click colour presets.
- **Live previews in context**: a browser tab in light and dark, a bookmark bar, a search-result row, an iPhone home screen, and an Android launcher that shows the maskable safe zone and lets you try circle, squircle and rounded masks. A magnified view shows every pixel of the 16 px icon.
- **Generated package**
  - `favicon.ico` with 16, 32 and 48 px images. The ICO container is encoded in the browser (32-bit bitmaps with an AND mask).
  - PNGs at 16, 32 and 48 px, `apple-touch-icon.png` (180 px), `icon-192.png` and `icon-512.png`
  - `icon-maskable-192.png` and `icon-maskable-512.png`, with the mark resized into the 80% safe zone
  - `favicon.svg` when the design is vector: text is converted to outlines, an uploaded SVG is embedded, an emoji is kept as a character
  - `site.webmanifest` (name, short name, theme and background colour, display mode, icon folder)
  - `head.html` with the tags to paste
- **Snippets**: the `<head>` markup for plain HTML and the file layout plus `manifest.ts` for a Next.js `app/` directory, each with a copy button.
- **Downloads**: everything as a ZIP (flat for a web root, or laid out as `app/` and `public/` for Next.js), or any single file.
- **16 px check**: measures the 16 px icon and warns about too many characters, a mark that is too small, strokes thinner than a pixel, low contrast (against the background, or against light and dark tabs when there is none), busy artwork and hairline borders. Each warning offers a fix.
- **Simplified small sizes**: optionally ship a simpler design at 16 px (or 16 and 32 px) and inside `favicon.ico`: first letter only, heaviest weight, no padding, no border. Larger icons keep the full design.
- **Remembers your design**: colours, shape and text are kept in `localStorage`. Uploaded images are never stored.
- **Pages and SEO**: landing page with a live demo, FAQ (with FAQPage JSON-LD), privacy policy, light and dark mode, Open Graph image, `sitemap.xml`, `robots.txt` and a web manifest.

## Tech stack

Next.js 16 (App Router, static export) · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · opentype.js · fflate · Lucide icons · next-themes · Sonner

## Getting started

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Try http://localhost:3000/generator/?text=AB&bg=151a26 to open the generator with a design already filled in.

### Scripts

| Script              | What it does                                                                  |
| ------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`       | Starts the development server                                                 |
| `npm run build`     | Builds the static site into `out/`, then flattens the link-prefetch files     |
| `npm start`         | Serves `out/` locally (runs `npx serve`)                                      |
| `npm run lint`      | Runs ESLint                                                                   |
| `npm run typecheck` | Generates route types and runs `tsc --noEmit`                                 |
| `npm run check`     | Runs lint, type check and build together                                      |
| `npm run assets`    | Regenerates this site's own icons and Open Graph image (needs Node.js 22.6+)  |

## Configuration

| Variable               | Purpose                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Your production URL, for example `https://faviconforge.example.com`. Used for canonical URLs, Open Graph, the sitemap and robots.txt. Defaults to `http://localhost:3000`. **Set it at build time.** |

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com npm run build
```

On Windows PowerShell:

```powershell
$env:NEXT_PUBLIC_SITE_URL="https://your-domain.com"; npm run build
```

## Deployment

`next.config.ts` sets `output: "export"`, so `npm run build` produces a fully static site in `out/` that any static host can serve. The site uses trailing slashes (`/generator/` maps to `/generator/index.html`), so no rewrites are needed.

### Vercel

1. Import the repository in Vercel. The Next.js preset is detected automatically.
2. Add the `NEXT_PUBLIC_SITE_URL` environment variable.
3. Deploy. Vercel serves the static export.

### Netlify

- Build command: `npm run build`
- Publish directory: `out`
- Environment variable: `NEXT_PUBLIC_SITE_URL`

### Cloudflare Pages

- Framework preset: None
- Build command: `npm run build`
- Build output directory: `out`
- Environment variables: `NEXT_PUBLIC_SITE_URL`, and `NODE_VERSION=20` if needed

### GitHub Pages

Deploy the `out/` folder, for example with the `actions/upload-pages-artifact` and `actions/deploy-pages` actions after running `npm ci && npm run build`. Add an empty `out/.nojekyll` file so the `_next` folder is served.

The site expects to be served from the root of a domain (a custom domain or a `username.github.io` repository). To serve it from a project subpath such as `/faviconforge`, add `basePath: "/faviconforge"` to `next.config.ts`, include the subpath in `NEXT_PUBLIC_SITE_URL`, and update the absolute paths in `src/app/manifest.ts`, the font URL in `src/lib/icon/fonts.ts` and the sitemap link in `src/components/site/site-footer.tsx`.

### Any other static host (S3, nginx, Apache, …)

Upload the contents of `out/`. Serve `404.html` for unknown paths. For nginx:

```nginx
location / {
  try_files $uri $uri/ $uri.html =404;
}
error_page 404 /404.html;
```

## Project structure

```
src/
  app/
    (site)/               Landing page, generator, FAQ and privacy (shared header and footer)
    layout.tsx            Root layout, metadata, theme and toasts
    sitemap.ts, robots.ts, manifest.ts, icon.svg, favicon.ico, apple-icon.png
  components/
    generator/            The tool: controls, previews, 16 px check, files, snippets
    landing/              Live demo on the landing page
    site/                 Header, footer, logo, theme toggle
    ui/                   shadcn/ui components
  lib/
    icon/
      types.ts            The design model and its defaults
      layout.ts           Resolves a design into one rendition (standard, small, apple, maskable)
      render.ts           Canvas renderer: shape, background, text outlines, emoji, images
      svg.ts              favicon.svg builder
      ico.ts              ICO encoder and directory reader (no DOM, also runs in Node)
      analyze.ts          The 16 px check
      package.ts          Builds every file, the ZIP layouts and the preview images
      snippets.ts         HTML snippet, web manifest and Next.js setup
      fonts.ts, assets.ts Font catalogue and loading, image upload and SVG clean-up
public/
  fonts/                  Bundled fonts (Latin subsets, SIL Open Font License)
  og.png, icon-*.png      Open Graph image and this site's own app icons
scripts/
  flatten-prefetch.mjs    Post-build step, see below
  generate-brand-assets.mjs
```

Every size is drawn directly at its target resolution from one `IconDesign`, so nothing is produced by scaling another output. Text is drawn from font outlines with opentype.js, which keeps the PNG, ICO and SVG files identical and independent of the fonts installed on the visitor's device. Raster uploads are pre-shrunk into a chain of half-size copies so small icons are not aliased.

`scripts/flatten-prefetch.mjs` runs after `next build`. The static export stores link-prefetch data in nested folders but the browser requests it with dotted file names, which a plain static host answers with 404. The script copies each file to the name that is requested.

## Privacy

Nothing a user opens or makes is sent anywhere. The app is static HTML, CSS and JavaScript. Images are read with the browser File API, icons are drawn on a canvas, and downloads are generated locally. The bundled fonts are served from the site itself. The only things saved are the light or dark theme preference and the current design settings, both in `localStorage`.

## Limitations

- The bundled fonts cover Latin characters. Other scripts are drawn with the device's system font, and the SVG then refers to that font instead of containing outlines. Custom font upload is not supported.
- Emoji are drawn with the device's emoji font, so the PNG and ICO files carry that platform's artwork and the SVG version looks different on each platform. Emoji artwork is licensed by its vendor.
- Photos and other raster images do not get a `favicon.svg`.
- PNG files are written by the browser's canvas encoder without further optimisation, so icons with gradients are larger than they would be after a tool such as `oxipng`.
- The 16 px check is a set of heuristics. It catches the common problems, but your own eyes on the magnified preview are the final judge.
- Browsers that support SVG favicons use `favicon.svg` at every size, so they do not show the simplified small design. Leave the SVG out of the package if the small version matters more.
