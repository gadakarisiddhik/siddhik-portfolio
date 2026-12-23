# Siddhik Gadakari, portfolio

A fast static site: Vite and TypeScript, with GSAP, Lenis and Three.js. No framework, no server.

## Run it

You need Node 22 or newer.

```
npm install
npm run dev        # work on it at http://localhost:5173
npm run build      # writes the finished site to dist/
npm run preview    # check the finished site
```

Hostinger: upload everything inside `dist/` to `public_html`. Vercel or Netlify: import the repository, build command `npm run build`, output folder `dist`. Double-clicking `dist/index.html` will not work, because browsers block scripts and fonts from `file://`.

Build with your address set to get the canonical and share-image tags:

```
SITE_URL=https://your-domain.com npm run build            # Mac, Linux
$env:SITE_URL="https://your-domain.com"; npm run build    # Windows PowerShell
```

## Change things

| What | Where |
| --- | --- |
| Projects: titles, text, tags, links | `src/projects.ts` |
| Everything else you can read | `index.html` |
| Colours, sizes, spacing | `src/styles/tokens.css` |
| Resume | replace `public/Siddhik-Gadakari-Resume.pdf` |
| A real screenshot for a project | put a WebP in `public/shots/` and add a `shot` line in `src/projects.ts` |

ValQ projects have no `repo` line on purpose: their code is private.

## How it is put together

| File | Job |
| --- | --- |
| `src/sheet.ts`, `src/fit.ts` | The hero: a surface fitted to points by least squares, drawn with Three.js |
| `src/rail.ts` | The gallery: dragging, momentum, lean, and no accidental clicks |
| `src/chart.ts` | The two working models on the project pages |
| `src/motion.ts` | Smooth scrolling, magnetic buttons, cursor label, pause switch |
| `src/main.ts` | Connects everything, project pages, scroll scenes |
| `src/figures/tables.js` | The table drawing for Spicy POS, made with the Hairline skill |
| `tools/art/` | The Blender scripts behind every illustration |

`docs/` holds the study of the reference site, the list of interactions and the test report.

## Redraw the pictures

```
pip install bpy pandas pillow
python tools/art/scenes.py renders marks houses     # any scene name in the file
python tools/art/export.py renders public           # needs all scenes rendered
```

## Credits

Host Grotesk and Bodoni Moda are under the SIL Open Font License (`src/fonts/`). The drawing engine in `src/vendor/` comes from the Hairline skill (@lucasmarkes/hairline).
