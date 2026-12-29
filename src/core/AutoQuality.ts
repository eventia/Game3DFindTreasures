/** 그래픽 품질. auto는 측정한 fps에 맞춰 단계를 내린다. */
export type QualitySetting = 'auto' | 'high' | 'low';
/** 2 = 높음, 1 = 그림자 없음, 0 = 해상도와 보이는 거리까지 낮춤. */
export type QualityLevel = 0 | 1 | 2;

const WINDOW_SECONDS = 4;
const MIN_FPS = 28;

/** 느린 상태가 이어지면 품질을 한 단계씩 내린다. 오르내리며 깜빡이지 않도록 다시 올리지는 않는다. */
export class AutoQuality {
  level: QualityLevel = 2;
  private seconds = 0;
  private frames = 0;

  /** 매 프레임 부른다. 이번에 단계가 바뀌었으면 true. */
  update(elapsed: number): boolean {
    // 탭을 옮겼다가 돌아온 순간의 긴 간격은 느린 것이 아니다.
    if (elapsed > 0.5) {
      this.seconds = this.frames = 0;
      return false;
    }
    this.seconds += elapsed;
    this.frames++;
    if (this.seconds < WINDOW_SECONDS) return false;
    const fps = this.frames / this.seconds;
    this.seconds = this.frames = 0;
    if (fps >= MIN_FPS || this.level === 0) return false;
    this.level = (this.level - 1) as QualityLevel;
    return true;
  }
}
