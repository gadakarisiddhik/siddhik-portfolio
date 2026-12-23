/**
 * The hero: a gold sheet stretched over a set of points by least squares. Moving the pointer drops new
 * points; each one changes the fit, and the sheet springs to its new shape. The oldest dropped points
 * leave again, so the sheet settles back.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { fit, height, TERMS, type Point } from './fit';

const N = 56, S = 3.1, MAX = 72, START = 40, KEEP = 26;
type Ball = Point & { born: number; from: number; tone: number };
export type Sheet = { pointer(x: number, y: number): void; drop(): void; pause(on: boolean): void; draw(): void; onCount(f: (n: number) => void): void };

export function mountSheet(canvas: HTMLCanvasElement, still: boolean): Sheet | null {
  let r: THREE.WebGLRenderer;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  const css = getComputedStyle(document.documentElement), probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const token = (n: string) => { probe.fillStyle = css.getPropertyValue(n); probe.fillRect(0, 0, 1, 1); const [a, b, c] = probe.getImageData(0, 0, 1, 1).data; return new THREE.Color().setRGB(a / 255, b / 255, c / 255, THREE.SRGBColorSpace); };
  const gold = token('--color-gold'), ink = token('--color-ink'), rani = token('--color-rani'), pale = token('--color-pale');
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture; scene.environmentIntensity = 0.62; pm.dispose();
  const cam = new THREE.PerspectiveCamera(27, 1, 1, 60), world = new THREE.Group(); scene.add(world);
  const sun = new THREE.DirectionalLight('#fff3df', 2.5); sun.position.set(-5, 9, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 7; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 }); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: ink, opacity: 0.42 })); floor.position.y = -1.75; floor.receiveShadow = true; scene.add(floor);

  // The sheet: top, underside and a rim, so it reads as a real, thin thing.
  const row = N + 1, count = row * row, T = 0.055, pos = new Float32Array(count * 2 * 3), nor = new Float32Array(count * 2 * 3), uv = new Float32Array(count * 4), index: number[] = [];
  const grid = Array.from({ length: count }, (_, k) => [((k % row) / N) * 2 - 1, (Math.floor(k / row) / N) * 2 - 1] as const);
  grid.forEach(([x, y], k) => { uv.set([(x + 1) / 2, (y + 1) / 2], k * 2); uv.set([(x + 1) / 2, (y + 1) / 2], (k + count) * 2); });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * row + i, b = a + 1, c = a + row, d = c + 1; index.push(a, c, b, b, c, d, a + count, b + count, c + count, b + count, d + count, c + count); }
  const face = index.length;
  for (let i = 0; i < N; i++) for (const [a, b] of [[i, i + 1], [N * row + i + 1, N * row + i], [(i + 1) * row, i * row], [i * row + N, (i + 1) * row + N]]) index.push(a, b, a + count, b, b + count, a + count);
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), Q = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', P); geo.setAttribute('normal', Q); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(index); geo.addGroup(0, face, 0); geo.addGroup(face, index.length - face, 1);
  const tex = document.createElement('canvas'); tex.width = tex.height = 1024; const g = tex.getContext('2d')!; g.fillStyle = `#${gold.getHexString()}`; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = `#${ink.getHexString()}`; g.lineWidth = 3.4;
  for (let k = 1; k < 12; k++) { const u = (k / 12) * 1024; g.beginPath(); g.moveTo(u, 0); g.lineTo(u, 1024); g.moveTo(0, u); g.lineTo(1024, u); g.stroke(); }
  const map = new THREE.CanvasTexture(tex); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const skin = new THREE.Mesh(geo, [new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: gold.clone().multiplyScalar(0.62), side: THREE.DoubleSide })]); skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false; world.add(skin);

  // Points, and the short rods that show how far each one is from the sheet.
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.088, 24, 16), new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.8 }), MAX), rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 8), new THREE.MeshStandardMaterial({ color: pale, roughness: 0.6 }), MAX);
  balls.castShadow = true; balls.frustumCulled = rods.frustumCulled = false; world.add(balls, rods);

  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shape = (x: number, y: number) => 0.62 * Math.sin(x * 2.1 + 0.5) + 0.52 * Math.cos(y * 2) - 0.1 + 0.3 * x;
  const points: Ball[] = [];
  while (points.length < START) { const x = rand() * 1.9 - 0.95, y = rand() * 1.9 - 0.95; if (points.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > 0.045)) points.push({ x, y, h: shape(x, y) + (rand() - 0.5) * 0.5, w: 1, born: -10, from: 3.4, tone: points.length % 4 === 0 ? 1 : 0 }); }

  let goal = fit(points); const now = still ? [...goal] : new Array(TERMS).fill(0), speed = new Array(TERMS).fill(0), hear: ((n: number) => void)[] = [];
  if (!still) now[0] = -1.2;
  const m = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), white = new THREE.Color('#ffffff');
  let clock = 0, aimX = 0, aimY = 0, turnX = 0, turnY = 0, last: [number, number] | null = null;

  function drop() {
    if (!last) return; const [x, y] = last;
    points.push({ x, y, h: Math.min(1.55, height(goal, x, y) + 0.78), w: 5, born: clock, from: 2.6, tone: 2 });
    if (points.length > START + KEEP) points.splice(START, 1); if (points.length > MAX) points.shift();
    goal = fit(points); hear.forEach((f) => f(points.length));
  }
  const ray = new THREE.Raycaster(), level = new THREE.Plane(), hit = new THREE.Vector3(), nrm = new THREE.Vector3(); let far = 1e9;
  function pointer(px: number, py: number) {
    aimX = px; aimY = py; ray.setFromCamera(new THREE.Vector2(px, py), cam); nrm.set(0, 1, 0).applyQuaternion(world.quaternion); level.setFromNormalAndCoplanarPoint(nrm, world.position);
    if (!ray.ray.intersectPlane(level, hit)) return; world.worldToLocal(hit); const x = hit.x / S, y = hit.z / S; if (Math.abs(x) > 0.98 || Math.abs(y) > 0.98) { last = null; return; }
    if (last) far += Math.hypot(x - last[0], y - last[1]); last = [x, y]; if (far > 0.34) { far = 0; drop(); }
  }

  function form() {
    for (let k = 0; k < count; k++) {
      const [x, y] = grid[k], c = now, h = height(c, x, y);
      let nx = -(c[1] + 2 * c[3] * x + c[4] * y + 3 * c[6] * x * x + 2 * c[7] * x * y + c[8] * y * y) / S, nz = -(c[2] + c[4] * x + 2 * c[5] * y + c[7] * x * x + 2 * c[8] * x * y + 3 * c[9] * y * y) / S; const l = 1 / Math.hypot(nx, 1, nz); nx *= l; nz *= l;
      const a = k * 3, b = (k + count) * 3; pos[a] = x * S; pos[a + 1] = h; pos[a + 2] = y * S; nor[a] = nx; nor[a + 1] = l; nor[a + 2] = nz;
      pos[b] = x * S - nx * T; pos[b + 1] = h - l * T; pos[b + 2] = y * S - nz * T; nor[b] = -nx; nor[b + 1] = -l; nor[b + 2] = -nz;
    }
    P.needsUpdate = Q.needsUpdate = true;
    points.forEach((p, i) => {
      const age = clock - p.born, k = still ? 1 : Math.min(1, Math.max(0, age / 0.42)), leaving = i === START && points.length === START + KEEP ? 0.6 : 1, y = p.h + p.from * (1 - k) ** 2, s = height(now, p.x, p.y), gap = y - s;
      balls.setMatrixAt(i, m.compose(v.set(p.x * S, y, p.y * S), q0, sc.setScalar((0.25 + 0.75 * k) * leaving))); balls.setColorAt(i, p.tone === 2 ? rani : p.tone ? rani : white);
      rods.setMatrixAt(i, m.compose(v.set(p.x * S, (y + s) / 2, p.y * S), q0, sc.set(k, Math.max(0.001, Math.abs(gap)), k)));
    });
    balls.count = rods.count = points.length; balls.instanceMatrix.needsUpdate = rods.instanceMatrix.needsUpdate = true; if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
  }

  let w = 0, h = 0, dpr = Math.min(devicePixelRatio, 1.75);
  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h;
    const wide = w / h > 1.15; cam.fov = wide ? 27 : 30; cam.position.set(0, 9.2, 13.2); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    // Wide screens: the sheet sits low and right, running off the edge. Narrow ones: centred.
    world.position.set(wide ? Math.min(3.9, 1.95 * cam.aspect + Math.max(0, 1.6 - cam.aspect) * 1.8) : 0.1, wide ? -0.35 : 0, wide ? 1.15 : 0); world.scale.setScalar(wide ? Math.min(1, cam.aspect / 1.55) : Math.min(1, cam.aspect * 0.95)); floor.position.y = wide ? -1.9 : -1.75;
  }
  const slow = { t: 0, n: 0 };
  function draw(dt = 0) {
    clock += dt;
    if (dt) { const steps = Math.ceil(dt / 0.008), d = dt / steps; for (let s = 0; s < steps; s++) for (let i = 0; i < TERMS; i++) { speed[i] += ((goal[i] - now[i]) * 62 - speed[i] * 7.4) * d; now[i] += speed[i] * d; } }
    turnX += (aimX - turnX) * Math.min(1, dt * 3); turnY += (aimY - turnY) * Math.min(1, dt * 3);
    world.rotation.set(turnY * -0.05, -0.62 + turnX * 0.13 + Math.sin(clock * 0.22) * 0.05, 0); form(); r.render(scene, cam);
  }
  size(); new ResizeObserver(() => { size(); draw(); }).observe(canvas);
  let run = false, seen = true, on = !still, prev = 0;
  const loop = (t: number) => {
    if (!run) return; const dt = Math.min(0.05, (t - prev) / 1000 || 0.016); prev = t; draw(dt); requestAnimationFrame(loop);
    slow.t += dt; if (++slow.n === 40) { if (slow.t / 40 > 0.024 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.75); size(); } slow.t = slow.n = 0; }
  };
  const decide = () => { const want = on && seen && !document.hidden; if (want && !run) { run = true; prev = performance.now(); requestAnimationFrame(loop); } else if (!want) run = false; };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }).observe(canvas); document.addEventListener('visibilitychange', decide);
  draw(); decide();
  return { pointer, drop, draw: () => draw(), pause: (p) => { on = !p; decide(); }, onCount: (f) => { hear.push(f); f(points.length); } };
}
