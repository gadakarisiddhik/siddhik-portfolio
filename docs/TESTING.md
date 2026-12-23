# Test report

23 December 2026. Run on the finished build in Chrome with software graphics.

| Check | Result |
| --- | --- |
| Clean install and build (`npm ci`, `npm run build`) | Passes. No type errors, no known vulnerable packages |
| 320, 390, 768, 1024, 1280 and 1920 px wide | Nothing wider than the screen, no cut-off text, no link or button under 24 px tall |
| Console | No errors at any size or during any interaction |
| Menu links, current section, phone menu | Pass |
| Gallery: drag, momentum, arrows, collection buttons | Pass. Letting go after a drag does not open a card |
| Project pages: Student Marks, House Prices, AIRGUARD, Spicy POS | Open and close, Escape works, focus returns to the card. The other five use the same page and were not opened one by one |
| Sliders on Student Marks and House Prices | Work by keyboard and update the result |
| Points on the gold sheet, pause button, copy email, resume file | Pass |
| ValQ picture jumps to the ValQ collection | Passes |
| All six public GitHub links | Exist |
| Private ValQ repositories | Not linked anywhere |
| Automated accessibility check (axe-core), 1440 and 390 px, plus one project page | No violations. It cannot judge text that sits over the 3D canvas, so that was checked by eye |
| Reduced motion | No smooth scrolling, no letter or scroll animation, sheet stands still |
| No WebGL | A finished picture replaces the sheet. Chrome itself logs one graphics message |
| No JavaScript | All text, pictures, cards and links are there |

**Weight, compressed:** about 75 KB of page, style and script plus 74 KB of fonts to start. The 3D code (about 140 KB) loads after the first paint, and pictures load as you reach them.

**Not tested:** a real phone, a real graphics card, Safari and Firefox. Frame rate could not be measured without a graphics card. The hero lowers its own resolution if it runs slowly.

## Design checks

- **Hallmark:** 0 failures, 11 notes and 9 warnings. The main notes are about the italic second line in headings, which follows the reference on purpose, and the amount of text.
- **Unslop:** 0 red, 38 orange, mostly transitions longer than 300 ms. These are deliberate on a motion-led page.
- **Hairline:** used for the table drawing on the Spicy POS page.
- **Astryx:** not used. It is a React component library for app interfaces, and this site has no React.

## Compared with VARLON

Viewed at matching sizes. The order, scale of type, stacked steps, tilted band, cursor label, gallery and giant closing words follow the reference. Colour, typefaces, pictures, text and the hero are original. See `REFERENCE-ANALYSIS.md`.
