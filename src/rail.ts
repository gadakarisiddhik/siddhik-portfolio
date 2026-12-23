/**
 * The gallery rail. It is a normal scrolling strip, so touch, trackpad and keyboard work as usual.
 * With a mouse it can also be thrown: it keeps the speed of your hand and slows down by itself.
 */
export function mountRail(rail: HTMLElement, still: boolean, onMove: (progress: number) => void) {
  let down = false, moved = 0, x0 = 0, last = 0, lastT = 0, speed = 0, pos = 0, raf = 0, id = 0, lean = 0;
  const cards = [...rail.querySelectorAll<HTMLElement>('.card')], max = () => rail.scrollWidth - rail.clientWidth;
  const paint = () => {
    const w = rail.clientWidth; onMove(max() > 0 ? rail.scrollLeft / max() : 0);
    if (!still) for (const c of cards) { const r = c.offsetLeft - rail.scrollLeft; if (r > -c.offsetWidth * 1.2 && r < w * 1.2) c.style.setProperty('--slide', (((r + c.offsetWidth / 2) / w) * 2 - 1).toFixed(3)); }
  };
  const step = () => {
    raf = 0;
    if (!down) { pos += speed; speed *= 0.955; if (pos <= 0 || pos >= max()) speed *= 0.5; pos = Math.max(0, Math.min(max(), pos)); rail.scrollLeft = pos; }
    const want = Math.max(-1, Math.min(1, speed / 46)); lean += (want - lean) * 0.16; rail.style.setProperty('--lean', still ? '0' : lean.toFixed(4)); if (down) speed *= 0.9;
    if (down || Math.abs(speed) > 0.12 || Math.abs(lean) > 0.004) raf = requestAnimationFrame(step); else { rail.style.setProperty('--lean', '0'); rail.classList.remove('flying'); }
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(step); };
  rail.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = 0; x0 = last = e.clientX; lastT = e.timeStamp; speed = 0; pos = rail.scrollLeft; id = e.pointerId; });
  addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== id) return; const d = e.clientX - last; moved = Math.max(moved, Math.abs(e.clientX - x0)); if (moved < 6) return;
    if (!rail.classList.contains('dragging')) { rail.classList.add('dragging', 'flying'); getSelection()?.removeAllRanges(); }
    pos = Math.max(0, Math.min(max(), pos - d)); rail.scrollLeft = pos; const dt = Math.max(1, e.timeStamp - lastT); speed = speed * 0.6 + ((-d / dt) * 16.7) * 0.4; last = e.clientX; lastT = e.timeStamp; go();
  });
  const up = (e: PointerEvent) => { if (!down || e.pointerId !== id) return; down = false; rail.classList.remove('dragging'); if (e.timeStamp - lastT > 90 || still) speed = 0; if (moved >= 6) go(); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // Letting go after a drag must not open the card under the pointer.
  rail.addEventListener('click', (e) => { if (moved >= 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true);
  rail.addEventListener('dragstart', (e) => e.preventDefault());
  rail.addEventListener('scroll', paint, { passive: true }); new ResizeObserver(paint).observe(rail); paint();
  const to = (x: number) => { speed = 0; rail.scrollTo({ left: x, behavior: still ? 'instant' : 'smooth' }); };
  return { to: (el: HTMLElement) => to(el.offsetLeft - (parseFloat(getComputedStyle(rail).paddingLeft) || 0)), by: (d: number) => to(rail.scrollLeft + d * ((cards[1]?.offsetLeft ?? 0) - (cards[0]?.offsetLeft ?? 0))) };
}
