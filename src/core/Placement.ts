import type { Treasure, Spot } from '../data/treasures';
import { createRandom } from './random';

/** 국보 사이의 최소 거리(m). 시험판 구역이 좁아 40이고, 맵을 넓히는 M4에서 60으로 늘린다. */
export const MIN_TREASURE_GAP = 40;

export type ChosenSpot = { treasure: Treasure; spot: Spot };

/** 국보마다 후보 하나를 고른다. 서로 너무 가까우면 다시 고른다. */
export function chooseSpots(treasures: readonly Treasure[], seed: number): ChosenSpot[] {
  const random = createRandom(seed);
  for (let attempt = 0; attempt < 500; attempt++) {
    const chosen = treasures.map((treasure) => ({
      treasure,
      spot: treasure.spots[Math.floor(random() * treasure.spots.length)]!,
    }));
    const ok = chosen.every((a, i) =>
      chosen.slice(i + 1).every((b) => Math.hypot(a.spot.x - b.spot.x, a.spot.z - b.spot.z) >= MIN_TREASURE_GAP),
    );
    if (ok) return chosen;
  }
  throw new Error('국보 후보 위치가 서로 너무 가까워 배치할 수 없습니다.');
}
