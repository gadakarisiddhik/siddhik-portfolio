/** Page-wide motion: smooth scrolling, magnetic buttons, the cursor label, and one pause switch. */
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

let playing = !still;
const hearers: ((on: boolean) => void)[] = [];
export const onMotion = (f: (on: boolean) => void) => { hearers.push(f); f(playing); };
export function motionButton(b: HTMLElement) {
  const say = () => { b.textContent = playing ? 'Pause motion' : 'Play motion'; document.documentElement.classList.toggle('paused', !playing); };
  b.addEventListener('click', () => { playing = !playing; say(); hearers.forEach((f) => f(playing)); }); say();
}

let lenis: Lenis | null = null;
export function smoothScroll() {
  if (still || !mouse) { ScrollTrigger.refresh(); return; }
  lenis = new Lenis({ lerp: 0.11, prevent: (n) => !!n.closest('dialog') });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
export const holdScroll = (on: boolean) => { on ? lenis?.stop() : lenis?.start(); };
export function goTo(el: HTMLElement) {
  const y = el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  lenis ? lenis.scrollTo(y, { duration: 1.5, easing: (t) => 1 - (1 - t) ** 4, force: true }) : scrollTo({ top: y, behavior: still ? 'instant' : 'smooth' });
}
export function pageLinks(before: () => void) {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const to = document.querySelector<HTMLElement>(a.hash); if (!to) return;
    e.preventDefault(); before(); goTo(to); history.replaceState(null, '', a.hash); to.tabIndex = -1; to.focus({ preventScroll: true });
  });
}

/** Buttons lean toward the pointer and let go with a spring. */
export function magnets(items: HTMLElement[]) {
  if (still || !mouse) return;
  for (const el of items) {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(), gx = Number(gsap.getProperty(el, 'x')), gy = Number(gsap.getProperty(el, 'y')); x((e.clientX - (r.left - gx) - r.width / 2) * 0.28); y((e.clientY - (r.top - gy) - r.height / 2) * 0.36); });
    el.addEventListener('pointerleave', () => { gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)', overwrite: true }); });
  }
}

/** A round label that follows the pointer over anything marked data-cursor. The real cursor stays. */
export function cursorLabel(el: HTMLElement) {
  if (!mouse) return;
  const t = still ? 0.001 : 0.55, x = gsap.quickTo(el, 'x', { duration: t, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: t, ease: 'power3' });
  let on: HTMLElement | null = null, px = -1, py = -1;
  const check = () => {
    if (px < 0) return;
    const now = (document.elementFromPoint(px, py)?.closest<HTMLElement>('[data-cursor], a, button') ?? null), hit = now?.dataset.cursor ? now : null;
    if (hit === on) return; if (hit && !on) gsap.set(el, { x: px, y: py }); on = hit;
    if (hit) { el.textContent = hit.dataset.cursor!; el.dataset.tone = hit.dataset.tone ?? 'gold'; } el.classList.toggle('on', !!hit);
  };
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; x(px); y(py); check(); }, { passive: true });
  addEventListener('scroll', check, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { on = null; el.classList.remove('on'); });
}
export { gsap, ScrollTrigger };
