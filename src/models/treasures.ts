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
  const dark = '#b17f2c';
  const light = '#dcae55';
  // 연꽃 받침과 옷자락이 흘러내리는 둥근 의자
  b.cylinder(0.46, 0.54, 0.1, dark, 0, 0, 0, 18);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    b.at(Math.sin(a) * 0.45, 0.12, Math.cos(a) * 0.45, [0, a, 0], [1, 0.45, 0.6]).ball(0.12, GILT);
  }
  b.cylinder(0.33, 0.4, 0.5, GILT, 0, 0.14, -0.06, 14);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    limb(b, [Math.sin(a) * 0.4, 0.16, Math.cos(a) * 0.4 - 0.06], [Math.sin(a) * 0.335, 0.63, Math.cos(a) * 0.335 - 0.06], 0.028, i % 2 ? light : dark);
  }
  b.cylinder(0.37, 0.35, 0.07, light, 0, 0.62, -0.06, 14);
  // 가는 허리와 어깨
  b.at(0, 0.68, 0, [0.1, 0, 0], [1, 1, 0.78]).lathe([[0, 0], [0.2, 0], [0.155, 0.14], [0.19, 0.3], [0.235, 0.37], [0.15, 0.43], [0.06, 0.46], [0, 0.46]], GILT, 16);
  b.at(0, 1.08, 0.05, [1.35, 0, 0]).shape(new THREE.TorusGeometry(0.115, 0.022, 6, 18), light);
  b.cylinder(0.055, 0.065, 0.12, GILT, 0, 1.1, 0.05, 10);
  // 살짝 숙인 얼굴
  const head = b.at(0.02, 1.32, 0.1, [0.2, 0, 0.08]);
  head.at(0, 0, 0, [0, 0, 0], [0.88, 1.12, 0.95]).ball(0.155, GILT, 0, 0, 0, 2);
  for (const s of [-1, 1]) {
    head.at(s * 0.15, -0.03, 0, [0, 0, 0], [0.35, 1.4, 0.7]).ball(0.055, GILT);
    head.at(s * 0.055, 0.015, 0.142, [0, 0, s * 0.12]).box(0.06, 0.011, 0.012, dark);
  }
  head.at(0, -0.02, 0.15, [-0.15, 0, 0]).box(0.022, 0.07, 0.03, light);
  head.box(0.05, 0.012, 0.014, dark, 0, -0.09, 0.14);
  // 세 봉우리 관
  head.cylinder(0.15, 0.155, 0.06, light, 0, 0.09, -0.01, 16);
  for (const x of [-0.105, 0, 0.105]) head.at(x, 0.17, 0.035, [0, 0, 0], [1, 1.05, 0.6]).ball(0.085, light, 0, 0, 0, 2);
  head.ball(0.07, GILT, 0, 0.18, -0.08);
  // 왼 다리는 내리고 오른 다리는 그 무릎에 얹었다.
  limb(b, [0.12, 0.72, 0.05], [0.17, 0.68, 0.4], 0.105, GILT);
  limb(b, [0.17, 0.7, 0.38], [0.17, 0.14, 0.4], 0.08, GILT);
  b.at(0.17, 0.13, 0.47, [0, 0, 0], [0.75, 0.5, 1.5]).ball(0.09, GILT);
  limb(b, [-0.12, 0.72, 0.05], [-0.3, 0.75, 0.36], 0.105, GILT);
  limb(b, [-0.3, 0.76, 0.35], [0.18, 0.78, 0.44], 0.075, GILT);
  b.at(0.25, 0.78, 0.45, [0, 0, 0], [1.4, 0.55, 0.75]).ball(0.075, GILT);
  // 오른손은 뺨에, 왼손은 발목에
  limb(b, [-0.23, 1.05, 0.02], [-0.3, 0.84, 0.3], 0.05, GILT);
  limb(b, [-0.3, 0.85, 0.3], [-0.12, 1.2, 0.24], 0.038, GILT);
  limb(b, [-0.12, 1.2, 0.24], [-0.09, 1.29, 0.22], 0.016, light);
  limb(b, [0.23, 1.05, 0.02], [0.31, 0.82, 0.18], 0.05, GILT);
  limb(b, [0.31, 0.82, 0.18], [0.18, 0.83, 0.42], 0.038, GILT);
}

function crown(b: Brush): void {
  const gold = '#f0c040';
  const pale = '#f8dc84';
  const jade = '#3f9f78';
  b.at(0, 0.26, 0).shape(new THREE.CylinderGeometry(0.42, 0.4, 0.13, 32, 1, true), gold);
  for (const y of [0.2, 0.32]) b.at(0, y, 0, [Math.PI / 2, 0, 0]).shape(new THREE.TorusGeometry(0.413, 0.011, 5, 32), pale);
  // 앞쪽의 출(出)자 모양 세움 장식 셋. 가지가 세 단이다.
  for (const a of [-0.95, 0, 0.95]) {
    const s = b.at(Math.sin(a) * 0.42, 0.3, Math.cos(a) * 0.42, [0, a, 0]);
    s.box(0.045, 0.84, 0.018, gold);
    for (let i = 0; i < 3; i++) {
      const y = 0.16 + i * 0.22;
      s.box(0.27, 0.034, 0.018, gold, 0, y, 0);
      for (const k of [-1, 1]) {
        s.box(0.034, 0.16, 0.018, gold, k * 0.118, y, 0);
        s.ball(0.024, jade, k * 0.118, y + 0.13, 0.02);
        s.at(k * 0.055, y - 0.03, 0.02, [Math.PI / 2, 0, 0]).cylinder(0.016, 0.016, 0.006, pale, 0, 0, 0, 8);
      }
    }
    s.at(0, 0.88, 0, [0, 0, 0], [1, 1.2, 0.4]).ball(0.05, gold);
    s.ball(0.026, jade, 0, 0.88, 0.025);
  }
  // 뒤쪽의 사슴뿔 모양 장식 둘
  for (const k of [-1, 1]) {
    const a = Math.PI - k * 0.62;
    const s = b.at(Math.sin(a) * 0.42, 0.3, Math.cos(a) * 0.42, [0, a, 0]);
    limb(s, [0, 0, 0], [0.02, 0.86, 0], 0.024, gold);
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      limb(s, [0.01, 0.16 + i * 0.17, 0], [side * 0.13, 0.32 + i * 0.17, 0], 0.017, gold);
      s.ball(0.022, jade, side * 0.13, 0.34 + i * 0.17, 0);
    }
  }
  // 양옆에 세 쌍씩 늘어뜨린 드리개
  for (const k of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const a = k * (1.25 + j * 0.24);
      const [x, z] = [Math.sin(a) * 0.43, Math.cos(a) * 0.43];
      const n = 4 + j;
      for (let i = 0; i < n; i++) b.ball(0.019, i % 2 ? pale : gold, x, 0.18 - i * 0.034, z);
      b.at(x, 0.15 - n * 0.034, z, [0, 0, 0], [0.8, 1.6, 0.8]).ball(0.023, jade);
    }
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    b.ball(0.023, i % 2 ? jade : pale, Math.sin(a) * 0.424, 0.26, Math.cos(a) * 0.424);
  }
}

function burner(b: Brush): void {
  const light = '#deb256';
  // 용이 한 발을 들고 몸을 틀어 몸통을 받치는 받침
  b.at(0, 0.035, 0, [Math.PI / 2, 0, 0]).shape(new THREE.TorusGeometry(0.27, 0.04, 6, 24), GILT);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const c = a + 0.7;
    limb(b, [Math.sin(a) * 0.28, 0.05, Math.cos(a) * 0.28], [Math.sin(c) * 0.14, 0.2, Math.cos(c) * 0.14], 0.036, i % 2 ? GILT : light);
    limb(b, [Math.sin(c) * 0.14, 0.2, Math.cos(c) * 0.14], [Math.sin(c + 0.5) * 0.03, 0.34, Math.cos(c + 0.5) * 0.03], 0.032, GILT);
  }
  b.cylinder(0.05, 0.045, 0.15, light, 0, 0.32, 0, 8);
  // 연꽃잎이 겹친 몸통
  b.at(0, 0.45, 0).lathe([[0, 0], [0.08, 0], [0.24, 0.08], [0.345, 0.22], [0.36, 0.31], [0, 0.31]], GILT, 20);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 10; i++) {
      const a = ((i + (j % 2) / 2) / 10) * Math.PI * 2;
      const r = [0.2, 0.29, 0.345][j]!;
      b.at(Math.sin(a) * r, 0.53 + j * 0.075, Math.cos(a) * r, [0.75 - j * 0.3, a, 0], [1, 1, 0.35]).ball(0.075, j % 2 ? light : GILT);
    }
  b.at(0, 0.765, 0, [Math.PI / 2, 0, 0]).shape(new THREE.TorusGeometry(0.36, 0.018, 5, 28), light);
  // 산봉우리가 다섯 겹으로 솟은 뚜껑
  b.at(0, 0.77, 0).lathe([[0.35, 0], [0.31, 0.14], [0.2, 0.3], [0.08, 0.42], [0, 0.44]], '#b98a34', 16);
  for (let i = 0; i < 5; i++) {
    const n = 12 - i * 2;
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) / 2) / n) * Math.PI * 2;
      const r = 0.325 - i * 0.062;
      b.at(Math.cos(a) * r, 0.76 + i * 0.085, Math.sin(a) * r, [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]).cylinder(0, 0.078, 0.18, (i + j) % 2 ? light : GILT, 0, 0, 0, 5);
    }
  }
  // 꼭대기에서 날개를 편 봉황
  const bird = b.at(0, 1.26, 0);
  bird.ball(0.04, light, 0, -0.02, 0);
  bird.at(0, 0.09, 0, [0.35, 0, 0], [0.8, 1.05, 1.25]).ball(0.065, light);
  limb(bird, [0, 0.12, 0.05], [0, 0.25, 0.08], 0.022, light);
  bird.ball(0.034, light, 0, 0.27, 0.09).at(0, 0.265, 0.125, [Math.PI / 2, 0, 0]).cylinder(0, 0.013, 0.05, GILT, 0, -0.02, 0, 5);
  for (const s of [-1, 1]) bird.at(s * 0.1, 0.13, -0.01, [0.2, s * 0.3, s * 0.65], [1.6, 0.35, 0.9]).ball(0.07, GILT);
  for (const x of [-0.03, 0, 0.03]) limb(bird, [x, 0.08, -0.06], [x * 2.2, 0.3, -0.17], 0.014, light);
}

function openwork(b: Brush): void {
  const glaze = '#7fb09a';
  const light = '#93c4ac';
  b.cylinder(0.36, 0.4, 0.07, glaze, 0, 0, 0, 20);
  b.cylinder(0.31, 0.34, 0.05, light, 0, 0.07, 0, 20);
  // 등으로 향로를 떠받친 토끼 세 마리
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const r = b.at(Math.sin(a) * 0.23, 0.12, Math.cos(a) * 0.23, [0, a, 0]);
    r.at(0, 0.07, 0, [0, 0, 0], [0.85, 1, 1.15]).ball(0.075, '#dbe8df');
    r.ball(0.05, '#dbe8df', 0, 0.13, 0.08);
    for (const s of [-1, 1]) {
      r.at(s * 0.022, 0.165, 0.065, [-0.5, 0, 0], [0.45, 1.5, 0.3]).ball(0.04, '#dbe8df');
      r.ball(0.008, '#2c332f', s * 0.024, 0.14, 0.125, 0);
    }
  }
  // 국화잎이 겹겹이 감싼 몸통
  b.at(0, 0.27, 0).lathe([[0, 0], [0.14, 0], [0.28, 0.1], [0.34, 0.25], [0.31, 0.38], [0, 0.39]], glaze, 20);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 11; i++) {
      const a = ((i + (j % 2) / 2) / 11) * Math.PI * 2;
      const r = [0.215, 0.3, 0.325][j]!;
      b.at(Math.sin(a) * r, 0.36 + j * 0.095, Math.cos(a) * r, [0.7 - j * 0.35, a, 0], [0.95, 1.15, 0.32]).ball(0.085, j % 2 ? light : '#88b8a3');
    }
  b.cylinder(0.33, 0.31, 0.04, light, 0, 0.65, 0, 20);
  b.ball(0.225, '#456e5e', 0, 0.9, 0, 2);
  // 뚫어 새긴 칠보 무늬: 공을 덮은 겹친 고리
  for (let j = 0; j < 3; j++) {
    const n = [8, 8, 5][j]!;
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) / 2) / n) * Math.PI * 2;
      const lift = -0.22 + j * 0.55;
      const flat = Math.cos(lift) * 0.262;
      b.at(Math.sin(a) * flat, 0.9 + Math.sin(lift) * 0.262, Math.cos(a) * flat, [0, a, 0]).at(0, 0, 0, [-lift, 0, 0]).shape(new THREE.TorusGeometry(0.112, 0.014, 5, 14), light);
    }
  }
  b.at(0, 1.165, 0, [Math.PI / 2, 0, 0]).shape(new THREE.TorusGeometry(0.07, 0.014, 5, 12), light);
}

function rider(b: Brush): void {
  const clay = '#9a8f80';
  const light = '#aea291';
  const dark = '#7c7264';
  b.box(1.24, 0.05, 0.52, dark);
  for (const x of [-0.45, 0, 0.45]) b.box(0.2, 0.06, 0.54, '#6b6256', x, -0.01, 0);
  // 말: 몸통, 다리, 목, 머리, 갈기, 꼬리
  b.at(0, 0.66, 0, [0, 0, Math.PI / 2], [0.92, 1, 0.86]).lathe([[0, -0.5], [0.19, -0.46], [0.29, -0.25], [0.27, 0.1], [0.27, 0.32], [0.17, 0.48], [0, 0.52]], clay, 14);
  for (const x of [-0.32, 0.32]) for (const z of [-0.15, 0.15]) {
    b.cylinder(0.085, 0.06, 0.42, clay, x, 0.08, z, 8);
    b.cylinder(0.06, 0.085, 0.07, dark, x, 0.04, z, 8);
  }
  limb(b, [0.36, 0.74, 0], [0.58, 1.14, 0], 0.155, clay);
  limb(b, [0.52, 1.17, 0], [0.86, 1.03, 0], 0.1, clay);
  b.at(0.87, 1.025, 0, [0, 0, 1.15]).cylinder(0.075, 0.085, 0.05, dark, 0, -0.03, 0, 10);
  for (const s of [-1, 1]) {
    b.at(0.5, 1.23, s * 0.055, [s * 0.2, 0, 0.1]).cylinder(0, 0.035, 0.12, clay, 0, 0, 0, 5);
    b.ball(0.017, '#3d372f', 0.66, 1.16, s * 0.083, 1);
    limb(b, [0.8, 1.05, s * 0.09], [0.1, 1.14, s * 0.13], 0.012, dark); // 고삐
    b.at(0.02, 0.7, s * 0.27).box(0.34, 0.3, 0.025, dark); // 말다래
  }
  for (let i = 0; i < 6; i++) b.at(0.3 + i * 0.045, 0.93 + i * 0.062, 0, [0, 0, 0.5]).box(0.05, 0.085, 0.035, dark);
  limb(b, [-0.47, 0.72, 0], [-0.6, 0.62, 0], 0.05, clay);
  limb(b, [-0.59, 0.64, 0], [-0.6, 0.42, 0], 0.036, clay);
  // 가슴의 물 나오는 대롱과 엉덩이의 깔때기
  limb(b, [0.4, 0.68, 0], [0.62, 0.8, 0], 0.042, light);
  b.at(-0.33, 0.9, 0).lathe([[0.03, 0], [0.05, 0.06], [0.14, 0.17], [0.12, 0.17], [0.03, 0.05]], light, 12);
  // 안장과 고깔을 쓴 사람
  b.at(-0.02, 0.92, 0, [0, 0, 0], [1, 1, 1.15]).cylinder(0.17, 0.21, 0.05, dark, 0, 0, 0, 12);
  for (const x of [-0.2, 0.16]) b.at(x, 0.94, 0).box(0.04, 0.14, 0.32, dark);
  b.at(-0.02, 0.96, 0).lathe([[0, 0], [0.155, 0], [0.12, 0.2], [0.14, 0.36], [0.06, 0.44], [0, 0.44]], light, 12);
  b.cylinder(0.142, 0.15, 0.04, dark, -0.02, 1.04, 0, 12);
  b.at(0, 1.48, 0, [0, 0, 0], [0.95, 1.1, 0.95]).ball(0.105, light, 0, 0, 0, 2);
  b.at(0.1, 1.475, 0, [0, 0, 0.2]).box(0.035, 0.05, 0.022, light);
  for (const s of [-1, 1]) b.ball(0.011, '#3d372f', 0.092, 1.505, s * 0.038);
  b.cylinder(0.125, 0.13, 0.03, dark, -0.005, 1.545, 0, 12);
  b.cylinder(0.012, 0.115, 0.24, light, -0.005, 1.57, 0, 12);
  for (const s of [-1, 1]) {
    limb(b, [-0.02, 1.32, s * 0.13], [0.09, 1.13, s * 0.17], 0.045, light);
    limb(b, [0.09, 1.14, s * 0.17], [0.23, 1.13, s * 0.1], 0.036, light);
    limb(b, [0, 0.98, s * 0.15], [0.12, 0.76, s * 0.3], 0.066, light);
    limb(b, [0.12, 0.77, s * 0.3], [0.08, 0.52, s * 0.31], 0.05, light);
    limb(b, [0.05, 0.5, s * 0.31], [0.19, 0.5, s * 0.31], 0.035, dark);
  }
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
  const scale = '#93c4ac';
  const deep = '#5f9580';
  // 물고기 몸통. 연꽃 받침 위에 앉아 있다.
  b.lathe([[0, 0], [0.2, 0], [0.23, 0.05], [0.18, 0.1], [0.3, 0.26], [0.34, 0.42], [0.27, 0.62], [0.15, 0.76], [0, 0.8]], jade, 20);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    b.at(Math.sin(a) * 0.235, 0.17, Math.cos(a) * 0.235, [0.7, a, 0], [0.9, 1.1, 0.3]).ball(0.085, deep);
  }
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 13; i++) {
      const a = ((i + (j % 2) / 2) / 13) * Math.PI * 2;
      const r = [0.315, 0.335, 0.325, 0.29, 0.235][j]!;
      b.at(Math.sin(a) * r, 0.31 + j * 0.085, Math.cos(a) * r, [0.25 - j * 0.16, a, 0], [1, 0.8, 0.22]).ball(0.062, scale);
    }
  // 용머리 주둥이
  limb(b, [0.24, 0.46, 0], [0.45, 0.72, 0], 0.105, jade);
  limb(b, [0.42, 0.68, 0], [0.56, 0.95, 0], 0.08, jade);
  limb(b, [0.5, 0.95, 0], [0.76, 0.98, 0], 0.07, scale);
  limb(b, [0.6, 0.9, 0], [0.73, 0.88, 0], 0.035, jade);
  for (const s of [-1, 1]) {
    b.ball(0.02, '#2c332f', 0.6, 1.02, s * 0.05, 1);
    limb(b, [0.53, 1, s * 0.04], [0.38, 1.15, s * 0.09], 0.02, scale);
    b.at(0.47, 0.88, s * 0.09, [s * 0.3, 0, 0.5], [0.5, 1.3, 0.25]).ball(0.08, deep); // 갈기
    // 옆 지느러미
    for (let i = 0; i < 4; i++) limb(b, [0.12, 0.48, s * 0.28], [0 - i * 0.05, 0.72 - i * 0.07, s * (0.45 - i * 0.015)], 0.022, scale);
  }
  // 위로 말아 올린 꼬리
  limb(b, [-0.05, 0.72, 0], [-0.16, 0.92, 0], 0.09, jade);
  for (let i = 0; i < 5; i++) limb(b, [-0.14, 0.9, 0], [-0.36 + i * 0.1, 1.16 + Math.sin(i * 0.8) * 0.06, 0], 0.03, i % 2 ? scale : deep);
  // 연꽃 줄기 손잡이
  b.at(-0.3, 0.6, 0, [0, 0, 1.15]).shape(new THREE.TorusGeometry(0.24, 0.026, 6, 18, 3.5), deep);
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
    const ridge = (points: [number, number][], color: string, z: number) => {
      const s = new THREE.Shape();
      points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
      p.at(0, 0, z).shape(new THREE.ShapeGeometry(s), color);
    };
    // 비에 젖은 검은 바위 봉우리와 양옆 능선
    ridge([[-0.52, 0.2], [-0.5, 0.33], [-0.4, 0.44], [-0.3, 0.42], [-0.22, 0.5], [-0.14, 0.46], [-0.05, 0.3], [-0.05, 0.2]], '#6d665a', 0.004);
    ridge([[0.2, 0.2], [0.24, 0.42], [0.34, 0.5], [0.42, 0.42], [0.5, 0.36], [0.52, 0.2]], '#6d665a', 0.004);
    ridge([[-0.2, 0.2], [-0.17, 0.42], [-0.09, 0.58], [0.02, 0.655], [0.12, 0.63], [0.2, 0.5], [0.26, 0.33], [0.3, 0.2]], '#38332b', 0.007);
    // 바위의 흰 결과 폭포
    for (const [x, y, h, t] of [[-0.08, 0.36, 0.2, 0.2], [0, 0.4, 0.21, 0.08], [0.08, 0.38, 0.22, -0.06], [0.16, 0.34, 0.17, -0.18]] as const)
      p.at(x, y, 0.01, [0, 0, -t]).box(0.012, h, 0.003, '#8b8374');
    for (const x of [-0.33, 0.35]) p.at(x, 0.24, 0.008).box(0.014, 0.16, 0.003, '#efe5cb');
    // 산허리를 감싼 안개
    for (const [x, y, w] of [[-0.3, 0.2, 0.22], [-0.02, 0.23, 0.26], [0.28, 0.2, 0.22], [0.08, 0.16, 0.34], [-0.28, 0.14, 0.24]] as const)
      p.at(x, y, 0.013, [0, 0, 0], [1, 0.22, 0.01]).ball(w, '#f1e9d3', 0, 0, 0, 2);
    // 앞쪽의 소나무 숲과 기와집
    for (let i = 0; i < 13; i++) {
      const x = -0.5 + i * 0.066 + (i % 3) * 0.012;
      p.at(x, 0.03, 0.017).box(0.008, 0.07, 0.002, '#2f2b25');
      p.at(x, 0.105 + (i % 2) * 0.018, 0.018, [0, 0, 0], [1.1, 0.75, 0.05]).ball(0.036, i % 2 ? '#38332b' : '#4d463b');
    }
    p.box(0.15, 0.045, 0.003, '#cbbd9c', 0.41, 0.045, 0.018);
    ridge([[0.31, 0.088], [0.35, 0.128], [0.47, 0.128], [0.51, 0.088]], '#4d463b', 0.021);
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
