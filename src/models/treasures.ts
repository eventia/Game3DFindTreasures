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

const MODELS: Record<string, (b: Brush) => void> = { maebyeong, hunminjeongeum };

export function createTreasure(id: string): THREE.Group {
  const model = MODELS[id];
  if (!model) throw new Error(`국보 모형이 없습니다: ${id}`);
  const builder = new Builder();
  model(new Brush(builder));
  return builder.build(SOLID_DOUBLE);
}
