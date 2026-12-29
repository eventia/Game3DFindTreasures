import { describe, expect, it } from 'vitest';
import { beepInterval, distanceBetween, levelFor } from '../../src/core/Detector';
import { BAG_CAPACITY, GameState, type PlacedTreasure } from '../../src/core/GameState';
import { FixedStep } from '../../src/core/FixedStep';
import { Screens } from '../../src/core/Screens';

const at = (x: number, z = 0, y = 0) => ({ x, y, z });
const placed = (n: number): PlacedTreasure[] =>
  Array.from({ length: n }, (_, i) => ({ id: `t${i + 1}`, signal: i + 1, position: at(i * 100) }));

describe('탐지기', () => {
  it('경계값에서 단계가 바뀐다', () => {
    expect([300, 299.9, 100, 99.9, 30, 29.9, 10, 9.9].map((d) => levelFor(d))).toEqual([1, 2, 2, 3, 3, 4, 4, 5]);
  });
  it('멀어질 때는 5%를 넘어야 단계가 내려간다', () => {
    expect(levelFor(10.4, 5)).toBe(5);
    expect(levelFor(10.6, 5)).toBe(4);
    expect(levelFor(400, 5)).toBe(1);
    expect(levelFor(9.9, 1)).toBe(5);
  });
  it('높이 차이도 거리에 포함한다', () => {
    expect(distanceBetween(at(0), at(3, 0, 4))).toBe(5);
  });
  it('신호음은 가까울수록 빨라진다', () => {
    expect(beepInterval(500)).toBe(1.5);
    expect(beepInterval(300)).toBe(1.5);
    expect(beepInterval(5)).toBe(0.12);
    expect(beepInterval(100)).toBeGreaterThan(beepInterval(50));
    expect(beepInterval(50)).toBeGreaterThan(beepInterval(11));
  });
});

describe('게임 규칙', () => {
  it('가장 가까운 신호를 고르고 차례로 바꾼다', () => {
    const g = new GameState(placed(3));
    g.lockNearest(at(190));
    expect(g.lockedId).toBe('t3');
    expect(g.cycleSignal()).toBe(true);
    expect(g.lockedId).toBe('t1');
  });
  it('2.5 m 안에서만 줍고, 주우면 다음 신호로 넘어간다', () => {
    const g = new GameState(placed(2));
    g.lockNearest(at(0));
    expect(g.pickUp(at(2.6))).toBeNull();
    expect(g.pickUp(at(2.5))?.id).toBe('t1');
    expect(g.lockedId).toBe('t2');
    expect(g.remaining.map((t) => t.id)).toEqual(['t2']);
  });
  it('다른 신호를 고정했으면 주워도 유지한다', () => {
    const g = new GameState(placed(3));
    g.lockedId = 't3';
    g.pickUp(at(0));
    expect(g.lockedId).toBe('t3');
  });
  it('가방에는 3점까지만 들어간다', () => {
    const g = new GameState(placed(4));
    for (let i = 0; i < 4; i++) g.pickUp(at(i * 100));
    expect(g.bag).toHaveLength(BAG_CAPACITY);
    expect(g.pickUp(at(300))).toBeNull();
    g.returnOne(at(0));
    expect(g.pickUp(at(300))?.id).toBe('t4');
  });
  it('국보를 다 주우면 반환소를 가리킨다', () => {
    const g = new GameState(placed(2));
    g.lockNearest(at(0));
    g.pickUp(at(0));
    expect(g.lockedId).toBe('t2');
    g.pickUp(at(100));
    expect(g.lockedId).toBeNull();
  });
  it('가방이 가득 차면 반환소를 가리키고, 비우면 다음 국보를 가리킨다', () => {
    const g = new GameState(placed(5));
    g.lockedId = 't5';
    for (let i = 0; i < 3; i++) g.pickUp(at(i * 100));
    expect(g.lockedId).toBeNull();
    g.returnOne(at(0));
    g.returnOne(at(0));
    expect(g.lockedId).toBeNull();
    g.returnOne(at(0));
    expect(g.lockedId).toBe('t4');
  });
  it('가방에 국보가 있을 때만 신호 바꾸기로 반환소를 고를 수 있다', () => {
    const g = new GameState(placed(2));
    g.lockNearest(at(100));
    g.cycleSignal();
    expect(g.lockedId).toBe('t1');
    g.pickUp(at(0));
    expect(g.lockedId).toBe('t2');
    g.cycleSignal();
    expect(g.lockedId).toBeNull();
    g.cycleSignal();
    expect(g.lockedId).toBe('t2');
  });
  it('모두 돌려주면 완료된다', () => {
    const g = new GameState(placed(2));
    g.pickUp(at(0));
    g.pickUp(at(100));
    expect(g.lockedId).toBeNull();
    expect(g.cycleSignal()).toBe(false);
    expect(g.returnOne(at(0))).toBe('t1');
    expect(g.complete).toBe(false);
    expect(g.returnOne(at(0))).toBe('t2');
    expect(g.returnOne(at(0))).toBeNull();
    expect(g.complete).toBe(true);
  });
});

describe('게임 루프와 화면 전환', () => {
  it('화면 주사율이 달라도 같은 횟수를 계산한다', () => {
    const count = (fps: number) => {
      const loop = new FixedStep();
      let n = 0;
      for (let i = 0; i < fps * 2; i++) loop.advance(1 / fps, () => n++);
      return n;
    };
    for (const fps of [30, 60, 144]) expect(Math.abs(count(fps) - 120)).toBeLessThanOrEqual(1);
  });
  it('오래 멈췄다 돌아와도 몰아서 계산하지 않는다', () => {
    let n = 0;
    new FixedStep().advance(30, () => n++);
    expect(n).toBeLessThanOrEqual(6);
  });
  it('허용되지 않은 전환은 무시한다', () => {
    const s = new Screens();
    expect(s.go('card')).toBe(false);
    expect(s.go('explore')).toBe(true);
    expect(s.go('card')).toBe(true);
    expect(s.go('pause')).toBe(false);
    expect(s.current).toBe('card');
  });
});
