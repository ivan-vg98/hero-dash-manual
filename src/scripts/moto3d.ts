// Modelo 3D procedural de la Hero Dash 125 (sin archivos externos).
// Las siluetas se trazan en el mismo sistema de coordenadas que el dibujo lateral izquierdo del manual
// (% de la página), así los puntos de "Conoce tu moto" caen en el mismo lugar en 2D y 3D.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gsap } from 'gsap';

type P = [number, number];

// Dibujo izquierdo: eje delantero en x≈20.8 %, trasero en x≈73.5 %, piso en y≈66 %. Distancia entre ejes real: 1.261 m.
const S = 1.261 / (73.5 - 20.8);
const ASPECT = 0.894; // alto/ancho de la página del manual
const X = (x: number) => (47.15 - x) * S; // frente hacia +X
const Y = (y: number) => (66 - y) * S * ASPECT;
const toPct = (mx: number, my: number): P => [47.15 - mx / S, 66 - my / (S * ASPECT)];

/** Convierte un punto del dibujo derecho (moto mirando al otro lado) a coordenadas del dibujo izquierdo. */
export const rightToLeft = (x: number) => 20.8 + (80.5 - x) * ((73.5 - 20.8) / (80.5 - 25.5));

/** Posición 3D de un punto marcado sobre el dibujo (lado L = -Z, R = +Z). */
export function spotTo3D(side: 'L' | 'R', x: number, y: number): [number, number, number] {
  const xl = side === 'R' ? rightToLeft(x) : x;
  return [X(xl), Y(y), side === 'L' ? -0.22 : 0.22];
}

export type Scheme = 'negro' | 'bn';
const SCHEMES: Record<Scheme, Record<'body' | 'trim' | 'accent' | 'metal' | 'seat' | 'rim', number>> = {
  negro: { body: 0x0a0a0d, trim: 0x1b1b20, accent: 0xd0102a, metal: 0x9a9ea6, seat: 0x111113, rim: 0x16161a },
  bn: { body: 0xf3f3f3, trim: 0x2a2a2d, accent: 0x111111, metal: 0xc4c7cc, seat: 0x18181a, rim: 0x222226 },
};

// ---------- Geometría 2D auxiliar ----------
function inside(px: number, py: number, poly: THREE.Vector2[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
/** Punto más cercano del contorno y su distancia. */
function nearest(px: number, py: number, poly: THREE.Vector2[]) {
  let best = Infinity, bx = 0, by = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy)));
    const qx = a.x + t * dx, qy = a.y + t * dy;
    const d = Math.hypot(px - qx, py - qy);
    if (d < best) [best, bx, by] = [d, qx, qy];
  }
  return { d: best, x: bx, y: by };
}

export function mountMoto3D(host: HTMLElement, onFrame: (project: (v: THREE.Vector3) => { x: number; y: number }, camPos: THREE.Vector3) => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement);

  // Estudio como el ejemplo webgl_materials_car de three.js: fondo gris, niebla y rejilla que avanza.
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x333333);
  scene.fog = new THREE.Fog(0x333333, 5, 10);
  const grid = new THREE.GridHelper(20, 40, 0xffffff, 0xffffff);
  Object.assign(grid.material, { opacity: 0.2, depthWrite: false, transparent: true });
  scene.add(grid);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const target = new THREE.Vector3(0, 0.5, 0);
  const home = new THREE.Vector3(2.3, 1.1, 2.7);
  camera.position.copy(home).multiplyScalar(1.8);

  // Luz principal con sombra suave + luz de contorno fría desde atrás.
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(1.5, 3.5, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 0.5, far: 8 });
  const rim = new THREE.DirectionalLight(0xb8c8ff, 1.2);
  rim.position.set(-2.5, 1.5, -2.5);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x202028, 0.45));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- Materiales (se recolorean al cambiar de esquema) ----
  const mat = {
    body: new THREE.MeshPhysicalMaterial({ roughness: 0.45, metalness: 0.9, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.25, roughness: 0, transmission: 1, thickness: 0.01, side: THREE.DoubleSide }),
    trim: new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.05 }),
    accent: new THREE.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0.3, clearcoat: 1 }),
    decal: new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.3, clearcoat: 1 }),
    metal: new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.95 }),
    rim: new THREE.MeshPhysicalMaterial({ roughness: 0.35, metalness: 0.7, clearcoat: 0.6 }),
    seat: new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.92 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 1 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x550008, emissive: 0xff1030, emissiveIntensity: 1 }),
    amber: new THREE.MeshStandardMaterial({ color: 0x8a5200, emissive: 0xff9a1a, emissiveIntensity: 0.5 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 }),
  };
  function setScheme(s: Scheme) {
    for (const k of ['body', 'trim', 'accent', 'metal', 'seat', 'rim'] as const) mat[k].color.setHex(SCHEMES[s][k]);
    mat.decal.color.setHex(SCHEMES[s].accent);
    // En negro/rojo el carenaje es metálico; en blanco, perlado.
    mat.body.metalness = s === 'negro' ? 0.9 : 0.1;
    mat.body.roughness = s === 'negro' ? 0.45 : 0.3;
  }
  setScheme('negro');

  const moto = new THREE.Group();
  scene.add(moto);
  const add = <T extends THREE.Object3D>(o: T) => (moto.add(o), o);
  const v = (x: number, y: number, z = 0) => new THREE.Vector3(X(x), Y(y), z);
  /** 0→1 dentro de [a, b], recortado. */
  const n01 = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

  /**
   * Panel "pillow": malla en rejilla dentro de la silueta, con grosor que crece desde el contorno con un perfil
   * redondeado (radio R). Da carenajes curvos sin facetas. `taper(x, y)` (en % del dibujo) afina el ancho por zonas.
   */
  function pillow(points: P[], halfW: number, R: number, m: THREE.Material, taper: (x: number, y: number) => number = () => 1) {
    const poly = points.map(([x, y]) => new THREE.Vector2(X(x), Y(y)));
    const box = new THREE.Box2().setFromPoints(poly).expandByScalar(0.01);
    const step = 0.011;
    const nx = Math.ceil((box.max.x - box.min.x) / step), ny = Math.ceil((box.max.y - box.min.y) / step);
    const pos: number[] = [], idx: number[] = [], isIn: boolean[] = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        let x = box.min.x + i * step, y = box.min.y + j * step;
        const n = nearest(x, y, poly);
        const ins = inside(x, y, poly);
        let z = 0;
        if (ins) {
          const t = Math.min(1, n.d / R);
          const crown = 0.95 + 0.05 * Math.min(1, n.d / (R * 4)); // costados casi planos, como el carenaje real
          z = halfW * taper(...toPct(x, y)) * Math.sqrt(1 - (1 - t) * (1 - t)) * crown;
        } else [x, y] = [n.x, n.y]; // fuera: se pega al contorno (silueta lisa)
        pos.push(x, y, z);
        isIn.push(ins);
      }
    const W = nx + 1, half = pos.length / 3;
    for (let k = 0; k < half; k++) pos.push(pos[k * 3], pos[k * 3 + 1], -pos[k * 3 + 2]);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
        if (!(isIn[a] || isIn[b] || isIn[c] || isIn[d])) continue;
        idx.push(a, b, d, a, d, c); // cara +Z
        idx.push(half + a, half + d, half + b, half + a, half + c, half + d); // cara −Z
      }
    const raw = new THREE.BufferGeometry();
    raw.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    raw.setIndex(idx);
    const g = mergeVertices(raw, 1e-6); // une la costura del contorno → normales continuas
    g.computeVertexNormals();
    return add(new THREE.Mesh(g, m));
  }

  /** Pieza extruida simple (para piezas pequeñas). */
  function slab(points: P[], width: number, m: THREE.Material, bevel = 0.01) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(X(x), Y(y))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4 });
    g.translate(0, 0, -(width - bevel * 2) / 2);
    return add(new THREE.Mesh(g, m));
  }
  /** Cilindro entre dos puntos 3D. */
  function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, r2 = r) {
    const d = new THREE.Vector3().subVectors(b, a);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, d.length(), 20), m);
    mesh.position.copy(a).addScaledVector(d, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return add(mesh);
  }

  // ---- Carrocería ----
  const frontTaper = (x: number, y: number) => (1 - 0.4 * n01(y, 53, 19)) * (1 - 0.2 * n01(x, 35.5, 18.6));
  const rearTaper = (x: number, y: number) => (0.62 + 0.38 * Math.sqrt(n01(x, 86, 46))) * (0.82 + 0.18 * n01(y, 51.5, 25.6));
  // Radios de borde chicos: lados planos con aristas marcadas (la Dash es más angulosa que redondeada).
  const front = pillow([[27, 19], [24, 21.5], [21, 27], [18.6, 35], [19, 38.5], [23, 40.5], [28, 43.5], [31, 48], [32, 53], [35.5, 53], [35.5, 45], [33.5, 33], [31.5, 24], [29.5, 19.5]], 0.2, 0.04, mat.body, frontTaper);
  const rear = pillow([[47, 30], [49, 28.4], [60, 27.2], [72, 25.8], [80, 25.6], [84.5, 29], [86, 34], [85, 39.5], [81.5, 43.5], [74, 44.8], [64, 46], [57.5, 50.6], [50.5, 51.5], [46.5, 50], [46, 40]], 0.175, 0.045, mat.body, rearTaper);
  pillow([[47.6, 29.6], [49.5, 27.2], [58, 26], [68, 24.6], [77.5, 23.6], [80.5, 24.6], [79, 26.4], [68, 27.6], [58, 28.8], [50, 30.2]], 0.155, 0.04, mat.seat, (x) => 0.72 + 0.28 * n01(x, 80.5, 47.6)).position.y += 0.012;
  const cowl = pillow([[24.5, 13], [28, 10.8], [33, 11.6], [35.2, 15.5], [33.5, 19.8], [27.5, 21], [24.2, 18]], 0.17, 0.035, mat.body, (x) => 1 - 0.3 * n01(x, 35.2, 24.2));
  // Visera transparente sobre la cubierta del manillar
  pillow([[27.6, 11.2], [29.5, 7.6], [32.5, 8.2], [33.2, 11.8]], 0.12, 0.012, mat.glass, (x) => 1 - 0.25 * n01(x, 33.2, 27.6));
  // Piso y faldón
  slab([[31.5, 51], [58, 50.5], [58.5, 54.5], [56, 56.5], [33, 56.5], [31.5, 54]], 0.36, mat.trim, 0.02);
  // Agarradera
  slab([[78.5, 23.8], [82.5, 23.6], [83.5, 25.6], [80.5, 26]], 0.3, mat.trim, 0.015);
  // Calavera (el faro va como calcomanía luminosa sobre la cubierta, más abajo), direccionales, porta placa
  slab([[85.2, 34], [86.4, 34.4], [86.4, 35.8], [85.3, 35.9]], 0.13, mat.tail, 0.008);
  for (const z of [-1, 1]) {
    const fl = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.035, 4, 12), mat.amber));
    fl.rotation.z = Math.PI / 2;
    fl.position.copy(v(21.6, 36, z * 0.13));
    const rl = fl.clone();
    rl.position.copy(v(83.6, 39.5, z * 0.075));
    add(rl);
  }
  rod(v(84, 43), v(86.5, 50), 0.012, mat.trim);
  const plate = add(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.11, 0.17), mat.plate));
  plate.position.copy(v(86.8, 51.5));
  plate.rotation.z = -0.25;
  // Guardafangos
  const arc = (r: number, w: number, start: number, len: number, m: THREE.Material, x: number) => {
    // Tras rotar X 90°, el ángulo θ del cilindro queda en (sen θ, −cos θ): θ=π arriba, sen θ>0 hacia el frente.
    const f = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 40, 1, true, start, len), m));
    f.rotation.x = Math.PI / 2;
    f.position.copy(v(x, 57));
  };
  arc(0.24, 0.13, Math.PI * 0.55, Math.PI * 0.6, mat.body, 20.8);
  arc(0.23, 0.1, Math.PI * 0.85, Math.PI * 0.55, mat.trim, 73.5);

  // ---- Ruedas ----
  function wheel(x: number, r: number, width: number, disc: boolean) {
    const g = new THREE.Group();
    g.position.copy(v(x, 57));
    // Llanta: sección redondeada girada (Lathe), eje → Z
    const sec: THREE.Vector2[] = [];
    const inner = r - 0.085;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      // superelipse: hombros redondeados
      const sx = Math.sign(c) * Math.abs(c) ** 0.6, sy = Math.sign(s) * Math.abs(s) ** 0.6;
      sec.push(new THREE.Vector2(inner + 0.0425 + sx * 0.0425, sy * width * 0.5));
    }
    const tire = new THREE.Mesh(new THREE.LatheGeometry(sec, 72), mat.tire);
    tire.rotation.x = Math.PI / 2;
    // Rin de aleación: disco con 5 huecos
    const rr = inner - 0.004;
    const face = new THREE.Shape().absarc(0, 0, rr, 0, Math.PI * 2, false);
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * Math.PI * 2 + 0.2, a1 = a0 + (Math.PI * 2) / 5 - 0.4;
      const hole = new THREE.Path();
      hole.absarc(0, 0, rr - 0.018, a0, a1, false);
      hole.absarc(0, 0, 0.05, a1 - 0.15, a0 + 0.15, true);
      face.holes.push(hole);
    }
    const rimG = new THREE.ExtrudeGeometry(face, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.004, bevelSegments: 3, curveSegments: 48 });
    rimG.translate(0, 0, -0.015);
    const rimM = new THREE.Mesh(rimG, mat.rim);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, width * 0.9, 48, 1, true), mat.rim);
    barrel.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, width, 20), mat.metal);
    hub.rotation.x = Math.PI / 2;
    g.add(tire, rimM, barrel, hub);
    for (const z of [-0.024, 0.024]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(rr - 0.006, 0.0035, 6, 72), mat.accent);
      stripe.position.z = z;
      g.add(stripe);
    }
    if (disc) {
      const rotor = new THREE.Shape().absarc(0, 0, 0.1, 0, Math.PI * 2, false);
      rotor.holes.push(new THREE.Path().absarc(0, 0, 0.055, 0, Math.PI * 2, true));
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        rotor.holes.push(new THREE.Path().absarc(Math.cos(a) * 0.078, Math.sin(a) * 0.078, 0.006, 0, Math.PI * 2, true));
      }
      const d = new THREE.Mesh(new THREE.ExtrudeGeometry(rotor, { depth: 0.004, bevelEnabled: false, curveSegments: 32 }), mat.metal);
      d.position.z = -width / 2 - 0.012;
      // La pinza va fija a la horquilla (fuera del grupo que gira).
      const caliper = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.035), mat.accent));
      caliper.position.copy(g.position).add(new THREE.Vector3(-0.075, 0.06, -width / 2 - 0.02));
      caliper.rotation.z = 0.6;
      g.add(d);
    } else {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 32), mat.metal);
      drum.rotation.x = Math.PI / 2;
      drum.position.z = width / 2 + 0.01;
      g.add(drum);
    }
    return add(g);
  }
  const wheels = [
    { g: wheel(20.8, 0.2, 0.09, true), r: 0.2 },
    { g: wheel(73.5, 0.195, 0.1, false), r: 0.195 },
  ];

  // ---- Tijera, manillar, espejos ----
  for (const z of [-0.075, 0.075]) {
    rod(v(20.8, 57, z), v(23, 45, z), 0.024, mat.trim, 0.022); // botas/barras inferiores
    rod(v(23, 45, z), v(25.6, 30, z), 0.017, mat.metal); // barras superiores
  }
  rod(v(25.6, 30), v(29, 15), 0.026, mat.trim);
  rod(v(31, 15.5, -0.34), v(31, 15.5, 0.34), 0.012, mat.metal);
  for (const z of [-1, 1]) {
    rod(v(31, 15.5, z * 0.27), v(31, 15.5, z * 0.37), 0.019, mat.seat); // puños
    add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.05), mat.trim)).position.copy(v(30.6, 15.2, z * 0.24)); // botoneras
    rod(v(31.5, 15, z * 0.26), v(28.5, 15.5, z * 0.39), 0.006, mat.metal); // palancas
    rod(v(32, 14.5, z * 0.24), v(35, 8.5, z * 0.3), 0.007, mat.metal); // brazo del espejo
    const mirror = add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), mat.body));
    mirror.scale.set(0.35, 0.75, 1.2);
    mirror.position.copy(v(35.5, 8.2, z * 0.31));
  }

  // ---- Motor/CVT (izquierda), amortiguador, escape (derecha), soporte, pedal ----
  const cvt = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 8, 24), mat.trim));
  cvt.rotation.z = Math.PI / 2 + 0.12;
  cvt.position.copy(v(66, 53.5, -0.13));
  rod(v(76.5, 45, -0.13), v(75, 54.5, -0.13), 0.018, mat.metal);
  for (let i = 0; i < 9; i++) {
    const s = add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0055, 8, 28), mat.accent));
    s.rotation.x = Math.PI / 2;
    s.position.copy(v(76.4 - i * 0.16, 46 + i * 0.95, -0.13));
  }
  const muffler = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.36, 8, 24), mat.trim));
  muffler.rotation.z = Math.PI / 2 - 0.1;
  muffler.position.copy(v(rightToLeft(22), 51.5, 0.16));
  const shield = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 6, 20), mat.metal));
  shield.rotation.z = muffler.rotation.z;
  shield.position.copy(muffler.position).add(new THREE.Vector3(0.02, 0.015, 0.035));
  const tip = add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 20), mat.chrome));
  tip.rotation.z = muffler.rotation.z + Math.PI / 2;
  tip.position.copy(muffler.position).add(new THREE.Vector3(-0.25, -0.03, 0));
  rod(v(52, 55.5, -0.1), v(56, 64.5, -0.12), 0.011, mat.metal);
  rod(v(52, 55.5, 0.1), v(56, 64.5, 0.12), 0.011, mat.metal);
  rod(v(66.5, 55, -0.2), v(63, 60, -0.24), 0.01, mat.metal); // pedal de arranque

  // ---- Calcomanías proyectadas (franja y "DASH 125") ----
  function decalTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    draw(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const stripeTex = decalTexture((ctx, w, h) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.55);
    ctx.lineTo(w, h * 0.15);
    ctx.lineTo(w, h * 0.45);
    ctx.lineTo(0, h * 0.75);
    ctx.fill();
  }, 512, 64);
  const textTex = decalTexture((ctx, w, h) => {
    ctx.fillStyle = '#fff';
    ctx.font = 'italic 900 92px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('DASH', 8, h / 2);
    ctx.font = 'italic 800 54px system-ui, sans-serif';
    ctx.fillText('125', 300, h / 2 + 10);
  }, 420, 128);
  moto.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const decalClones: THREE.MeshPhysicalMaterial[] = [];
  /** Proyecta una textura sobre la superficie de `mesh` vista desde `dir` (calcomanía que sigue la curva). */
  function decal(mesh: THREE.Mesh, x: number, y: number, side: -1 | 1, size: [number, number], tex: THREE.Texture, base = mat.decal, dir = new THREE.Vector3(0, 0, side)) {
    ray.set(v(x, y).addScaledVector(dir, 1), dir.clone().negate());
    const hit = ray.intersectObject(mesh)[0];
    if (!hit) return;
    const helper = new THREE.Object3D();
    helper.position.copy(hit.point);
    helper.lookAt(hit.point.clone().add(dir));
    const m = base.clone();
    // Cada lado se proyecta mirando hacia afuera, así el texto se lee bien en ambos sin invertir la textura.
    m.map = tex;
    if (base !== mat.decal) m.emissiveMap = tex;
    else decalClones.push(m);
    add(new THREE.Mesh(new DecalGeometry(mesh, hit.point, helper.rotation, new THREE.Vector3(size[0], size[1], 0.2)), m));
  }
  for (const side of [-1, 1] as const) {
    decal(rear, 70, 38.5, side, [0.62, 0.08], stripeTex);
    decal(rear, 75.5, 33.5, side, [0.2, 0.06], textTex);
    decal(front, 22.5, 31, side, [0.05, 0.12], stripeTex);
  }
  // Faro: lente luminosa proyectada sobre el frente de la cubierta del manillar.
  const lensTex = decalTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.7, '#e8eef7');
    g.addColorStop(1, '#9aa3ae');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, h / 2.4);
    ctx.fill();
  }, 256, 110);
  const lensMat = new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, emissive: 0xfff3dc, emissiveIntensity: 0.9, roughness: 0.1 });
  decal(cowl, 25, 15.8, 1, [0.2, 0.085], lensTex, lensMat, new THREE.Vector3(1, 0, 0));

  moto.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o !== ground) o.castShadow = true;
  });

  // ---- Controles ----
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.minDistance = 1.3;
  controls.maxDistance = 6;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = false; // como el ejemplo del auto: la moto "anda" y el usuario gira la cámara
  controls.autoRotateSpeed = 0.9;
  controls.addEventListener('start', () => (controls.autoRotate = false));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    camera.position.copy(home);
    controls.autoRotate = false;
  } else {
    gsap.to(camera.position, { x: home.x, y: home.y, z: home.z, duration: 1.8, ease: 'power3.out' });
    gsap.from(moto.position, { y: 0.25, duration: 1.4, ease: 'power3.out' });
  }

  // ---- Render solo cuando está visible ----
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host);
  resize();

  const tmp = new THREE.Vector3();
  const project = (p: THREE.Vector3) => {
    tmp.copy(p).project(camera);
    return { x: (tmp.x * 0.5 + 0.5) * host.clientWidth, y: (-tmp.y * 0.5 + 0.5) * host.clientHeight };
  };
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);
  // "Andar": ruedas girando y rejilla avanzando (velocidad lenta, ~5 km/h) como el ejemplo del auto.
  let driving = !reduced;
  const SPEED = 1.4; // m/s
  let last = performance.now();
  renderer.setAnimationLoop((now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible) return;
    if (driving) {
      for (const w of wheels) w.g.rotation.z -= (SPEED / w.r) * dt;
      grid.position.x = (grid.position.x - SPEED * dt) % 0.5; // celda de 0.5 m
    }
    controls.update();
    renderer.render(scene, camera);
    onFrame(project, camera.position);
  });

  return {
    setScheme(s: Scheme) {
      setScheme(s);
      for (const m of decalClones) m.color.setHex(SCHEMES[s].accent);
    },
    /** Selectores de color como en el ejemplo del auto: carrocería, detalles (rines/metal) y vidrio. */
    setColor(part: 'body' | 'rim' | 'glass', hex: string) {
      mat[part].color.set(hex);
    },
    toggleDrive: () => (driving = !driving),
    isDriving: () => driving,
    toggleRotate: () => (controls.autoRotate = !controls.autoRotate),
    isRotating: () => controls.autoRotate,
    reset() {
      controls.autoRotate = false;
      if (reduced) camera.position.copy(home);
      else gsap.to(camera.position, { x: home.x, y: home.y, z: home.z, duration: 1, ease: 'power2.inOut' });
      controls.target.copy(target);
    },
    /** Gira la cámara hacia el lado de la pieza. */
    focus(p: THREE.Vector3) {
      controls.autoRotate = false;
      const dir = new THREE.Vector3(p.x * 0.4, 0.55, Math.sign(p.z) || 1).normalize().multiplyScalar(2.6);
      const to = target.clone().add(dir);
      if (reduced) camera.position.copy(to);
      else gsap.to(camera.position, { x: to.x, y: to.y, z: to.z, duration: 1, ease: 'power2.inOut' });
    },
  };
}
