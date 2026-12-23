/**
 * Tables: a restaurant floor seen from above, six tables with their stools. Each table
 * carries a tent card, the QR code guests order from. The table under the pointer rises
 * and its card stands up tall; the others answer by distance, staggered outwards.
 * The slider is the stagger, in ms.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, run,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, rings, solid,
} = HL;

// x, y, half width, half depth, round; back to front
const T = [
  [0, 0, 13, 13, 1], [56, -2, 20, 12, 0], [-2, 52, 12, 20, 0],
  [112, 0, 13, 13, 1], [56, 54, 14, 14, 1], [112, 54, 13, 20, 0],
].map(([x, y, a, b, r]) => ({ x, y, a, b, r }));
const TOP = 17, TK = 3, SEAT = 9, RISE = 15, F = [-26, -30, 140, 88];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[F[0], F[1], -5], [F[2], F[3], -5], [F[2], F[1], 0], [F[0], F[3], 0], [0, 0, 52]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(F[0], F[1], F[2], F[3], 10, 2.4);
  put(solid(g), prism(P, front, fr, fi, -5, 0));

  const ringOf = (t, k) => (t.r
    ? circ(t.a - k, 28).map((q) => ({ ...q, u: q.u + t.x, v: q.v + t.y }))
    : rrect(t.x - t.a + k, t.y - t.b + k, t.x + t.a - k, t.y + t.b - k, 4 - k * 0.5, 6));
  const stool = (parent, x, y) => {
    const ring = circ(4.6, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    const inner = circ(3.4, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(solid(parent), prism(P, front, ring, inner, 0, SEAT));
  };

  const items = T.map((t) => {
    const back = mk("g", {}, g), mid = mk("g", {}, g), near = mk("g", {}, g);
    stool(back, t.x - t.a - 6, t.y); stool(back, t.x, t.y - t.b - 6);
    const leg = solid(mid), top = solid(mid), lip = mk("path", { class: "nf lo" }, mid);
    const card = mk("path", { class: "sil" }, mid), side = mk("path", { class: "sil" }, mid);
    const code = [0, 1, 2, 3, 4].map(() => mk("path", { class: "nf" }, mid));
    stool(near, t.x + t.a + 6, t.y); stool(near, t.x, t.y + t.b + 6);
    return { ...t, ring: ringOf(t, 0), inner: ringOf(t, 1.6), leg, top, lip, card, side, code, k: tween(0) };
  });
  const legRing = (t) => circ(3, 14).map((q) => ({ ...q, u: q.u + t.x, v: q.v + t.y }));

  function draw(t, k) {
    const z = TOP + k * RISE, h = 9 + k * 12, w = 5 + k * 4;
    const lr = legRing(t);
    put(t.leg, { sil: poly(hull(ringAt(P, lr, 0).concat(ringAt(P, lr, z)))), crease: "" });
    put(t.top, prism(P, front, t.ring, t.inner, z, z + TK));
    t.lip.setAttribute("d", open(ringAt(P, run(t.ring, front), z + TK * 0.5)));
    // the tent card: a leaning face, and the fold behind it
    const y0 = t.y + 3.4, z0 = z + TK;
    const at = (u, s) => P(t.x + u, y0 - s * 3.4, z0 + s * h);
    t.side.setAttribute("d", poly([at(w, 0), at(w, 1), P(t.x + w, t.y - 3.4, z0)]));
    t.card.setAttribute("d", poly([at(-w, 0), at(w, 0), at(w, 1), at(-w, 1)]));
    const sq = (u0, s0, u1, s1) => poly([at(u0 * w, s0), at(u1 * w, s0), at(u1 * w, s1), at(u0 * w, s1)]);
    const code = [sq(-0.68, 0.56, -0.14, 0.86), sq(0.14, 0.56, 0.68, 0.86), sq(-0.68, 0.16, -0.14, 0.46), sq(0.14, 0.34, 0.36, 0.46), sq(0.46, 0.16, 0.68, 0.28)];
    t.code.forEach((el, i) => el.setAttribute("d", code[i]));
  }

  const REST = 4;
  let act = -1;
  const target = (i, a) => (a < 0 ? (i === REST ? 0.55 : i % 2 ? 0.12 : 0) : i === a ? 1 : 0);
  const mark = (a) => items.forEach((t, i) => {
    const on = i === (a < 0 ? REST : a);
    t.card.classList.toggle("hi", on); t.top.sil.classList.toggle("hi", on); t.code.forEach((el) => el.classList.toggle("hi", on));
  });
  items.forEach((t, i) => { t.k = tween(target(i, -1)); });
  mark(-1);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of items) { draw(t, tval(t.k, now)); if (!tdone(t.k, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function pick(a) {
    if (a === act) return;
    const from = a >= 0 ? a : act, now = performance.now();
    act = a;
    items.forEach((t, i) => {
      const d = Math.hypot(t.x - items[from].x, t.y - items[from].y) / 54;
      tset(t.k, target(i, a), now, d * stag);
    });
    mark(a);
    read.textContent = a < 0 ? "rest" : `table ${a + 1}`;
    B.wake();
  }
  // Tested against each table's resting top, which never moves.
  const rest = items.map((t) => P(t.x, t.y, TOP));
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      let best = -1, bd = 46;
      rest.forEach((c, i) => { const d = Math.hypot(c[0] - x, (c[1] - y) * 1.5); if (d < bd) { bd = d; best = i; } });
      pick(best);
    },
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tables",
  means: "A restaurant floor: the table under the pointer rises and its order card stands up.",
  rules: [1, 2, 5, 8],
  range: [0, 60, 120],
  tour: [[200, 90], [200, 176], [290, 176], null],
  mount,
});
