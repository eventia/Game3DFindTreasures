import type { Point3 } from './Detector';

/** 0 = 힌트 없음, 1 = 동네 이름, 2 = 동네 이름과 방향. */
export type HintLevel = 0 | 1 | 2;

/** 이 시간(초) 동안 가까워지지 못하면 힌트를 제안한다. */
export const STALL_SECONDS = 120;
/** 이만큼(m) 더 가까워져야 진전으로 본다. */
const PROGRESS = 8;

const DIRECTIONS = ['남쪽', '남동쪽', '동쪽', '북동쪽', '북쪽', '북서쪽', '서쪽', '남서쪽'] as const;

/** from에서 to를 바라본 방향. +x가 동쪽, +z가 남쪽이다. */
export function directionName(from: Point3, to: Point3): string {
  const turn = Math.atan2(to.x - from.x, to.z - from.z) / (Math.PI / 4);
  return DIRECTIONS[(Math.round(turn) + 8) % 8]!;
}

/** 같은 국보를 오래 헤매는지 지켜보다가 힌트를 제안한다. 받을지는 플레이어가 정한다. */
export class Hints {
  private readonly levels = new Map<string, HintLevel>();
  private targetId: string | null = null;
  private best = Infinity;
  private stalled = 0;

  constructor(saved: Record<string, HintLevel> = {}) {
    for (const [id, level] of Object.entries(saved)) this.levels.set(id, level);
  }

  levelOf(id: string): HintLevel {
    return this.levels.get(id) ?? 0;
  }

  get available(): boolean {
    return this.targetId !== null && this.stalled >= STALL_SECONDS && this.levelOf(this.targetId) < 2;
  }

  /** 탐험 시간이 흐를 때마다 부른다. 이번에 새로 힌트를 제안하게 됐으면 true. */
  update(dt: number, targetId: string | null, distance: number): boolean {
    if (targetId !== this.targetId) {
      this.targetId = targetId;
      this.best = distance;
      this.stalled = 0;
      return false;
    }
    if (targetId === null) return false;
    const before = this.available;
    // 이미 제안한 힌트는 조금 가까워졌다고 거두지 않는다.
    if (!before && distance < this.best - PROGRESS) {
      this.best = distance;
      this.stalled = 0;
    } else {
      this.stalled += dt;
    }
    return !before && this.available;
  }

  /** 힌트를 한 단계 연다. 열었으면 새 단계를 돌려준다. */
  take(): HintLevel | null {
    if (!this.available || this.targetId === null) return null;
    const level = (this.levelOf(this.targetId) + 1) as HintLevel;
    this.levels.set(this.targetId, level);
    this.stalled = 0;
    return level;
  }

  toJSON(): Record<string, HintLevel> {
    return Object.fromEntries(this.levels);
  }
}
