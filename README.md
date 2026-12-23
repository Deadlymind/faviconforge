![The home page: the letter F typed in the headline, its sixteen by sixteen pixels as large squares, and the same icon at 512, 180, 32 and 16 pixels](.github/screenshot.jpg)

# FaviconForge

Make a favicon that stays sharp at 16 pixels, and take home every icon file a website needs.

**[faviconforge.deadlymind.com](https://faviconforge.deadlymind.com)**

## What it does

- **Type, paint or bring a picture.** Letters in seven bundled fonts, any emoji, or a PNG, JPEG, WebP, AVIF, GIF, BMP, ICO or SVG file.
- **Paint the small versions by hand.** Pencil, eraser, fill, colour picker and mirrors for the 16 and the 32 px icon. What you paint goes into the ICO, the PNGs and the SVG. The painted pixels can also become the mark of every other size.
- **Sharp without painting.** At 16 and 32 px the mark is moved by less than a pixel, so that its edges fall on the grid.
- **A 16 px check that measures.** Size of the mark, sharp pixels and contrast, with a button for every fix and the simplified icon beside the original.
- **A dark version.** `favicon.svg` changes its colours in dark browser themes.
- **Badges for test sites.** Extra sets for staging and for localhost, and a small script that picks them by the address of the page.
- **Previews where it counts.** Light and dark browser windows, a search result, an iPhone and an Android launcher with its safe zone.
- **An inspector.** Drop an old `favicon.ico`, single pictures or a whole ZIP: it shows every size inside, names what is missing or wrong, and makes a new set from it.
- **Undo for everything**, and the design is still there after a reload. The ZIP holds the design too: drop it on the page and go on.

The package has `favicon.ico` (16, 32 and 48 px), PNGs, `favicon.svg`, `apple-touch-icon.png`, icons for installed apps with maskable versions, `site.webmanifest` and `head.html`. A second layout fits the `app/` directory of Next.js.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and this new one. The button in the header changes between them, and a cookie remembers the choice. The branch `new-design` holds the finished state of the new design, [`main`](https://github.com/Deadlymind/faviconforge/tree/main) holds the classic one. An icon that was made in the classic design opens here too, and stays there as it is.

## Privacy

There is no server that sees your work. Pictures are read, drawn and packed in the browser, and the design is kept in the browser's own storage until you delete it on the privacy page. The picture in the ZIP is drawn again, so it does not tell where a photo was taken. There is no account and no tracking. The one cookie there is remembers which design you chose.

## How it is built

Next.js as a static export, React, TypeScript and plain CSS. The engine is in `src/lib/icon` and knows nothing about the page.

- **`ico.ts`** reads and writes icon files byte by byte: 1 to 32 bits per pixel, masks, and PNG inside ICO, so files from the days of Windows 3 open as well.
- **`snap.ts`** lines the mark up with the grid. For every size it tries, it draws the mark on a finer grid and builds a table of running sums. The ink in any pixel is then four look-ups, so more than 500 places are compared in about 5 milliseconds.
- **`svg.ts`** puts several faces of the icon into one SVG. Media queries inside the file choose between them by theme and by size, so a painted 16 px version is used there as well.
- **`analyze.ts`** judges the finished 16 px picture, not the settings: how wide the mark is, how much of its ink lies in grey pixels, how far it stands out.
- **`checks.ts`** opens the files that were just built and looks into them before it says that they are right.
- **`inspect.ts`** compares any set of files with what browsers and phones ask for today.
- The first icon on the home page is part of the delivered HTML, pixel by pixel. A browser test compares it with what the engine draws.

The app speaks 20 languages, and texts change at run time. It works offline after the first visit.

## Development

Node.js 22 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # unit tests of the engine
npm run check    # lint, types, unit tests, build
npm run e2e      # browser tests of the built site, after npx playwright install chromium
```

`npm run build` writes a static site to `out/`. Set `NEXT_PUBLIC_SITE_URL` to its address when you build it for another host.

A design can be part of a link: `/generator/?look=new&text=K&bg=0a6c80&ink=ffd23f`, with `emoji` instead of `text`, and `bg2` for a gradient. Both designs read such links, and `look=new` opens the new one.
