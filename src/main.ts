import { projects } from './projects';
import { mountRail } from './rail';
import { mountChart } from './chart';
import { cursorLabel, gsap, goTo, holdScroll, magnets, motionButton, mouse, onMotion, pageLinks, smoothScroll, still } from './motion';

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];
const root = document.documentElement;

/* Bar and menu */
const bar = $('#bar'), menuButton = $('.menu-button'), links = $$<HTMLAnchorElement>('#menu a');
const menu = (open: boolean) => { menuButton.setAttribute('aria-expanded', String(open)); bar.classList.toggle('open', open); };
menuButton.addEventListener('click', () => menu(!bar.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { menu(false); menuButton.focus(); } });
document.addEventListener('click', (e) => { if (!bar.contains(e.target as Node)) menu(false); });
const toned = $$('main > section, main > .band, .foot'); let was = scrollY;
function follow() {
  const under = toned.find((s) => { const r = s.getBoundingClientRect(); return r.top <= 44 && r.bottom > 44; }); bar.dataset.tone = under?.dataset.tone ?? 'forest';
  const passed = links.filter((a) => $(a.hash).getBoundingClientRect().top <= innerHeight * 0.45).pop(), end = $('#contact').getBoundingClientRect().top < innerHeight * 0.45;
  for (const a of links) a === passed && !end ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  const y = scrollY; if (Math.abs(y - was) > 8) { bar.classList.toggle('away', y > was && y > innerHeight && !bar.contains(document.activeElement) && !bar.classList.contains('open')); was = y; }
}
addEventListener('scroll', follow, { passive: true }); follow();
pageLinks(() => { menu(false); });
motionButton($('#motion')); magnets($$('[data-magnet]')); cursorLabel($('.cursor'));

/* Gallery */
const railEl = $('.rail'), track = $('.track i'), divider = $('.divider'), sets = $$<HTMLButtonElement>('[data-set]'), arrows = $$<HTMLButtonElement>('[data-by]');
const rail = mountRail(railEl, still, (p) => {
  track.style.setProperty('--p', p.toFixed(4)); const second = divider.offsetLeft - railEl.scrollLeft < railEl.clientWidth * 0.5;
  for (const b of sets) b.setAttribute('aria-pressed', String((b.dataset.set === 'valq') === second)); arrows[0].disabled = p < 0.004; arrows[1].disabled = p > 0.996;
});
for (const b of sets) b.addEventListener('click', () => rail.to(b.dataset.set === 'valq' ? divider : $('.card')));
for (const b of arrows) b.addEventListener('click', () => rail.by(Number(b.dataset.by)));
document.addEventListener('click', (e) => { const a = (e.target as Element).closest('a'); if (a?.hash === '#valq') { e.preventDefault(); goTo($('#work')); setTimeout(() => rail.to(divider), still ? 0 : 700); } }, true);
if (mouse && !still) for (const art of $$('.card .art')) {
  art.addEventListener('pointermove', (e) => { const r = art.getBoundingClientRect(); art.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height) * 2 - 1) * -5}deg`); art.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) * 2 - 1) * 7}deg`); });
  art.addEventListener('pointerleave', () => { art.style.setProperty('--rx', '0deg'); art.style.setProperty('--ry', '0deg'); });
}

/* Project pages */
const page = $<HTMLDialogElement>('#page'), inside = $('.page-in'); let from: HTMLElement | null = null, tidy: (() => void) | undefined;
const morph = (change: () => void) => { const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } }; if (still || !d.startViewTransition) { change(); return Promise.resolve(); } return d.startViewTransition(change).finished.catch(() => {}); };
async function open(id: string, trigger: HTMLElement) {
  const p = projects.find((x) => x.id === id)!, i = projects.indexOf(p), next = projects[(i + 1) % projects.length]; const card = trigger.closest('.card') ? $<HTMLImageElement>('img', trigger.closest('.card')!) : null;
  const fill = () => {
    tidy?.(); tidy = undefined;
    inside.innerHTML = `<figure class="page-art"><img src="./art/${p.art}-900.webp" width="900" height="1125" alt="${p.alt}"><figcaption class="small">Illustration</figcaption></figure>
      <div class="page-text"><p class="kind">${p.kind}</p><h2 id="page-title">${p.title}</h2><p class="lead">${p.line}</p>${p.about.map((a) => `<p>${a}</p>`).join('')}
      <ul class="tags" aria-label="Made with">${p.tags.map((t) => `<li>${t}</li>`).join('')}</ul>
      <p class="page-links">${p.repo ? `<a class="button" href="${p.repo}" target="_blank" rel="noopener">Code on GitHub</a>` : '<a class="button" href="https://valqstudio.com" target="_blank" rel="noopener">Visit ValQ Studio</a>'}</p>
      ${p.live ? '<div class="live"></div>' : ''}
      ${p.shot ? `<figure class="shot"><img src="./shots/${p.shot.src}.webp" width="${p.shot.w}" height="${p.shot.h}" alt="${p.shot.caption}"><figcaption class="small">${p.shot.caption}</figcaption></figure>` : ''}
      <button class="next" type="button" data-open="${next.id}"><span class="small">Next project</span><span>${next.title}</span></button></div>`;
    page.scrollTop = 0; page.dataset.id = p.id;
  };
  const was = page.open; if (card && !was) card.style.viewTransitionName = 'art'; if (was) $('.page-art img', page).style.viewTransitionName = '';
  const done = morph(() => { if (card) card.style.viewTransitionName = ''; fill(); if (!page.open) { page.showModal(); holdScroll(true); from = trigger; } if (!was) $('.page-art img', page).style.viewTransitionName = 'art'; $('.close', page).focus({ preventScroll: true }); });
  const live = $('.live', page); await Promise.race([done, new Promise((r) => setTimeout(r, 900))]); const spot = live ?? $('.live', page); if (!spot || !spot.isConnected && !$('.live', page)) return;
  const host = $('.live', page); if (p.live === 'marks' || p.live === 'houses') mountChart(host, p.live);
  else if (p.live === 'tables') {
    const [{ default: HL }, { default: fig }] = await Promise.all([import('./vendor/hairline-kernel.js'), import('./figures/tables.js')]);
    HL.inject(document); host.className = 'live figure'; const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); host.setAttribute('data-hairline', ''); host.setAttribute('role', 'img'); host.setAttribute('aria-label', fig.means);
    svg.setAttribute('viewBox', '0 0 400 320'); svg.setAttribute('aria-hidden', 'true'); host.append(svg); const m = fig.mount({ stage: host, svg, read: document.createElement('span') }, fig.range[1]) as { destroy?: () => void } | undefined; tidy = () => m?.destroy?.();
  }
}
function shut() {
  if (!page.open) return; const card = $<HTMLImageElement>(`#card-${page.dataset.id} img`), art = $('.page-art img', page), r = card.getBoundingClientRect(), near = r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight && page.scrollTop < innerHeight * 0.6; art.style.viewTransitionName = near ? 'art' : '';
  morph(() => { page.close(); if (near) card.style.viewTransitionName = 'art'; }).then(() => { card.style.viewTransitionName = ''; }); tidy?.(); tidy = undefined; holdScroll(false); from?.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-open]'); if (b) { e.preventDefault(); e.stopPropagation(); void open(b.dataset.open!, b); } }, true);
$('.close', page).addEventListener('click', shut); page.addEventListener('cancel', (e) => { e.preventDefault(); shut(); }); page.addEventListener('click', (e) => { if (e.target === page) shut(); });

/* Skills: the picture for a row follows the pointer. */
const peek = $('.peek'), rows = $$('.rows li');
if (mouse) {
  const file = (a: string) => (a.startsWith('step') ? `./art/${a}.webp` : `./art/${a}-560.webp`); let ready = false;
  const px = gsap.quickTo(peek, 'x', { duration: still ? 0 : 0.7, ease: 'power3' }), py = gsap.quickTo(peek, 'y', { duration: still ? 0 : 0.7, ease: 'power3' });
  $('.rows').addEventListener('pointerenter', () => { if (ready) return; ready = true; peek.innerHTML = rows.map((r) => `<img src="${file(r.dataset.art!)}" alt="">`).join(''); });
  rows.forEach((r, i) => r.addEventListener('pointerenter', () => { peek.classList.add('on'); [...peek.children].forEach((c, k) => c.classList.toggle('on', k === i)); }));
  $('.rows').addEventListener('pointerleave', () => peek.classList.remove('on')); $('.rows').addEventListener('pointermove', (e) => { px(innerWidth * 0.445 + (e.clientX / innerWidth - 0.5) * innerWidth * 0.03); py(e.clientY); }, { passive: true });
}

/* Copy the email address */
for (const b of $$<HTMLButtonElement>('[data-copy]')) b.addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText(b.dataset.copy!); } catch { ok = false; }
  b.textContent = ok ? 'Copied' : 'Select it'; $('#copied').textContent = ok ? 'Email address copied' : 'Copying was blocked. Select the address to copy it.'; setTimeout(() => { b.textContent = 'Copy address'; }, 1800);
});

/* Letters and scroll */
if (!still) {
  root.classList.add('moves');
  for (const h of $$('.rise')) {
    const label = h.textContent!.replace(/\s+/g, ' ').trim(); const kids: HTMLElement[] = [];
    for (const line of $$('.line', h)) { const words = line.textContent!.split(' '); line.textContent = ''; line.ariaHidden = 'true'; words.forEach((w, k) => { const s = document.createElement('span'); s.className = 'word'; for (const c of w) { const l = document.createElement('span'); l.className = 'ch'; l.textContent = c; s.append(l); kids.push(l); } line.append(s, k < words.length - 1 ? ' ' : ''); }); }
    const say = document.createElement('span'); say.className = 'visually-hidden'; say.textContent = label; h.prepend(say);
    const hero = h.id === 'hero-title'; gsap.fromTo(kids, { yPercent: 112, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: hero ? 0.026 : 0.018, delay: hero ? 0.15 : 0, clearProps: 'transform', scrollTrigger: hero ? undefined : { trigger: h, start: 'top 86%', once: true } });
  }
  gsap.from('.who, .hero-foot > *, .bar', { opacity: 0, y: 26, duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: 0.55, clearProps: 'all' });
  for (const p of $$('[data-words]')) {
    const words = p.textContent!.trim().split(/\s+/), say = document.createElement('span'), show = document.createElement('span'); say.className = 'visually-hidden'; say.textContent = words.join(' '); show.ariaHidden = 'true'; p.textContent = '';
    const spans = words.map((w) => { const s = document.createElement('span'); s.textContent = w; show.append(s, ' '); return s; }); p.append(say, show);
    gsap.fromTo(spans, { opacity: 0.16 }, { opacity: 1, stagger: 0.06, duration: 0.2, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 48%', scrub: 0.3 } });
  }
  // The band slides with the page and straightens a little as it passes.
  gsap.fromTo('.band', { rotate: -3.4 }, { rotate: -1.2, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } });
  // Pictures travel at their own speed.
  gsap.fromTo('.about-art .big img', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.about-art', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.about-art .small', { y: 90 }, { y: -70, ease: 'none', scrollTrigger: { trigger: '.about-art', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.feature-art img', { yPercent: -8, scale: 1.12 }, { yPercent: 4, scale: 1, ease: 'none', scrollTrigger: { trigger: '.feature', start: 'top bottom', end: 'bottom top', scrub: true } });
  // Each step slides over the one before it, which sinks back.
  const steps = $$('.step'); steps.forEach((s, i) => { if (i < steps.length - 1) gsap.to(s, { scale: 0.93, ease: 'none', scrollTrigger: { trigger: steps[i + 1], start: 'top 85%', end: 'top 15%', scrub: true } }); });
  gsap.fromTo('.hello', { attr: { y: 440 } }, { attr: { y: 202 }, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.contact', start: 'top 72%', once: true } });
  gsap.fromTo('.sign text', { attr: { y: 520 } }, { attr: { y: 245 }, ease: 'none', scrollTrigger: { trigger: '.sign', start: 'top 100%', end: 'bottom 100%', scrub: 0.4 } });
}
smoothScroll();

/* On phones the sheet sits right under the headline, however many lines that takes. */
new ResizeObserver(() => { const t = $('#hero-title'); $('.hero').style.setProperty('--under', `${t.offsetTop + t.offsetHeight}px`); }).observe($('#hero-title'));

/* The gold sheet loads after the first paint. */
const later = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 60));
later(async () => {
  const canvas = $<HTMLCanvasElement>('.sheet'), hero = $('.hero'), none = () => { root.classList.add('no-3d'); };
  const { mountSheet } = await import('./sheet'); const sheet = mountSheet(canvas, still); if (!sheet) { none(); return; }
  root.classList.add('has-3d'); const count = $('.points'); sheet.onCount((n) => { count.textContent = String(n); }); onMotion((on) => sheet.pause(!on));
  const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); sheet.pointer(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
  if (mouse && !still) hero.addEventListener('pointermove', at, { passive: true });
  hero.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('a, button')) return; at(e); if (still) sheet.draw(); });
});
