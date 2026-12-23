import { defineConfig, type Plugin } from 'vite';
import { projects, type Project } from './src/projects';

/**
 * Hairline's kernel and the figures are kept exactly as the Hairline skill writes them
 * (plain scripts that share a global `HL`). This turns them into modules at build time.
 */
function hairline(): Plugin {
  return {
    name: 'hairline-figures',
    transform(code, id) {
      if (id.endsWith('/hairline-kernel.js')) return { code: `${code}\nexport default HL;`, map: null };
      if (id.includes('/src/figures/') && id.endsWith('.js')) {
        return {
          code: `import HL from '/src/vendor/hairline-kernel.js';\nlet figure;\nconst hairline = (d) => { figure = d; };\n${code}\nexport default figure;`,
          map: null,
        };
      }
    },
  };
}

/** Writes the gallery cards into the page at build time, so they are there without JavaScript too. */
function cards(): Plugin {
  const card = (p: Project) => `<li class="card" id="card-${p.id}">
        <button class="art" type="button" data-open="${p.id}" data-cursor="Open" data-tone="${['houses', 'mr360'].includes(p.id) ? 'ink' : 'gold'}" aria-label="Open ${p.title}"><img src="./art/${p.art}-900.webp" srcset="./art/${p.art}-560.webp 560w, ./art/${p.art}-900.webp 900w" sizes="(max-width: 40rem) 78vw, 31vw" width="900" height="1125" loading="lazy" draggable="false" alt="${p.alt}"></button>
        <div class="card-text"><p class="kind">${p.kind}</p><h3>${p.title}</h3><p>${p.line}</p>
        <ul class="tags" aria-label="Made with">${p.tags.map((t) => `<li>${t}</li>`).join('')}</ul>
        ${p.repo ? `<a class="link" href="${p.repo}" target="_blank" rel="noopener">Code on GitHub</a>` : '<p class="private">Private code</p>'}</div>
      </li>`;
  return { name: 'cards', transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<!--cards:(\w+)-->/g, (_, set) => projects.filter((p) => p.set === set).map(card).join('\n')) } };
}

/** Set SITE_URL when you deploy (e.g. SITE_URL=https://example.com npm run build) to get canonical and share-image tags. */
function siteUrl(): Plugin {
  const url = process.env.SITE_URL?.replace(/\/$/, '');
  return {
    name: 'site-url',
    transformIndexHtml: () =>
      url
        ? [
            { tag: 'link', attrs: { rel: 'canonical', href: `${url}/` } },
            { tag: 'meta', attrs: { property: 'og:url', content: `${url}/` } },
            { tag: 'meta', attrs: { property: 'og:image', content: `${url}/share.jpg` } },
            { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
          ]
        : [],
  };
}

export default defineConfig({
  base: './',
  plugins: [cards(), hairline(), siteUrl()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
