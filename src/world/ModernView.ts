import * as THREE from 'three';
import { STATION_SIZE, STATIONS } from '../data/stations';
import type { Brush } from '../models/Builder';
import { ASSEMBLY, DDP, JAMSIL_TOWER, PONDS, SEOUL_TOWER, YEOUIDO_TOWERS } from './sites';
import { groundAt } from './terrain';

/** 현대 명소와 지하철 출입구. 상표와 로고는 넣지 않고 외형을 단순화했다. */
export function drawModern(b: Brush): void {
  seoulTower(b);
  ddp(b);
  yeouido(b);
  ponds(b);
  forest(b);
  jamsilTower(b);
  for (const s of STATIONS) station(b.at(s.x, 0, s.z));
}

function seoulTower(b: Brush): void {
  const { x, z } = SEOUL_TOWER;
  const g = b.at(x, groundAt(x, z), z);
  g.cylinder(5, 5.4, 3.4, '#c9ccd0', 0, -0.6, 0, 16);
  g.cylinder(5.6, 5.6, 0.5, '#8d949c', 0, 2.8, 0, 16);
  g.cylinder(1.5, 2.1, 27, '#e4e2dc', 0, 3, 0, 12);
  g.cylinder(4.6, 2.4, 2.2, '#aeb6bd', 0, 28, 0, 16);
  g.cylinder(4.9, 4.7, 2.2, '#4d6b80', 0, 30.2, 0, 16);
  g.cylinder(4.4, 4.9, 1, '#d9dbd9', 0, 32.4, 0, 16);
  g.cylinder(3.4, 3.6, 2.4, '#4d6b80', 0, 33.4, 0, 16);
  g.cylinder(1.8, 3.4, 1.4, '#d9dbd9', 0, 35.8, 0, 14);
  g.cylinder(0.75, 0.95, 7, '#e7e4dd', 0, 37.2, 0, 8);
  for (let i = 0; i < 5; i++) g.cylinder(0.32 - i * 0.05, 0.36 - i * 0.05, 3, i % 2 ? '#f2efe8' : '#d0503f', 0, 44.2 + i * 3, 0, 6);
  // 자물쇠가 달린 조형물
  const colors = ['#e2574c', '#f0b73f', '#5fae6d', '#e98bb0', '#5b9bd0'];
  for (const s of [-1, 1]) {
    const tree = g.at(s * 9, 0, -7);
    tree.cylinder(0.1, 0.12, 2.6, '#6d757c', 0, 0, 0, 6);
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 0.35 + (i % 5) * 0.12;
      tree.box(0.2, 0.24, 0.12, colors[i % 5]!, Math.cos(a) * r, 0.8 + i * 0.08, Math.sin(a) * r);
    }
  }
}

function ddp(b: Brush): void {
  for (const m of DDP) {
    const g = b.at(m.x, 1, m.z, [0, 0, 0], [m.rx, m.h, m.rz]);
    g.ball(1, '#c6ccd2', 0, 0, 0, 4);
  }
  const [a, c] = DDP;
  const x = (a.x + c.x) / 2;
  b.at(x, 8, a.z, [0, 0, 0], [16, 1.9, 8]).ball(1, '#b4bcc4', 0, 0, 0, 3);
  // 곡면을 따라 흐르는 어두운 띠창
  for (const m of DDP) b.at(m.x, 3.2, m.z, [Math.PI / 2, 0, 0], [m.rx * 0.985, m.rz * 0.985, 1]).shape(new THREE.TorusGeometry(1, 0.012, 4, 40), '#475562');
  for (const s of [-1, 1]) b.box(30, 0.05, 5, '#c9cdd0', x, 0, a.z + s * 14.5);
}

function yeouido(b: Brush): void {
  for (const t of YEOUIDO_TOWERS) {
    const g = b.at(t.x, 0, t.z);
    g.box(t.w, t.h, t.w, t.color);
    for (let y = 3; y < t.h - 2; y += 4) g.box(t.w + 0.12, 1.5, t.w + 0.12, t.glass, 0, y, 0);
    g.box(t.w * 0.7, 2, t.w * 0.7, '#7d8791', 0, t.h, 0);
  }
  const { x, z, w, d } = ASSEMBLY;
  const g = b.at(x, 0, z);
  g.box(w, 1.2, d, '#cfcabd').box(w - 4, 8, d - 5, '#d9d4c6', 0, 1.2, 0).box(w - 0.6, 1.4, d - 0.8, '#c5bfb0', 0, 9.2, 0);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) g.box(0.8, 8, 0.8, '#ece7da', -w / 2 + 1.4 + (i * (w - 2.8)) / 7, 1.2, s * (d / 2 - 1.2));
  for (let i = 0; i < 6; i++) g.box(1.4, 5.4, 0.2, '#51697b', -7.5 + i * 3, 2.4, d / 2 - 2.45);
  g.cylinder(5.4, 5.6, 1.2, '#d9d4c6', 0, 10.6, 0, 18);
  g.at(0, 11.8, 0).lathe([[5.4, 0], [5.2, 1.2], [4.4, 2.5], [3, 3.5], [1.4, 4.1], [0, 4.3]], '#6f9d90', 18);
}

function ponds(b: Brush): void {
  for (const p of PONDS) {
    const g = b.at(p.x, 0, p.z, [-Math.PI / 2, 0, 0], [p.rx, p.rz, 1]);
    g.at(0, 0, 0.05).shape(new THREE.RingGeometry(1, 1 + 5 / p.rx, 44), '#dccfae');
    g.at(0, 0, 0.1).shape(new THREE.CircleGeometry(1, 44), '#58a9c4');
    const n = Math.round((p.rx + p.rz) * 1.4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      b.at(p.x + Math.cos(a) * p.rx, 0, p.z + Math.sin(a) * p.rz, [0, -a, 0]).box(0.7, 0.45, 2.1, i % 2 ? '#bdb5a4' : '#cbc3b2');
    }
  }
  // 석촌호수의 오리 배
  const lake = PONDS[1];
  for (const [dx, dz, turn] of [[-14, -5, 0.4], [4, 8, 2.2], [18, -6, 4]] as const) {
    const boat = b.at(lake.x + dx, 0.1, lake.z + dz, [0, turn, 0]);
    boat.at(0, 0.45, 0, [0, 0, 0], [0.8, 0.5, 1.3]).ball(1, '#f7f4ea');
    boat.at(0, 0.7, 0.95, [0.25, 0, 0]).cylinder(0.13, 0.2, 1.1, '#f7f4ea', 0, 0, 0, 6);
    boat.ball(0.26, '#f7f4ea', 0, 1.85, 1.25).box(0.14, 0.09, 0.3, '#f0a13c', 0, 1.75, 1.5);
    boat.box(1.1, 0.08, 1.2, '#e2574c', 0, 1.7, -0.3);
    for (const s of [-1, 1]) boat.box(0.06, 0.9, 0.06, '#8d949c', s * 0.45, 0.8, -0.7);
  }
}

function forest(b: Brush): void {
  const p = PONDS[0];
  const deer = (x: number, z: number, turn: number, size: number, antler: boolean) => {
    const g = b.at(x, 0, z, [0, turn, 0], [size, size, size]);
    const fur = '#b98352';
    g.box(0.42, 0.45, 1, fur, 0, 0.75, 0).box(0.3, 0.12, 0.6, '#efe0c4', 0, 0.68, 0);
    for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(0.1, 0.78, 0.1, '#8f6340', s * 0.14, 0, t * 0.38);
    g.at(0, 1.05, 0.45, [0.45, 0, 0]).box(0.2, 0.65, 0.22, fur);
    g.box(0.22, 0.22, 0.42, fur, 0, 1.55, 0.85);
    g.box(0.12, 0.16, 0.08, '#f4ead6', 0, 0.95, -0.53);
    for (const s of [-1, 1]) {
      g.box(0.16, 0.08, 0.05, fur, s * 0.17, 1.74, 0.72);
      if (antler) {
        g.at(s * 0.08, 1.75, 0.75, [-0.3, 0, -s * 0.45]).box(0.04, 0.55, 0.04, '#e6d3ae').box(0.04, 0.04, 0.25, '#e6d3ae', 0, 0.3, 0.1);
      }
    }
  };
  deer(p.x - 24, p.z + 8, 0.6, 1, true);
  deer(p.x - 27, p.z + 5, 2, 0.9, false);
  deer(p.x - 21, p.z + 12, -1.2, 0.65, false);
  deer(p.x + 6, p.z - 19, 2.8, 1, true);
  deer(p.x + 9, p.z - 21, 1.4, 0.7, false);
}

function jamsilTower(b: Brush): void {
  const { x, z } = JAMSIL_TOWER;
  const g = b.at(x, 0, z);
  g.lathe([[0, 0], [9, 0], [9.4, 26], [8.4, 62], [6.2, 96], [3.6, 122], [0, 122]], '#a5bccb', 16);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    // 위로 갈수록 좁아지는 몸통을 따라 세로 살을 붙인다.
    for (const [y0, r0, y1, r1] of [[0, 9, 26, 9.4], [26, 9.4, 62, 8.4], [62, 8.4, 96, 6.2], [96, 6.2, 122, 3.6]] as const) {
      const lean = Math.atan2(r0 - r1, y1 - y0);
      b.at(x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0, [0, a, 0]).at(0, 0, 0, [-lean, 0, 0]).box(0.4, Math.hypot(y1 - y0, r1 - r0), 0.3, '#dfe7ea');
    }
  }
  for (const s of [-1, 1]) g.at(s * 2.3, 121, 0, [0, 0, s * 0.16]).box(0.7, 9, 3.4, '#dfe7ea');
}

function station(g: Brush): void {
  const { w, d, h } = STATION_SIZE;
  g.box(w, 0.12, d, '#8d949c');
  g.box(w - 0.7, 0.04, d - 0.6, '#242a33', 0, 0.12, 0.2);
  for (let i = 0; i < 6; i++) g.box(w - 0.8, 0.05, 0.3, '#6d747d', 0, 0.16, d / 2 - 0.4 - i * 0.6);
  for (const s of [-1, 1]) {
    g.box(0.25, 1, d, '#c9ccd0', s * (w / 2 - 0.12), 0, 0);
    for (const t of [-1, 0, 1]) g.box(0.14, h - 0.3, 0.14, '#5c656f', s * (w / 2 - 0.12), 0, t * (d / 2 - 0.2));
  }
  g.box(w, h - 0.4, 0.25, '#aeb8c0', 0, 0, -d / 2 + 0.12);
  g.box(w + 0.6, 0.25, d + 0.6, '#2f5d9b', 0, h - 0.3, 0);
}

/** 출입구 이름판. 앞뒤로 하나씩, 글자마다 그림이 달라 따로 만든다. */
export function stationSigns(): THREE.Mesh[] {
  return STATIONS.map((s) => {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 80;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#17407a';
    g.fillRect(0, 0, 384, 80);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(46, 40, 27, 0, 7);
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 38px sans-serif';
    g.fillText(s.name, 224, 43);
    g.fillStyle = '#17407a';
    g.fillText('M', 46, 43);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(STATION_SIZE.w, 0.75), new THREE.MeshBasicMaterial({ map }));
    sign.position.set(s.x, STATION_SIZE.h + 0.2, s.z + STATION_SIZE.d / 2 + 0.32);
    return sign;
  });
}
