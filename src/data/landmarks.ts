export type Landmark = {
  id: string;
  name: string;
  description: string;
  x: number;
  z: number;
  radius: number;
};

export const LANDMARKS: readonly Landmark[] = [
  { id: 'palace', name: '경복궁', description: '1395년에 창건된 조선의 으뜸 궁궐', x: -130, z: -275, radius: 34 },
  { id: 'stream', name: '청계천', description: '서울 도심을 가로질러 흐르는 물길', x: 45, z: -185, radius: 45 },
  { id: 'bukchon', name: '북촌 한옥마을', description: '경복궁 동쪽, 한옥이 모여 있는 오래된 동네', x: -26, z: -291, radius: 42 },
  { id: 'sungnyemun', name: '숭례문', description: '1398년에 세워진 한양도성의 남쪽 정문', x: -174, z: -90, radius: 30 },
  { id: 'inwang', name: '인왕산 성곽길', description: '한양도성 성벽을 따라 걷는 바위산 길', x: -375, z: -375, radius: 75 },
  { id: 'bongeunsa', name: '봉은사', description: '신라 때인 794년에 세워졌다고 전하는 절', x: 250, z: 325, radius: 42 },
];

/** 도심의 임시 반환소. 박물관까지 빨리 갈 수 있는 지하철이 생기면(T-407) 없앤다. */
export const RETURN_POINT = { x: -112, z: -244, radius: 4 } as const;
export const START = { x: -127, z: -236, yaw: Math.PI } as const;
