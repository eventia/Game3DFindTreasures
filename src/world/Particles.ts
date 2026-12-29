import * as THREE from 'three';

export type Burst = { x: number; y: number; z: number; count: number; speed: number; life: number; colors: readonly string[]; up?: number };

/** 색종이와 불꽃놀이에 쓰는 점 입자. */
export class Particles {
  readonly points: THREE.Points;
  private readonly velocity: Float32Array;
  private readonly life: Float32Array;
  private readonly position: THREE.BufferAttribute;
  private readonly color: THREE.BufferAttribute;
  private next = 0;
  private alive = 0;

  constructor(private readonly capacity: number, size: number, private readonly gravity: number, private readonly drag: number) {
    this.velocity = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    const geometry = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(capacity * 3).fill(-9999), 3);
    this.color = new THREE.BufferAttribute(new Float32Array(capacity * 3), 3);
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('color', this.color);
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({ size, vertexColors: true, fog: false }));
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  burst(b: Burst): void {
    const c = new THREE.Color();
    for (let n = 0; n < b.count; n++) {
      const i = this.next;
      this.next = (this.next + 1) % this.capacity;
      const turn = Math.random() * Math.PI * 2;
      const rise = Math.random() * 2 - 1;
      const flat = Math.sqrt(1 - rise * rise);
      const speed = b.speed * (0.75 + Math.random() * 0.35);
      this.velocity.set([Math.cos(turn) * flat * speed, rise * speed + (b.up ?? 0), Math.sin(turn) * flat * speed], i * 3);
      this.position.setXYZ(i, b.x, b.y, b.z);
      c.set(b.colors[Math.floor(Math.random() * b.colors.length)]!);
      this.color.setXYZ(i, c.r, c.g, c.b);
      this.life[i] = b.life * (0.7 + Math.random() * 0.3);
    }
    this.color.needsUpdate = true;
    this.alive = Math.max(this.alive, b.life);
  }

  update(dt: number): void {
    this.alive -= dt;
    this.points.visible = this.alive > 0;
    if (!this.points.visible) return;
    const slow = Math.exp(-this.drag * dt);
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i]! <= 0) continue;
      this.life[i]! -= dt;
      if (this.life[i]! <= 0) {
        this.position.setY(i, -9999);
        continue;
      }
      const k = i * 3;
      this.velocity[k]! *= slow;
      this.velocity[k + 1] = this.velocity[k + 1]! * slow - this.gravity * dt;
      this.velocity[k + 2]! *= slow;
      this.position.setXYZ(
        i,
        this.position.getX(i) + this.velocity[k]! * dt,
        this.position.getY(i) + this.velocity[k + 1]! * dt,
        this.position.getZ(i) + this.velocity[k + 2]! * dt,
      );
    }
    this.position.needsUpdate = true;
  }

  clear(): void {
    this.alive = 0;
    this.life.fill(0);
    this.points.visible = false;
  }
}
