import * as THREE from 'three';
import type { CollisionWorld } from './Collision';

const DISTANCE = 5.6;
const MIN_PITCH = -0.45;
const MAX_PITCH = 1.1;

/** 플레이어를 뒤에서 따라가는 3인칭 카메라. */
export class FollowCamera {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1200);
  yaw: number;
  /** 양수면 위에서 내려다본다. */
  pitch = 0.16;
  private distance = DISTANCE;

  constructor(
    yaw: number,
    private readonly world: CollisionWorld,
    private readonly heightAt: (x: number, z: number) => number,
  ) {
    this.yaw = yaw;
  }

  look(dx: number, dy: number): void {
    this.yaw -= dx;
    this.pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, this.pitch + dy));
  }

  update(dt: number, target: { x: number; y: number; z: number }): void {
    // 오른쪽 어깨 너머로 보아 캐릭터가 가운데를 가리지 않게 한다.
    const head = { x: target.x, y: target.y + 1.9, z: target.z };
    const flat = Math.cos(this.pitch);
    const direction = { x: -Math.sin(this.yaw) * flat, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * flat };
    const at = (d: number) => ({ x: head.x + direction.x * d, y: head.y + direction.y * d, z: head.z + direction.z * d });
    const free = Math.max(0.6, this.world.clearFraction(head, at(DISTANCE), 0.3) * DISTANCE);
    // 막히면 즉시 당기고, 풀리면 천천히 물러난다.
    this.distance = free < this.distance ? free : this.distance + (free - this.distance) * (1 - Math.exp(-5 * dt));
    const p = at(this.distance);
    p.y = Math.max(p.y, this.heightAt(p.x, p.z) + 0.35);
    this.camera.position.set(p.x, p.y, p.z);
    this.camera.lookAt(head.x - direction.x * 4, head.y - direction.y * 4 + 0.35, head.z - direction.z * 4);
  }

  /** 카메라가 너무 가까우면 캐릭터를 숨겨 화면을 가리지 않게 한다. */
  get tooClose(): boolean {
    return this.distance < 1.2;
  }
}
