export type Point3 = { x: number; y: number; z: number };

/** 1 = 멀리, 5 = 바로 근처. 화면의 막대 개수와 같다. */
export type DetectorLevel = 1 | 2 | 3 | 4 | 5;

export const LEVEL_NAMES: Record<DetectorLevel, string> = {
  1: '멀리',
  2: '같은 동네',
  3: '가까움',
  4: '매우 가까움',
  5: '바로 근처!',
};

/** 해당 단계에 들어가려면 거리가 이 값(m)보다 작아야 한다. */
const ENTER_BELOW: Record<DetectorLevel, number> = { 1: Infinity, 2: 300, 3: 100, 4: 30, 5: 10 };
/** 멀어질 때 경계에서 깜빡이지 않게 두는 여유. */
const LEAVE_MARGIN = 1.05;

const FAR = 300;
const NEAR = 10;
const SLOW_BEEP = 1.5;
const FAST_BEEP = 0.12;

export function distanceBetween(a: Point3, b: Point3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function levelFor(distance: number, previous?: DetectorLevel): DetectorLevel {
  let level: DetectorLevel = 1;
  for (const candidate of [2, 3, 4, 5] as const) {
    if (distance < ENTER_BELOW[candidate]) level = candidate;
  }
  if (previous !== undefined && level < previous && distance <= ENTER_BELOW[previous] * LEAVE_MARGIN) {
    return previous;
  }
  return level;
}

/** 신호음 사이의 간격(초). 가까울수록 짧다. */
export function beepInterval(distance: number): number {
  if (distance >= FAR) return SLOW_BEEP;
  if (distance < NEAR) return FAST_BEEP;
  const t = Math.log(distance / NEAR) / Math.log(FAR / NEAR);
  return FAST_BEEP * (SLOW_BEEP / FAST_BEEP) ** t;
}
