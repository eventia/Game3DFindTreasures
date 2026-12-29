import { WADE_LIMIT } from '../world/terrain';
import type { CollisionWorld } from './Collision';

export const WALK_SPEED = 5;
export const RUN_SPEED = 9;
export const PLAYER_RADIUS = 0.4;
/** 35도보다 가파르면 오를 수 없다. */
const MAX_SLOPE = Math.tan((35 * Math.PI) / 180);

/** 이동 입력. x는 오른쪽, y는 앞쪽이고 길이는 1 이하다. */
export type MoveInput = { x: number; y: number; run: boolean };

const approach = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

export class Player {
  x: number;
  y: number;
  z: number;
  /** 바라보는 방향. 0이면 +z(남쪽), PI면 북쪽. */
  yaw: number;
  /** 실제로 움직인 속도(m/s). 걷기 동작에 쓴다. */
  speed = 0;
  private vx = 0;
  private vz = 0;

  constructor(
    start: { x: number; z: number; yaw: number },
    private readonly world: CollisionWorld,
    private readonly heightAt: (x: number, z: number) => number,
  ) {
    this.x = start.x;
    this.z = start.z;
    this.yaw = start.yaw;
    this.y = heightAt(start.x, start.z);
  }

  /** cameraYaw는 카메라가 바라보는 방향이다. */
  update(dt: number, input: MoveInput, cameraYaw: number): void {
    const top = input.run ? RUN_SPEED : WALK_SPEED;
    const sin = Math.sin(cameraYaw);
    const cos = Math.cos(cameraYaw);
    const wantX = (sin * input.y - cos * input.x) * top;
    const wantZ = (cos * input.y + sin * input.x) * top;
    this.vx = approach(this.vx, wantX, 12, dt);
    this.vz = approach(this.vz, wantZ, 12, dt);

    const oldX = this.x;
    const oldZ = this.z;
    const dx = this.vx * dt;
    const dz = this.vz * dt;
    if (!this.tryMove(dx, dz)) this.slide(dx, dz);
    this.speed = Math.hypot(this.x - oldX, this.z - oldZ) / dt;
    this.y = approach(this.y, this.heightAt(this.x, this.z), 18, dt);

    if (Math.hypot(input.x, input.y) > 0.05) {
      const turn = Math.atan2(wantX, wantZ) - this.yaw;
      this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
    }
  }

  /** 물가나 비탈에 막히면 높이가 같은 쪽으로 미끄러지듯 따라간다. */
  private slide(dx: number, dz: number): void {
    const reach = 1;
    const gx = this.heightAt(this.x + reach, this.z) - this.heightAt(this.x - reach, this.z);
    const gz = this.heightAt(this.x, this.z + reach) - this.heightAt(this.x, this.z - reach);
    const steep = Math.hypot(gx, gz);
    if (steep < 1e-6) return;
    const tx = -gz / steep;
    const tz = gx / steep;
    const along = dx * tx + dz * tz;
    // 등고선이 휘어 있을 때 물 쪽으로 밀리지 않게 살짝 위쪽으로 붙인다.
    const up = Math.abs(along) * 0.15;
    if (this.tryMove(tx * along, tz * along)) return;
    this.tryMove(tx * along + (gx / steep) * up, tz * along + (gz / steep) * up);
  }

  private tryMove(dx: number, dz: number): boolean {
    const next = this.world.resolve(this.x + dx, this.z + dz, PLAYER_RADIUS);
    const run = Math.hypot(next.x - this.x, next.z - this.z);
    if (run < 1e-6) return false;
    const height = this.heightAt(next.x, next.z);
    const rise = Math.abs(height - this.heightAt(this.x, this.z));
    if (height < WADE_LIMIT || rise / run > MAX_SLOPE) return false;
    this.x = next.x;
    this.z = next.z;
    return true;
  }

  teleport(x: number, z: number): void {
    const p = this.world.resolve(x, z, PLAYER_RADIUS);
    this.x = p.x;
    this.z = p.z;
    this.y = this.heightAt(p.x, p.z);
    this.vx = this.vz = this.speed = 0;
  }
}
