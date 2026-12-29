export type Landmark = {
  id: string;
  name: string;
  /** 지도에 쓰는 짧은 이름. */
  short: string;
  description: string;
  x: number;
  z: number;
  radius: number;
};

/** 명소 12곳. 화면에 보여주는 순서다. */
export const LANDMARKS: readonly Landmark[] = [
  { id: 'palace', name: '경복궁', short: '경복궁', description: '1395년에 창건된 조선의 으뜸 궁궐', x: -130, z: -275, radius: 50 },
  { id: 'bukchon', name: '북촌 한옥마을', short: '북촌', description: '경복궁 동쪽, 한옥이 모여 있는 오래된 동네', x: -26, z: -291, radius: 42 },
  { id: 'inwang', name: '인왕산 성곽길', short: '인왕산', description: '한양도성 성벽을 따라 걷는 바위산 길', x: -375, z: -375, radius: 75 },
  { id: 'stream', name: '청계천', short: '청계천', description: '서울 도심을 가로질러 흐르는 물길', x: 45, z: -185, radius: 45 },
  { id: 'sungnyemun', name: '숭례문', short: '숭례문', description: '1398년에 세워진 한양도성의 남쪽 정문', x: -174, z: -90, radius: 30 },
  { id: 'ddp', name: '동대문디자인플라자', short: '동대문', description: '곡면 금속판으로 덮인, 2014년에 문을 연 문화 공간', x: 268, z: -187, radius: 38 },
  { id: 'namsan', name: '남산서울타워', short: '남산', description: '남산 꼭대기에서 서울을 내려다보는 탑', x: 30, z: -55, radius: 42 },
  { id: 'forest', name: '서울숲', short: '서울숲', description: '2005년에 문을 연, 사슴이 사는 도심 속 숲', x: 285, z: 55, radius: 55 },
  { id: 'banpo', name: '반포대교 달빛무지개분수', short: '반포대교', description: '다리 양옆에서 한강으로 물줄기를 쏟아내는 분수', x: 60, z: 212, radius: 45 },
  { id: 'yeouido', name: '여의도', short: '여의도', description: '국회의사당과 높은 건물이 모인 한강의 섬', x: -380, z: 212, radius: 62 },
  { id: 'bongeunsa', name: '봉은사', short: '봉은사', description: '신라 때인 794년에 세워졌다고 전하는 절', x: 250, z: 325, radius: 42 },
  { id: 'jamsil', name: '잠실 석촌호수', short: '석촌호수', description: '송파의 두 호수. 봄이면 벚꽃이 물가를 따라 핀다', x: 460, z: 305, radius: 58 },
];

/** 박물관 전시실 안. */
export const START = { x: -62, z: 95, yaw: Math.PI } as const;
