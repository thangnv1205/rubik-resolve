import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CUBIES, MOVE_DEFS, STICKERS, SOLVED, applyMove, type CubeState, type Move } from '../cube/cube';

export const COLORS: Record<string, string> = {
  U: '#f5f5f5',
  R: '#d0202e',
  F: '#00a050',
  D: '#ffd500',
  L: '#ff6a00',
  B: '#1050c8',
  '.': '#55595f',
};

const AXES = ['x', 'y', 'z'] as const;

function roundedSquare(size: number, r: number): THREE.ShapeGeometry {
  const s = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);
  return new THREE.ShapeGeometry(shape);
}

interface Anim {
  pivot: THREE.Group;
  axis: (typeof AXES)[number];
  angle: number;
  start: number;
  duration: number;
  members: THREE.Object3D[];
  next: CubeState;
  resolve: () => void;
}

export class CubeRenderer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private root = new THREE.Group();
  private cubies: { obj: THREE.Object3D; pos: number[] }[] = [];
  private mats: THREE.MeshBasicMaterial[] = [];
  private anim: Anim | null = null;
  private raf = 0;
  private resizeObs: ResizeObserver;
  state: CubeState = SOLVED;

  constructor(private container: HTMLElement, opts: { still?: boolean } = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.still });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.camera.position.set(4.6, 4.4, 6.4);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 16;

    this.scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const dl = new THREE.DirectionalLight(0xffffff, 1.4);
    dl.position.set(5, 8, 6);
    this.scene.add(dl);
    this.scene.add(this.root);

    const body = new THREE.BoxGeometry(0.97, 0.97, 0.97);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.6 });
    const stickerGeo = roundedSquare(0.84, 0.12);
    const zAxis = new THREE.Vector3(0, 0, 1);

    for (const c of CUBIES) {
      const obj = new THREE.Group();
      obj.position.set(c.pos[0], c.pos[1], c.pos[2]);
      obj.add(new THREE.Mesh(body, bodyMat));
      for (const i of c.stickers) {
        const n = new THREE.Vector3(...STICKERS[i].normal);
        const mat = new THREE.MeshBasicMaterial({ color: COLORS.U, side: THREE.DoubleSide });
        this.mats[i] = mat;
        const m = new THREE.Mesh(stickerGeo, mat);
        m.position.copy(n.clone().multiplyScalar(0.488));
        m.quaternion.setFromUnitVectors(zAxis, n);
        obj.add(m);
      }
      this.root.add(obj);
      this.cubies.push({ obj, pos: c.pos });
    }
    this.setState(SOLVED);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    this.resize();
    if (opts.still) return;
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      this.tick(t);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setState(state: CubeState) {
    this.finishAnim();
    this.state = state;
    for (let i = 0; i < 54; i++) this.mats[i].color.set(COLORS[state[i]] ?? COLORS['.']);
  }

  /** Ảnh PNG của trạng thái (dùng cho renderer tĩnh). */
  snapshot(state: CubeState, w: number, h: number): string {
    this.setState(state);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  resetView() {
    this.camera.position.set(4.6, 4.4, 6.4);
    this.controls.target.set(0, 0, 0);
  }

  get animating() {
    return this.anim !== null;
  }

  animateMove(move: Move, duration = 300): Promise<void> {
    this.finishAnim();
    const def = MOVE_DEFS[move.base];
    const q = move.amount === 3 ? -1 : move.amount;
    const next = applyMove(this.state, move);
    if (duration <= 0) {
      this.setState(next);
      return Promise.resolve();
    }
    const pivot = new THREE.Group();
    this.root.add(pivot);
    const members = this.cubies.filter((c) => def.layers.includes(c.pos[def.axis])).map((c) => c.obj);
    for (const m of members) pivot.attach(m);
    return new Promise((resolve) => {
      this.anim = {
        pivot,
        axis: AXES[def.axis],
        angle: (def.dir * q * Math.PI) / 2,
        start: performance.now(),
        duration: duration * (q === 2 ? 1.4 : 1),
        members,
        next,
        resolve,
      };
    });
  }

  private tick(now: number) {
    const a = this.anim;
    if (!a) return;
    const t = Math.min(1, (now - a.start) / a.duration);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    a.pivot.rotation[a.axis] = a.angle * e;
    if (t >= 1) this.finishAnim();
  }

  private finishAnim() {
    const a = this.anim;
    if (!a) return;
    this.anim = null;
    for (const c of this.cubies) {
      if (c.obj.parent !== this.root) this.root.add(c.obj);
      c.obj.position.set(c.pos[0], c.pos[1], c.pos[2]);
      c.obj.rotation.set(0, 0, 0);
    }
    this.root.remove(a.pivot);
    this.state = a.next;
    for (let i = 0; i < 54; i++) this.mats[i].color.set(COLORS[a.next[i]] ?? COLORS['.']);
    a.resolve();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
