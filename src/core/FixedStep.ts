export const STEP = 1 / 60;
/** 탭을 오래 떠났다 와도 한 번에 몰아 계산하지 않도록 제한한다. */
const MAX_FRAME = 0.1;

/** 화면 주사율과 관계없이 일정한 간격으로 규칙을 계산한다. */
export class FixedStep {
  private rest = 0;

  /** 이번 프레임에 필요한 만큼 update를 부르고, 남은 비율(0~1)을 돌려준다. */
  advance(frameSeconds: number, update: (step: number) => void): number {
    this.rest += Math.min(Math.max(frameSeconds, 0), MAX_FRAME);
    while (this.rest >= STEP) {
      update(STEP);
      this.rest -= STEP;
    }
    return this.rest / STEP;
  }
}
