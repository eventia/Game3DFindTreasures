import * as THREE from 'three';
import { deckHeight, RIVER_WATER, SPANS } from './terrain';

/** 반포대교 양옆에서 쏟아지는 무지개 물줄기. */
export class Fountain {
  readonly root = new THREE.Group();
  private readonly texture: THREE.CanvasTexture;
  private readonly x: number;
  private readonly z: number;

  constructor() {
    const span = SPANS.find((s) => s.x === 60)!;
    this.x = span.x;
    this.z = (span.z0 + span.z1) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 128;
    const g = canvas.getContext('2d')!;
    // 줄기마다 길이와 위치가 다른 세로 물방울 자국
    for (let i = 0; i < 90; i++) {
      const length = 14 + ((i * 37) % 40);
      g.fillStyle = `rgba(255,255,255,${0.35 + ((i * 13) % 50) / 100})`;
      const y = (i * 53) % 128;
      g.fillRect((i * 29) % 64, y, 2, length);
      g.fillRect((i * 29) % 64, y - 128, 2, length);
    }
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.wrapS = this.texture.wrapT = THREE.RepeatWrapping;
    const position: number[] = [];
    const color: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    const c = new THREE.Color();
    const from = span.z0 + 22;
    const to = span.z1 - 22;
    const columns = 28;
    const rows = 9;
    for (const side of [-1, 1]) {
      const base = position.length / 3;
      for (let i = 0; i <= columns; i++) {
        const z = from + ((to - from) * i) / columns;
        const top = deckHeight(span, z) - 0.3;
        c.setHSL(i / columns, 0.75, 0.72);
        for (let j = 0; j <= rows; j++) {
          const t = j / rows;
          const y = top + 2.2 * Math.sin(t * Math.PI * 0.55) - (top + 2.2 - RIVER_WATER) * t * t;
          position.push(span.x + side * (span.width / 2 + 0.3 + t * 12), y, z);
          color.push(c.r, c.g, c.b);
          uv.push(i * 0.75, t * 1.4);
          if (i < columns && j < rows) {
            const a = base + i * (rows + 1) + j;
            index.push(a, a + 1, a + rows + 1, a + 1, a + rows + 2, a + rows + 1);
          }
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    this.root.add(
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: this.texture, vertexColors: true, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })),
    );
  }

  update(time: number, camera: THREE.Vector3): void {
    this.root.visible = Math.hypot(camera.x - this.x, camera.z - this.z) < 420;
    this.texture.offset.y = -((time * 0.9) % 1);
  }
}
