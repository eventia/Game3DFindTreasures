import type { MoveInput } from '../player/Player';

export type Action = 'interact' | 'signal' | 'hint' | 'map' | 'book' | 'pause';

const KEYS: Record<string, Action> = { KeyE: 'interact', KeyQ: 'signal', KeyH: 'hint', KeyM: 'map', KeyB: 'book', Escape: 'pause' };
/** 한글 입력기나 원격 접속에서는 자판 위치(code) 없이 글자만 올 때가 있다. 그때 글자로 자판을 찾는다. */
const LETTERS: Record<string, string> = {
  w: 'KeyW', ㅈ: 'KeyW', ㅉ: 'KeyW', a: 'KeyA', ㅁ: 'KeyA', s: 'KeyS', ㄴ: 'KeyS', d: 'KeyD', ㅇ: 'KeyD',
  e: 'KeyE', ㄷ: 'KeyE', ㄸ: 'KeyE', q: 'KeyQ', ㅂ: 'KeyQ', ㅃ: 'KeyQ', h: 'KeyH', ㅗ: 'KeyH', m: 'KeyM', ㅡ: 'KeyM', b: 'KeyB', ㅠ: 'KeyB',
  shift: 'ShiftLeft', escape: 'Escape', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight',
};
const codeOf = (e: KeyboardEvent): string => e.code || LETTERS[e.key.toLowerCase()] || '';

const STICK_RADIUS = 56;
const MOUSE_SPEED = 0.0024;
const DRAG_SPEED = 0.0055;

/** 키보드·마우스와 터치를 같은 입력으로 바꾼다. */
export class Input {
  sensitivity = 1;
  /** 탐험 화면에서만 true. 아니면 이동과 시점 입력을 무시한다. */
  enabled = false;
  isTouch = window.matchMedia('(pointer: coarse)').matches;
  onAction: (action: Action) => void = () => {};
  /** 마우스 고정이 풀렸을 때. 브라우저가 Esc 키를 가로채므로 이것으로 일시정지한다. */
  onPointerLost: () => void = () => {};

  private readonly keys = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private stickPointer: number | null = null;
  private stickOrigin = { x: 0, y: 0 };
  private stick = { x: 0, y: 0 };
  private lookPointer: number | null = null;
  private lookLast = { x: 0, y: 0 };
  private runToggle = false;
  private releasing = false;

  constructor(
    private readonly surface: HTMLElement,
    private readonly stickBase: HTMLElement,
    private readonly stickKnob: HTMLElement,
    private readonly runButton: HTMLElement,
  ) {
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const code = codeOf(e);
      this.keys.add(code);
      const action = KEYS[code];
      if (action) this.onAction(action);
      if (this.enabled && code.startsWith('Arrow')) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(codeOf(e)));
    window.addEventListener('blur', () => this.reset());

    surface.addEventListener('pointerdown', (e) => this.down(e));
    surface.addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel'] as const) surface.addEventListener(type, (e) => this.up(e));
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('mousemove', (e) => {
      if (this.enabled && this.locked) this.turn(e.movementX * MOUSE_SPEED, e.movementY * MOUSE_SPEED);
    });
    document.addEventListener('pointerlockchange', () => {
      if (this.locked) return;
      if (!this.releasing && this.enabled) this.onPointerLost();
      this.releasing = false;
    });
    runButton.addEventListener('click', () => this.setRun(!this.runToggle));
  }

  private get locked(): boolean {
    return document.pointerLockElement === this.surface;
  }

  /** 마우스를 화면에 고정한다. 거절되면 끌어서 시점을 돌릴 수 있다. */
  capture(): void {
    if (this.isTouch || this.locked) return;
    try {
      void Promise.resolve(this.surface.requestPointerLock()).catch(() => {});
    } catch {
      // 지원하지 않는 브라우저에서는 끌기로 조작한다.
    }
  }

  release(): void {
    if (!this.locked) return;
    this.releasing = true;
    document.exitPointerLock();
  }

  reset(): void {
    this.keys.clear();
    this.stickPointer = this.lookPointer = null;
    this.stick = { x: 0, y: 0 };
    this.lookX = this.lookY = 0;
    this.stickBase.classList.remove('active');
    this.stickBase.style.removeProperty('left');
    this.stickBase.style.removeProperty('top');
    this.stickKnob.style.transform = '';
  }

  private setRun(on: boolean): void {
    this.runToggle = on;
    this.runButton.setAttribute('aria-pressed', String(on));
  }

  private turn(dx: number, dy: number): void {
    this.lookX += dx * this.sensitivity;
    this.lookY += dy * this.sensitivity;
  }

  private down(e: PointerEvent): void {
    if (!this.enabled) return;
    if (e.pointerType === 'touch' && !this.isTouch) {
      this.isTouch = true;
      document.body.classList.add('touch');
    }
    if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45 && this.stickPointer === null) {
      this.stickPointer = e.pointerId;
      this.stickOrigin = { x: e.clientX, y: e.clientY };
      this.stickBase.style.left = `${e.clientX}px`;
      this.stickBase.style.top = `${e.clientY}px`;
      this.stickBase.classList.add('active');
    } else if (this.lookPointer === null) {
      this.lookPointer = e.pointerId;
      this.lookLast = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'mouse') this.capture();
    }
    if (!this.locked) {
      try {
        this.surface.setPointerCapture(e.pointerId);
      } catch {
        // 이미 끝난 포인터는 무시한다.
      }
    }
  }

  private move(e: PointerEvent): void {
    if (!this.enabled) return;
    if (e.pointerId === this.stickPointer) {
      const dx = e.clientX - this.stickOrigin.x;
      const dy = e.clientY - this.stickOrigin.y;
      const k = Math.min(1, STICK_RADIUS / Math.max(1, Math.hypot(dx, dy)));
      this.stick = { x: (dx * k) / STICK_RADIUS, y: (-dy * k) / STICK_RADIUS };
      this.stickKnob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    } else if (e.pointerId === this.lookPointer && !this.locked) {
      this.turn((e.clientX - this.lookLast.x) * DRAG_SPEED, (e.clientY - this.lookLast.y) * DRAG_SPEED);
      this.lookLast = { x: e.clientX, y: e.clientY };
    }
  }

  private up(e: PointerEvent): void {
    if (e.pointerId === this.lookPointer) this.lookPointer = null;
    if (e.pointerId !== this.stickPointer) return;
    this.stickPointer = null;
    this.stick = { x: 0, y: 0 };
    this.stickKnob.style.transform = '';
    this.stickBase.classList.remove('active');
    this.stickBase.style.removeProperty('left');
    this.stickBase.style.removeProperty('top');
  }

  get movement(): MoveInput {
    if (!this.enabled) return { x: 0, y: 0, run: false };
    const on = (...codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    let x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + this.stick.x;
    let y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + this.stick.y;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    } else if (length < 0.12) {
      x = y = 0;
    }
    return { x, y, run: this.runToggle || on('ShiftLeft', 'ShiftRight') === 1 };
  }

  /** 지난번 이후 쌓인 시점 회전량(라디안). */
  takeLook(): { x: number; y: number } {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = this.lookY = 0;
    return look;
  }
}
