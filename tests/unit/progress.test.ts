import { describe, expect, it } from 'vitest';
import { GameState, type PlacedTreasure } from '../../src/core/GameState';
import { directionName, Hints, STALL_SECONDS } from '../../src/core/Hints';
import { DEFAULT_SETTINGS, parseSave, SaveStore, type KeyValueStore, type SaveData } from '../../src/core/Save';
import { AutoQuality } from '../../src/core/AutoQuality';
import { CollisionWorld } from '../../src/player/Collision';
import { Player } from '../../src/player/Player';
import { SafeSpot } from '../../src/player/SafeSpot';

const ids = ['a', 'b', 'c', 'd', 'e'];
const save: SaveData = {
  version: 1, seed: 5, playSeconds: 61.5, player: { x: 1, z: 2, yaw: 3 },
  bag: ['a'], returned: ['b', 'c'], lockedId: 'd', landmarks: ['palace'], stations: ['yongsan'], hints: { d: 1 },
};
const memory = (): KeyValueStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
};

describe('저장', () => {
  it('저장한 그대로 되살린다', () => {
    const store = new SaveStore(ids, memory());
    expect(store.load()).toBeNull();
    expect(store.save(save)).toBe(true);
    expect(store.load()).toEqual(save);
  });
  it.each([
    ['깨진 글자', '{"version":1,'],
    ['다른 형식', '[]'],
    ['모르는 버전', JSON.stringify({ ...save, version: 99 })],
    ['숫자가 아닌 위치', JSON.stringify({ ...save, player: { x: null, z: 0, yaw: 0 } })],
    ['없는 국보', JSON.stringify({ ...save, bag: ['zzz'] })],
    ['겹치는 국보', JSON.stringify({ ...save, bag: ['b'] })],
    ['가방 초과', JSON.stringify({ ...save, bag: ['a', 'd', 'e', 'c'], returned: [], lockedId: null })],
    ['이미 주운 신호', JSON.stringify({ ...save, lockedId: 'a' })],
    ['이상한 힌트', JSON.stringify({ ...save, hints: { d: 7 } })],
  ])('손상된 저장은 버린다: %s', (_, text) => {
    expect(parseSave(text, ids)).toBeNull();
  });
  it('지하철이 생기기 전의 저장도 이어진다', () => {
    const { stations: _, ...old } = save;
    expect(parseSave(JSON.stringify(old), ids)).toEqual({ ...save, stations: [] });
  });
  it('저장이 막힌 브라우저에서도 오류를 내지 않는다', () => {
    const broken: KeyValueStore = {
      getItem: () => { throw new Error('막힘'); },
      setItem: () => { throw new Error('가득 참'); },
      removeItem: () => {},
    };
    for (const store of [new SaveStore(ids, broken), new SaveStore(ids, null)]) {
      expect(store.load()).toBeNull();
      expect(store.save(save)).toBe(false);
      expect(store.loadSettings()).toEqual(DEFAULT_SETTINGS);
    }
  });
  it('설정 값은 범위 안으로 맞춘다', () => {
    const raw = memory();
    const store = new SaveStore(ids, raw);
    store.saveSettings({ volume: 0, sensitivity: 9, quality: 'low', music: false, calm: true });
    expect(store.loadSettings()).toEqual({ volume: 0, sensitivity: 2, quality: 'low', music: false, calm: true });
    raw.data.set('find-treasures:settings', 'x{');
    expect(store.loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
  it('되살린 진행 상황에서 이어진다', () => {
    const treasures: PlacedTreasure[] = ids.map((id, i) => ({ id, signal: i + 1, position: { x: i, y: 0, z: 0 } }));
    const g = new GameState(treasures, save);
    expect(g.remaining.map((t) => t.id)).toEqual(['d', 'e']);
    expect(g.locked?.id).toBe('d');
    expect(g.playSeconds).toBe(61.5);
    g.bag.push('d');
    expect(save.bag).toEqual(['a']);
  });
});

describe('힌트', () => {
  const wait = (h: Hints, id: string | null, seconds: number, distance = 100) => {
    let offered = 0;
    for (let i = 0; i < seconds; i++) if (h.update(1, id, distance)) offered++;
    return offered;
  };
  it('오래 가까워지지 못하면 한 번 제안한다', () => {
    const h = new Hints();
    expect(wait(h, 'a', STALL_SECONDS)).toBe(0);
    expect(h.take()).toBeNull();
    expect(wait(h, 'a', 30)).toBe(1);
    expect(h.available).toBe(true);
  });
  it('가까워지고 있으면 제안하지 않는다', () => {
    const h = new Hints();
    for (let d = 400; d > 0; d -= 1) expect(h.update(1, 'a', d)).toBe(false);
  });
  it('두 단계까지 열리고, 단계 사이에 다시 기다린다', () => {
    const h = new Hints();
    wait(h, 'a', STALL_SECONDS + 1);
    expect(h.take()).toBe(1);
    expect(h.available).toBe(false);
    wait(h, 'a', STALL_SECONDS + 1);
    expect(h.take()).toBe(2);
    expect(wait(h, 'a', STALL_SECONDS * 3)).toBe(0);
  });
  it('신호를 바꾸면 시간을 새로 재고, 연 힌트는 남는다', () => {
    const h = new Hints();
    wait(h, 'a', STALL_SECONDS + 1);
    h.take();
    wait(h, 'b', STALL_SECONDS - 5);
    expect(h.available).toBe(false);
    expect(h.levelOf('a')).toBe(1);
    expect(new Hints(h.toJSON()).levelOf('a')).toBe(1);
  });
  it('반환소를 가리킬 때는 제안하지 않는다', () => {
    expect(wait(new Hints(), null, STALL_SECONDS * 2)).toBe(0);
  });
  it('여덟 방향을 구분한다', () => {
    const o = { x: 0, y: 0, z: 0 };
    const to = (x: number, z: number) => directionName(o, { x, y: 0, z });
    expect([to(0, -9), to(9, -9), to(9, 0), to(9, 9), to(0, 9), to(-9, 9), to(-9, 0), to(-9, -9)]).toEqual([
      '북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽',
    ]);
  });
});

describe('자동 품질', () => {
  const run = (q: AutoQuality, fps: number, seconds: number) => {
    let changes = 0;
    for (let i = 0; i < fps * seconds; i++) if (q.update(1 / fps)) changes++;
    return changes;
  };
  it('느리면 한 단계씩 내리고, 빠르면 그대로 둔다', () => {
    const q = new AutoQuality();
    expect(run(q, 60, 20)).toBe(0);
    expect(run(q, 20, 5)).toBe(1);
    expect(q.level).toBe(1);
    expect(run(q, 15, 60)).toBe(1);
    expect(q.level).toBe(0);
  });
  it('탭을 옮겼다 돌아온 것을 느린 것으로 보지 않는다', () => {
    const q = new AutoQuality();
    for (let i = 0; i < 50; i++) q.update(3);
    expect(q.level).toBe(2);
  });
});

describe('갇힘 방지', () => {
  const world = new CollisionWorld([{ kind: 'box', x: 20, z: 0, hw: 5, hd: 5, h: 10 }], { minX: -50, maxX: 50, minZ: -50, maxZ: 50 });
  const heightAt = (x: number) => (x < -20 ? -3 : 0);
  const make = () => {
    const player = new Player({ x: 5, z: 0, yaw: 0 }, world, heightAt);
    const safe = new SafeSpot(world, heightAt, { x: 0, z: 0 });
    for (let i = 0; i < 90; i++) safe.update(1 / 60, player);
    return { player, safe };
  };
  it('평소에는 건드리지 않는다', () => {
    const { player, safe } = make();
    expect(safe.update(1, player)).toBe(false);
    expect(player.x).toBe(5);
  });
  it.each([['건물 안', 20], ['물속', -30], ['계산 오류', NaN]])('%s이면 마지막 안전한 자리로 돌아온다', (_, x) => {
    const { player, safe } = make();
    player.x = x;
    expect(safe.update(1 / 60, player)).toBe(true);
    expect(player.x).toBe(5);
    expect(player.z).toBe(0);
  });
});
