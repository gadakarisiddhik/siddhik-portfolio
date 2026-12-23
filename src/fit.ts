/** Least squares on a small surface: the maths behind the gold sheet in the hero. */
export const TERMS = 10;
/** The ten shapes the sheet is mixed from: every product of x and y up to the third power. */
export const terms = (x: number, y: number) => [1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y];
export type Point = { x: number; y: number; h: number; w: number };

/** Finds the mix of shapes with the smallest total squared error, with a light penalty that keeps it calm. */
export function fit(points: Point[], calm = 0.12): number[] {
  const n = TERMS, A = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (const p of points) { const t = terms(p.x, p.y); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += p.w * t[i] * t[j]; A[i][n] += p.w * t[i] * p.h; } }
  for (let i = 1; i < n; i++) A[i][i] += calm * (i > 5 ? 3 : 1); A[0][0] += 1e-6;
  for (let c = 0; c < n; c++) {
    let b = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[b][c])) b = r; [A[c], A[b]] = [A[b], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let j = c; j <= n; j++) A[r][j] -= k * A[c][j]; }
  }
  return A.map((r, i) => r[n] / r[i]);
}
export const height = (c: ArrayLike<number>, x: number, y: number) => { const t = terms(x, y); let h = 0; for (let i = 0; i < TERMS; i++) h += c[i] * t[i]; return h; };
