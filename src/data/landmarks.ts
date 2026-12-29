export type Landmark = {
  id: string;
  name: string;
  /** 지도에 쓰는 짧은 이름. */
  short: string;
  description: string;
  sourceUrl: string;
  x: number;
  z: number;
  radius: number;
};

/** 명소 12곳. 화면에 보여주는 순서다. */
export const LANDMARKS: readonly Landmark[] = [
  { id: 'palace', name: '경복궁', short: '경복궁', description: '1395년에 처음 지은 조선 왕조의 첫 번째 정궁', sourceUrl: 'https://theme.archives.go.kr/next/koreaOfRecord/royalPalace.do', x: -130, z: -275, radius: 50 },
  { id: 'bukchon', name: '북촌 한옥마을', short: '북촌', description: '조선 시대 권문세가가 모여 살던 곳. 1930년대에 지은 도시 한옥이 많이 남아 있다', sourceUrl: 'https://mediahub.seoul.go.kr/archives/1504554', x: -26, z: -291, radius: 42 },
  { id: 'inwang', name: '인왕산 성곽길', short: '인왕산', description: '기암괴석이 많고 한양도성 성벽이 지나는 산', sourceUrl: 'https://mediahub.seoul.go.kr/archives/1501956', x: -375, z: -375, radius: 75 },
  { id: 'stream', name: '청계천', short: '청계천', description: '도로 아래 덮여 있다가 2005년에 되살아난 도심 물길', sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0068490', x: 45, z: -185, radius: 45 },
  { id: 'sungnyemun', name: '숭례문', short: '숭례문', description: '1398년에 완성된 한양도성의 남대문', sourceUrl: 'https://royal.khs.go.kr/ROYAL/contents/R108010000.do', x: -174, z: -90, radius: 30 },
  { id: 'ddp', name: '동대문디자인플라자', short: '동대문', description: '옛 동대문운동장 자리에 2014년 문을 연 곡면 건축물', sourceUrl: 'https://mediahub.seoul.go.kr/archives/2011571', x: 268, z: -187, radius: 38 },
  { id: 'namsan', name: '남산서울타워', short: '남산', description: '1980년부터 누구나 오를 수 있게 된 남산 꼭대기의 탑', sourceUrl: 'https://www.segye.com/newsView/20261127509082', x: 30, z: -55, radius: 42 },
  { id: 'forest', name: '서울숲', short: '서울숲', description: '경마장이 있던 자리에 2005년 문을 연 도심 속 숲', sourceUrl: 'https://mediahub.seoul.go.kr/archives/2016122', x: 285, z: 55, radius: 55 },
  { id: 'banpo', name: '반포대교 달빛무지개분수', short: '반포대교', description: '다리 양옆에서 한강으로 물줄기를 쏟아내는 분수', sourceUrl: 'https://hangang.seoul.go.kr/www/contents/856.do?mid=508', x: 60, z: 212, radius: 45 },
  { id: 'yeouido', name: '여의도', short: '여의도', description: '1975년에 지은 국회의사당과 높은 건물이 모인 한강의 섬', sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0006572', x: -380, z: 212, radius: 62 },
  { id: 'bongeunsa', name: '봉은사', short: '봉은사', description: '1498년 왕릉을 지키는 절이 되면서 지금의 이름을 얻은 사찰', sourceUrl: 'https://mediahub.seoul.go.kr/archives/2001774', x: 250, z: 325, radius: 42 },
  { id: 'jamsil', name: '잠실 석촌호수', short: '석촌호수', description: '봄이면 물가를 따라 벚꽃이 피는 호수', sourceUrl: 'https://mediahub.seoul.go.kr/archives/2010843', x: 460, z: 305, radius: 58 },
];

/** 박물관 전시실 안. */
export const START = { x: -62, z: 95, yaw: Math.PI } as const;
