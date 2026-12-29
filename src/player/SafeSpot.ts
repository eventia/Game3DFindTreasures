import { WADE_LIMIT } from '../world/terrain';
import type { CollisionWorld } from './Collision';
import { PLAYER_RADIUS, type Player } from './Player';

const CHECK_SECONDS = 1;
/** 조금 스친 정도는 넘어가고, 확실히 파묻혔을 때만 갇힌 것으로 본다. */
const TOLERANCE = 0.15;

/** 설 수 있는 자리를 매초 기억해 두었다가, 갇히거나 떨어지면 되돌린다. */
export class SafeSpot {
  private last: { x: number; z: number };
  private untilCheck = CHECK_SECONDS;

  constructor(
    private readonly world: CollisionWorld,
    private readonly heightAt: (x: number, z: number) => number,
    private readonly fallback: { x: number; z: number },
  ) {
    this.last = fallback;
  }

  isSafe(x: number, z: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    return this.heightAt(x, z) >= WADE_LIMIT - 0.1 && !this.world.blocked(x, z, PLAYER_RADIUS - TOLERANCE);
  }

  /** 되돌렸으면 true. */
  update(dt: number, player: Player): boolean {
    if (!this.isSafe(player.x, player.z)) {
      const spot = this.isSafe(this.last.x, this.last.z) ? this.last : this.fallback;
      player.teleport(spot.x, spot.z);
      return true;
    }
    this.untilCheck -= dt;
    if (this.untilCheck <= 0) {
      this.untilCheck = CHECK_SECONDS;
      this.last = { x: player.x, z: player.z };
    }
    return false;
  }
}
