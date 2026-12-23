/** Two small working models for the project pages. Each fits its line in the browser from the project's own data. */
import boston from './data/boston-rooms-price.json';

type Set = { rows: [number, number][]; x: [number, number]; y: [number, number]; ticks: number[]; levels: number[]; unit: string; level: (v: number) => string; label: string; ask: string; step: number; start: number; say: (y: number) => string; about: string };
const sets: Record<'marks' | 'houses', Set> = {
  marks: { rows: [25, 35, 45, 55, 65, 75, 85, 95, 100, 100].map((m, i) => [i + 1, m]), x: [0, 11], y: [0, 112], ticks: [2, 4, 6, 8, 10], levels: [0, 25, 50, 75, 100], unit: ' hours', level: String, label: 'Scatter chart of ten students. More study hours go with higher marks.', ask: 'Daily study hours', step: 0.5, start: 6.5, say: (y) => `${Math.max(0, y).toFixed(1)} marks`, about: 'The ten training rows from the program, and the same least-squares line, worked out here in your browser.' },
  houses: { rows: boston as [number, number][], x: [3.4, 8.9], y: [0, 52], ticks: [4, 5, 6, 7, 8], levels: [0, 10, 20, 30, 40, 50], unit: ' rooms', level: (v) => (v ? `$${v}k` : '0'), label: 'Scatter chart of 501 homes. Homes with more rooms cost more.', ask: 'Average rooms', step: 0.1, start: 6.3, say: (y) => `about $${Math.max(0, y).toFixed(1)}k`, about: 'Boston homes from the repository, with a line fitted here on rooms alone. The Streamlit app uses a different dataset and more inputs.' },
};
export function mountChart(host: HTMLElement, kind: 'marks' | 'houses') {
  const s = sets[kind], n = s.rows.length, mx = s.rows.reduce((a, p) => a + p[0], 0) / n, my = s.rows.reduce((a, p) => a + p[1], 0) / n;
  const slope = s.rows.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / s.rows.reduce((a, [x]) => a + (x - mx) ** 2, 0), f = (x: number) => my + slope * (x - mx), from = Math.max(s.x[0] + 0.3, mx - (my - 1) / slope);
  host.innerHTML = `<h3>Try the model</h3><div class="plot"></div><div class="ask"><label for="ask-${kind}">${s.ask}</label><input id="ask-${kind}" type="range" min="${(Math.ceil(from / s.step) * s.step).toFixed(1)}" max="${s.x[1]}" step="${s.step}" value="${s.start}"><output for="ask-${kind}"></output></div><p class="small">${s.about}</p>`;
  const plot = host.querySelector<HTMLElement>('.plot')!, input = host.querySelector('input')!, out = host.querySelector('output')!; let w = 0, h = 0;
  const X = (v: number) => 46 + ((v - s.x[0]) / (s.x[1] - s.x[0])) * (w - 54), Y = (v: number) => 14 + (1 - v / s.y[1]) * (h - 46);
  const move = () => {
    const x = Number(input.value), y = f(x), drop = plot.querySelector('.drop'), mark = plot.querySelector('.mark'); out.textContent = `${x}${s.unit}, ${s.say(y)}`; input.setAttribute('aria-valuetext', out.textContent); if (!drop || !mark) return;
    for (const [k, v] of [['x1', X(x)], ['x2', X(x)], ['y1', Y(y)], ['y2', Y(0)]] as const) drop.setAttribute(k, String(v)); mark.setAttribute('cx', String(X(x))); mark.setAttribute('cy', String(Y(y)));
  };
  const draw = () => {
    w = plot.clientWidth; h = plot.clientHeight; if (!w) return; const r = n > 50 ? 4 : 9;
    plot.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${s.label}">${s.levels.map((v) => `<line class="axis" x1="46" x2="${w}" y1="${Y(v)}" y2="${Y(v)}"/><text x="0" y="${Y(v) + 5}">${s.level(v)}</text>`).join('')}${s.ticks.map((v, i) => `<text x="${X(v)}" y="${h - 4}" text-anchor="middle">${v}${i ? '' : s.unit}</text>`).join('')}${s.rows.map(([x, y]) => `<circle class="home" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${r}"/>`).join('')}<line class="fit" x1="${X(from)}" y1="${Y(f(from))}" x2="${X(s.x[1])}" y2="${Y(f(s.x[1]))}"/><line class="drop"/><circle class="mark" r="12"/></svg>`; move();
  };
  input.addEventListener('input', move); new ResizeObserver(draw).observe(plot); draw(); move();
}
