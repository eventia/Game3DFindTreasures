import { distanceBetween, type Point3 } from './Detector';

export const BAG_CAPACITY = 3;
export const PICKUP_RANGE = 2.5;
export const BEAM_RANGE = 15;

export type PlacedTreasure = { id: string; signal: number; position: Point3 };

/** 저장했다가 되살리는 진행 상황. */
export type Progress = { bag: string[]; returned: string[]; lockedId: string | null; playSeconds: number };

/** 진행 상태와 규칙. 3D 화면을 전혀 모른다. */
export class GameState {
  readonly bag: string[] = [];
  readonly returned: string[] = [];
  /** 탐지기가 가리키는 국보. null이면 국보 대신 반환소를 가리킨다. */
  lockedId: string | null = null;
  playSeconds = 0;

  constructor(
    readonly treasures: readonly PlacedTreasure[],
    progress?: Progress,
  ) {
    if (!progress) return;
    this.bag.push(...progress.bag);
    this.returned.push(...progress.returned);
    this.lockedId = progress.lockedId;
    this.playSeconds = progress.playSeconds;
  }

  /** 아직 길에 남아 있는 국보. 신호 번호 순서. */
  get remaining(): PlacedTreasure[] {
    return this.treasures
      .filter((t) => !this.bag.includes(t.id) && !this.returned.includes(t.id))
      .sort((a, b) => a.signal - b.signal);
  }

  get locked(): PlacedTreasure | null {
    return this.treasures.find((t) => t.id === this.lockedId) ?? null;
  }

  get bagFull(): boolean {
    return this.bag.length >= BAG_CAPACITY;
  }

  get complete(): boolean {
    return this.returned.length === this.treasures.length;
  }

  lockNearest(player: Point3): void {
    let best: PlacedTreasure | null = null;
    let bestDistance = Infinity;
    for (const treasure of this.remaining) {
      const distance = distanceBetween(player, treasure.position);
      if (distance < bestDistance) {
        best = treasure;
        bestDistance = distance;
      }
    }
    this.lockedId = best?.id ?? null;
  }

  /** 다음 신호로 바꾼다. 가방에 국보가 있으면 반환소도 차례에 들어간다. 바뀌었으면 true. */
  cycleSignal(): boolean {
    const list: (string | null)[] = this.remaining.map((t) => t.id);
    if (this.bag.length > 0) list.push(null);
    if (list.length === 0) return false;
    const next = list[(list.indexOf(this.lockedId) + 1) % list.length]!;
    const changed = next !== this.lockedId;
    this.lockedId = next;
    return changed;
  }

  /** 손이 닿는 가장 가까운 국보. 어떤 신호를 고정했는지와 관계없이 주울 수 있다. */
  reachable(player: Point3): PlacedTreasure | null {
    let best: PlacedTreasure | null = null;
    let bestDistance = PICKUP_RANGE;
    for (const treasure of this.remaining) {
      const distance = distanceBetween(player, treasure.position);
      if (distance <= bestDistance) {
        best = treasure;
        bestDistance = distance;
      }
    }
    return best;
  }

  pickUp(player: Point3): PlacedTreasure | null {
    if (this.bagFull) return null;
    const treasure = this.reachable(player);
    if (!treasure) return null;
    this.bag.push(treasure.id);
    if (this.bagFull) this.lockedId = null;
    else if (this.lockedId === treasure.id) this.lockNearest(player);
    return treasure;
  }

  /** 하나를 돌려준다. id를 주지 않으면 가방에 먼저 넣은 것부터다. */
  returnOne(player: Point3, id = this.bag[0]): string | null {
    const index = id === undefined ? -1 : this.bag.indexOf(id);
    if (id === undefined || index < 0) return null;
    this.bag.splice(index, 1);
    this.returned.push(id);
    // 다 돌려주면 반환소 안내를 끝내고 다음 국보를 찾게 한다.
    if (this.bag.length === 0 && this.lockedId === null) this.lockNearest(player);
    return id;
  }
}
