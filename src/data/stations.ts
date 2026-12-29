export type Station = { id: string; name: string; x: number; z: number };

/** 지하철 출입구. 가까이 가면 등록되고, 지도에서 눌러 이동한다. 출구는 남쪽(+z)이다. */
export const STATIONS: readonly Station[] = [
  { id: 'yongsan', name: '용산역', x: -88, z: 70 },
  { id: 'gwanghwamun', name: '광화문역', x: -112, z: -246 },
  { id: 'dongdaemun', name: '동대문역', x: 226, z: -200 },
  { id: 'yeouido', name: '여의도역', x: -364, z: 220 },
  { id: 'samseong', name: '삼성역', x: 206, z: 360 },
  { id: 'jamsil', name: '잠실역', x: 396, z: 361 },
];
/** 박물관 옆 역. 처음부터 등록되어 있다. */
export const HOME_STATION = 'yongsan';
export const STATION_SIZE = { w: 3.6, d: 6, h: 3.2 } as const;
export const STATION_RANGE = 9;
export const exitOf = (s: Station) => ({ x: s.x, z: s.z + 5 });
