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
];

/** 시험판에서 국보를 돌려주는 임시 지점. 박물관이 생기면(M4) 없앤다. */
export const RETURN_POINT = { x: -112, z: -244, radius: 4 } as const;
export const START = { x: -127, z: -236, yaw: Math.PI } as const;
