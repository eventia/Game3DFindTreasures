import * as THREE from 'three';
import { Brush, Builder, SOLID_DOUBLE } from './Builder';

/** 오른쪽으로 나는 학: 긴 목, 펼친 두 날개, 뒤로 뻗은 다리. */
function crane(): THREE.Shape {
  const s = new THREE.Shape();
  const outline = [
    [0.064, 0.004], [0.03, 0.008], [0.012, 0.014], [-0.012, 0.054], [-0.03, 0.05], [-0.018, 0.01],
    [-0.06, 0.003], [-0.06, -0.003], [-0.018, -0.008], [-0.036, -0.044], [-0.018, -0.05], [0.012, -0.01], [0.03, -0.002],
  ] as const;
  outline.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
}

/** 청자 상감운학문 매병. 높이 약 0.9 m로 실제보다 크게 만들어 길에서 잘 보이게 했다. */
function maebyeong(b: Brush): void {
  b.lathe(
    [[0, 0], [0.21, 0], [0.2, 0.15], [0.22, 0.4], [0.29, 0.62], [0.35, 0.85], [0.35, 1.0], [0.28, 1.13], [0.13, 1.2], [0.1, 1.26], [0.15, 1.32]],
    '#8dbca6',
    24,
  );
  b.cylinder(0.12, 0.12, 0.01, '#4d7a68', 0, 1.27, 0, 16);
  // 무늬: 흰 원 안에 학
  const rows = [[0.235, 0.45], [0.315, 0.7], [0.357, 0.94]] as const;
  rows.forEach(([r, y], j) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + j * 0.45;
      const spot = b.at(Math.sin(a) * r, y, Math.cos(a) * r, [j === 0 ? 0.28 : j === 1 ? 0.25 : 0, a, 0]);
      spot.at(0, 0, 0.004).shape(new THREE.TorusGeometry(0.075, 0.008, 4, 14), '#f4f4ec');
      // 학이 위아래로 번갈아 난다.
      const up = (i + j) % 2 ? 0.5 : -0.5;
      spot.at(0, 0, 0.012, [0, 0, up]).shape(new THREE.ShapeGeometry(crane()), '#f4f4ec');
    }
  });
}

/** 훈민정음. 펼친 책을 받침에 올린 모양. */
function hunminjeongeum(b: Brush): void {
  b.box(0.75, 0.3, 0.34, '#6b4a30', 0, 0, -0.04);
  const book = b.at(0, 0.34, 0, [0.55, 0, 0]);
  book.box(1.06, 0.05, 0.74, '#8a6a3e');
  for (const s of [-1, 1]) {
    const page = book.at(s * 0.255, 0.05, 0, [0, 0, s * 0.06]);
    page.box(0.5, 0.06, 0.68, '#f3e8cb');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 6; j++) {
        if ((i * 3 + j * 5 + s) % 7 === 0) continue;
        page.box(0.045, 0.006, 0.065, '#3a2f26', -0.18 + i * 0.09, 0.06, -0.26 + j * 0.105);
      }
  }
}

// 아래 10점은 임시 모형이다. M5(T-501~503)에서 제대로 만든다.

const GILT = '#cf9a3e';

/** 두 점을 잇는 둥근 막대. 팔다리와 손잡이에 쓴다. */
function limb(b: Brush, from: readonly [number, number, number], to: readonly [number, number, number], r: number, color: string): void {
  const start = new THREE.Vector3(...from);
  const along = new THREE.Vector3(...to).sub(start);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(turn);
  const middle = start.addScaledVector(along, 0.5);
  b.at(middle.x, middle.y, middle.z, [e.x, e.y, e.z]).shape(new THREE.CylinderGeometry(r * 0.85, r, along.length(), 8), color);
}

function banga(b: Brush): void {
  b.cylinder(0.46, 0.54, 0.12, GILT, 0, 0, 0, 16);
  b.cylinder(0.34, 0.42, 0.5, GILT, 0, 0.12, -0.06, 10);
  b.cylinder(0.21, 0.17, 0.42, GILT, 0, 0.68, 0, 10);
  b.at(0.02, 1.3, 0.08, [0, 0, 0], [0.9, 1.12, 0.95]).ball(0.17, GILT, 0, 0, 0, 2);
  b.cylinder(0.06, 0.07, 0.12, GILT, 0, 1.06, 0.03, 8);
  for (const x of [-0.11, 0.02, 0.15]) b.ball(0.085, GILT, x, 1.47, 0.07);
  limb(b, [-0.12, 0.7, 0.05], [-0.16, 0.66, 0.42], 0.1, GILT);
  limb(b, [-0.16, 0.68, 0.4], [-0.16, 0.14, 0.4], 0.08, GILT);
  limb(b, [0.12, 0.7, 0.05], [0.27, 0.74, 0.38], 0.1, GILT);
  limb(b, [0.27, 0.74, 0.38], [-0.2, 0.76, 0.45], 0.075, GILT);
  limb(b, [0.23, 1.04, 0], [0.3, 0.82, 0.32], 0.05, GILT);
  limb(b, [0.3, 0.84, 0.32], [0.13, 1.2, 0.24], 0.04, GILT);
  limb(b, [-0.23, 1.04, 0], [-0.3, 0.8, 0.2], 0.05, GILT);
  limb(b, [-0.3, 0.8, 0.2], [-0.16, 0.79, 0.42], 0.04, GILT);
}

function crown(b: Brush): void {
  const gold = '#f0c040';
  const jade = '#3f9f78';
  b.at(0, 0.2, 0).shape(new THREE.CylinderGeometry(0.42, 0.4, 0.16, 24, 1, true), gold);
  for (const a of [-0.85, 0, 0.85]) {
    const s = b.at(Math.sin(a) * 0.42, 0.25, Math.cos(a) * 0.42, [0, a, 0]);
    s.box(0.045, 0.85, 0.03, gold);
    for (const y of [0.28, 0.5, 0.72]) {
      s.box(0.25, 0.035, 0.03, gold, 0, y, 0);
      for (const k of [-1, 1]) s.box(0.035, 0.15, 0.03, gold, k * 0.11, y, 0);
    }
    s.ball(0.05, jade, 0, 0.88, 0);
  }
  for (const s of [-1, 1]) {
    const a = Math.PI + s * 0.65;
    b.at(Math.sin(a) * 0.42, 0.25, Math.cos(a) * 0.42, [0, a, s * 0.2]).box(0.05, 0.9, 0.03, gold);
    for (let i = 0; i < 6; i++) b.ball(0.03, gold, s * 0.43, 0.12 - i * 0.02, 0.05 + i * 0.03);
  }
  for (let i = 0; i < 14; i++) b.ball(0.035, jade, Math.sin(i * 0.45) * 0.43, 0.2, Math.cos(i * 0.45) * 0.43);
}

function burner(b: Brush): void {
  b.lathe([[0, 0], [0.34, 0], [0.36, 0.06], [0.2, 0.12], [0.07, 0.28], [0.08, 0.42], [0.26, 0.5], [0.37, 0.68], [0.38, 0.78], [0, 0.8]], GILT, 16);
  for (let i = 0; i < 3; i++) {
    const n = 9 - i * 2;
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + i * 0.3;
      const r = 0.31 - i * 0.1;
      b.cylinder(0, 0.13, 0.24, i % 2 ? '#deb256' : GILT, Math.cos(a) * r, 0.75 + i * 0.14, Math.sin(a) * r, 5);
    }
  }
  // 꼭대기의 봉황
  b.at(0, 1.24, 0, [0, 0, 0], [0.8, 1, 1.3]).ball(0.08, '#deb256');
  limb(b, [0, 1.26, 0.06], [0, 1.42, 0.1], 0.03, '#deb256');
  b.ball(0.045, '#deb256', 0, 1.44, 0.12);
  limb(b, [0, 1.25, -0.06], [0, 1.46, -0.2], 0.04, '#deb256');
}

function openwork(b: Brush): void {
  b.lathe([[0, 0], [0.36, 0], [0.38, 0.08], [0.12, 0.14], [0.12, 0.24], [0.3, 0.34], [0.36, 0.52], [0.33, 0.66], [0, 0.68]], '#7fb09a', 14);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    b.at(Math.cos(a) * 0.31, 0.45, Math.sin(a) * 0.31, [0, 0, 0], [1, 1.4, 1]).ball(0.12, '#8dbca6');
  }
  b.ball(0.23, '#4f7a69', 0, 0.88, 0, 2);
  // 뚫어 새긴 칠보 무늬: 겹치는 고리
  for (const [x, y] of [[0, 0], [0, 1.05], [0, 2.1], [Math.PI / 2, 0], [0.8, 0.5], [0.8, -0.5], [-0.8, 0.5], [-0.8, -0.5]] as const)
    b.at(0, 0.88, 0, [x, y, 0]).shape(new THREE.TorusGeometry(0.28, 0.025, 5, 20), '#93c4ac');
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5;
    b.ball(0.07, '#e8efe6', Math.cos(a) * 0.29, 0.15, Math.sin(a) * 0.29);
  }
}

function rider(b: Brush): void {
  const clay = '#9a8f80';
  const light = '#a99d8c';
  b.box(1.2, 0.05, 0.5, '#857a6b');
  b.at(0, 0.67, 0, [0, 0, 0], [1.5, 0.85, 0.8]).ball(0.34, clay);
  for (const x of [-0.3, 0.3]) for (const z of [-0.14, 0.14]) b.cylinder(0.07, 0.08, 0.45, clay, x, 0.05, z, 6);
  limb(b, [0.36, 0.75, 0], [0.6, 1.1, 0], 0.15, clay);
  limb(b, [0.52, 1.14, 0], [0.84, 1.04, 0], 0.09, clay);
  b.box(0.4, 0.05, 0.5, '#857a6b', 0, 0.92, 0);
  b.cylinder(0.11, 0.17, 0.42, light, -0.02, 0.95, 0, 7);
  b.ball(0.12, light, -0.02, 1.47, 0);
  b.cylinder(0, 0.15, 0.24, '#8a7f70', -0.02, 1.53, 0, 6);
  b.cylinder(0.14, 0.05, 0.14, clay, -0.38, 0.93, 0, 8);
  for (const z of [-1, 1]) limb(b, [0, 0.98, z * 0.14], [0.08, 0.6, z * 0.3], 0.06, light);
}

function moonjar(b: Brush): void {
  b.lathe([[0, 0], [0.2, 0], [0.22, 0.05], [0.4, 0.25], [0.5, 0.52], [0.47, 0.78], [0.3, 0.98], [0.23, 1.02], [0.24, 1.09]], '#f6f3ea', 26);
  b.cylinder(0.21, 0.21, 0.01, '#8f8a7d', 0, 1.03, 0, 18);
}

function kundika(b: Brush): void {
  const bronze = '#5f8a78';
  b.lathe([[0, 0], [0.2, 0], [0.2, 0.05], [0.27, 0.3], [0.29, 0.55], [0.2, 0.75], [0.07, 0.88], [0.065, 1.12], [0.14, 1.15], [0.13, 1.19], [0.035, 1.22], [0.03, 1.5], [0, 1.5]], bronze, 18);
  limb(b, [0.24, 0.62, 0], [0.42, 0.78, 0], 0.07, bronze);
  b.cylinder(0.05, 0.07, 0.08, '#4c7263', 0.43, 0.76, 0, 8);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const s = b.at(Math.sin(a) * 0.283, 0.3, Math.cos(a) * 0.283, [0.08, a, 0]);
    s.box(0.012, 0.24, 0.012, '#e3e6e0');
    if (i % 2) for (const k of [-1, 1]) s.at(k * 0.03, 0.2, 0, [0, 0, k * 0.5]).box(0.01, 0.1, 0.012, '#e3e6e0', 0, -0.05, 0);
  }
}

function ewer(b: Brush): void {
  const jade = '#7fb09a';
  const scale = '#8dbca6';
  b.lathe([[0, 0], [0.22, 0], [0.24, 0.06], [0.33, 0.3], [0.34, 0.5], [0.22, 0.72], [0, 0.78]], jade, 14);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + j * 0.35;
      b.ball(0.08, scale, Math.cos(a) * 0.3, 0.22 + j * 0.14, Math.sin(a) * 0.3, 0);
    }
  limb(b, [0.26, 0.45, 0], [0.52, 0.84, 0], 0.11, jade);
  limb(b, [0.44, 0.84, 0], [0.76, 0.94, 0], 0.09, scale); // 용 머리
  for (const z of [-1, 1]) limb(b, [0.5, 0.88, z * 0.05], [0.38, 1.06, z * 0.09], 0.025, scale);
  b.at(-0.04, 0.74, 0, [0, 0, 0.3], [1, 1, 0.35]).cylinder(0, 0.18, 0.4, scale, 0, 0, 0, 4); // 꼬리지느러미
  b.at(-0.34, 0.5, 0, [0, 0, 1.2]).shape(new THREE.TorusGeometry(0.22, 0.035, 6, 14, 3.6), jade);
}

/** 받침 위에 펼친 그림. 폭을 다르게 해서 두 그림의 실루엣이 구별되게 한다. */
function painting(b: Brush, width: number, height: number, draw: (paper: Brush) => void): void {
  for (const s of [-1, 1]) b.box(0.1, 0.16, 0.4, '#6b4a30', s * width * 0.32, 0, 0);
  const p = b.at(0, 0.14, 0, [-0.18, 0, 0]);
  p.box(width, height, 0.03, '#d9c9a4');
  p.box(width - 0.14, height - 0.14, 0.036, '#efe5cb', 0, 0.07, 0);
  for (const s of [-1, 1]) p.cylinder(0.045, 0.045, height + 0.12, '#6b4a30', (s * width) / 2, -0.06, 0, 8);
  draw(p.at(0, 0.07, 0.022));
}

function sehando(b: Brush): void {
  painting(b, 1.7, 0.56, (p) => {
    const ink = '#3a352e';
    for (const [x, lean] of [[-0.42, 0.12], [-0.24, 0], [0.34, 0], [0.46, 0]] as const) {
      const tree = p.at(x, 0.05, 0, [0, 0, lean]);
      tree.box(0.03, 0.26, 0.008, ink);
      tree.at(0.02, 0.29, 0, [0, 0, 0], [1.2, 0.7, 0.06]).ball(0.08, '#5a544a', 0, 0, 0, 1);
    }
    p.box(0.34, 0.1, 0.008, '#8a7f6d', 0.05, 0.05, 0);
    p.at(0.05, 0.17, 0, [0, 0, 0.08]).box(0.4, 0.025, 0.01, ink);
    for (let i = 0; i < 4; i++) p.box(0.02, 0.24, 0.006, '#6b6457', 0.62 + i * 0.035, 0.12, 0);
  });
}

function inwang(b: Brush): void {
  painting(b, 1.25, 0.86, (p) => {
    for (const [x, w, h] of [[-0.3, 0.2, 0.38], [0.02, 0.27, 0.58], [0.34, 0.2, 0.36]] as const)
      p.at(x, 0.08, 0, [0, 0, 0], [1, 1, 0.05]).cylinder(w * 0.3, w, h, '#4a453d', 0, 0, 0, 7);
    p.box(1.02, 0.07, 0.022, '#f4eedd', 0, 0.2, 0);
    p.box(0.8, 0.05, 0.024, '#f4eedd', -0.1, 0.09, 0);
    for (let i = 0; i < 6; i++) p.at(-0.42 + i * 0.09, 0.06, 0.012, [0, 0, 0], [1, 1, 0.1]).ball(0.04, '#2f2b25', 0, 0, 0, 0);
    p.box(0.16, 0.05, 0.026, '#6b6457', 0.32, 0.05, 0);
  });
}

const MODELS: Record<string, (b: Brush) => void> = {
  banga, crown, burner, openwork, rider, maebyeong, hunminjeongeum, moonjar, kundika, ewer, sehando, inwang,
};

export function createTreasure(id: string): THREE.Group {
  const model = MODELS[id];
  if (!model) throw new Error(`국보 모형이 없습니다: ${id}`);
  const builder = new Builder();
  model(new Brush(builder));
  return builder.build(SOLID_DOUBLE);
}
