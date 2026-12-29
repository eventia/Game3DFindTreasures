import * as THREE from 'three';
import type { Brush } from './Builder';

/** 처마 끝이 올라간 한옥 지붕. y는 처마 높이다. */
export function roof(b: Brush, w: number, d: number, h: number, y = 0, color = '#46505b', eaves = '#2f7a68'): void {
  const n = 8;
  const eave: [number, number, number][] = [];
  const side = (x0: number, z0: number, x1: number, z1: number) => {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      eave.push([x0 + (x1 - x0) * t, h * 0.28 * Math.abs(t * 2 - 1) ** 3, z0 + (z1 - z0) * t]);
    }
  };
  const a = w / 2;
  const c = d / 2;
  side(-a, -c, a, -c);
  side(a, -c, a, c);
  side(a, c, -a, c);
  side(-a, c, -a, -c);
  const reach = Math.max(w / 2 - d * 0.42, w * 0.12);
  const ridge = eave.map(([x]) => [Math.max(-reach, Math.min(reach, x)), h, 0] as const);
  const middle = eave.map(([x, ey, z], i) => [(x + ridge[i]![0]) / 2, h * 0.36 + ey * 0.3, z / 2] as const);

  const v: number[] = [];
  const face = (p: readonly number[], q: readonly number[], r: readonly number[]) => {
    const up = (q[2]! - p[2]!) * (r[0]! - p[0]!) - (q[0]! - p[0]!) * (r[2]! - p[2]!);
    if (Math.abs(up) < 1e-9) return;
    v.push(...p, ...(up > 0 ? [...q, ...r] : [...r, ...q]));
  };
  for (let i = 0; i < eave.length; i++) {
    const j = (i + 1) % eave.length;
    for (const [low, high] of [[eave, middle], [middle, ridge]] as const) {
      face(low[i]!, low[j]!, high[j]!);
      face(low[i]!, high[j]!, high[i]!);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  b.at(0, y, 0).shape(geometry, color);
  b.box(reach * 2 + 0.5, h * 0.1, d * 0.05, '#e9e5da', 0, y + h * 0.97, 0);
  b.box(w * 0.9, h * 0.1, d * 0.9, eaves, 0, y - h * 0.08, 0);
}

/** 기둥과 단청이 있는 전각. */
export function hall(b: Brush, w: number, d: number, h: number, tiers = 1, base = h * 0.22): void {
  let y = 0;
  if (base > 0) {
    b.box(w * 1.18, base, d * 1.25, '#cfc8b8');
    y = base;
  }
  const columns = Math.max(3, Math.round(w / 3));
  for (let t = 0; t < tiers; t++) {
    const s = 1 - t * 0.22;
    const tw = w * s;
    const td = d * s;
    const th = t ? h * 0.5 : h;
    b.box(tw * 0.9, th, td * 0.82, '#c9a87a', 0, y, 0);
    const r = 0.028 * h + 0.12;
    for (let i = 0; i <= columns; i++)
      for (const z of [-1, 1])
        b.cylinder(r, r, th, '#a63a2c', -tw * 0.47 + (tw * 0.94 * i) / columns, y, z * td * 0.45, 6);
    b.box(tw * 0.96, th * 0.14, td * 0.95, '#2f8a74', 0, y + th * 0.84, 0);
    b.box(tw * 0.97, th * 0.05, td * 0.96, '#d9743a', 0, y + th * 0.8, 0);
    y += th;
    roof(b, tw * 1.28, td * 1.55, h * 0.62, y);
    y += h * 0.3;
  }
}

/** 북촌의 살림집: 흰 회벽, 나무 기둥, 돌 기단. w와 d는 벽의 바깥 크기다. */
export function house(b: Brush, w: number, d: number, h: number): void {
  b.box(w, 0.4, d, '#bdb5a4');
  b.box(w - 0.5, h - 0.4, d - 0.5, '#efe8d8', 0, 0.4, 0);
  b.box(w - 0.36, 0.9, d - 0.36, '#a9947c', 0, 0.4, 0);
  const bays = 3;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= bays; i++) b.box(0.24, h - 0.4, 0.24, '#6e4c33', -w / 2 + 0.25 + ((w - 0.5) * i) / bays, 0.4, s * (d / 2 - 0.25));
    b.box(w - 0.3, 0.22, 0.2, '#6e4c33', 0, h - 0.3, s * (d / 2 - 0.25));
  }
  // 앞면: 가운데 대청 문과 양옆 창호
  b.box(w * 0.26, h * 0.68, 0.1, '#7a5638', 0, 0.4, d / 2 - 0.18);
  for (const s of [-1, 1]) {
    b.box(w * 0.18, h * 0.36, 0.1, '#f8f1da', s * w * 0.31, 1.35, d / 2 - 0.2);
    b.box(w * 0.19, 0.06, 0.13, '#7a5638', s * w * 0.31, 1.35 + h * 0.18, d / 2 - 0.19);
    b.box(0.06, h * 0.36, 0.13, '#7a5638', s * w * 0.31, 1.35, d / 2 - 0.19);
  }
  roof(b, w * 1.2, d * 1.36, h * 0.72, h, '#4a525a', '#8a6648');
}
