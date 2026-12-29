export type Spot = { x: number; z: number; nearLandmark: string };

export type Treasure = {
  id: string;
  signal: number;
  name: string;
  era: string;
  holder: string;
  description: string;
  sourceUrl: string;
  spots: readonly [Spot, Spot, Spot];
};

/** 시험판(M2)에 나오는 국보 2점. 신호 번호는 PRD 6.2를 따른다. */
export const TREASURES: readonly Treasure[] = [
  {
    id: 'maebyeong',
    signal: 6,
    name: '청자 상감운학문 매병',
    era: '고려',
    holder: '간송미술관',
    description:
      '구름 사이로 학이 날아오르는 무늬를 상감 기법으로 새긴 고려청자입니다. 학을 위아래로 다르게 배치해 좁은 표면이 넓어 보입니다.',
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0056651',
    spots: [
      { x: 100, z: -176.5, nearLandmark: '청계천' },
      { x: 62, z: -193.8, nearLandmark: '청계천' },
      { x: 172, z: -176.5, nearLandmark: '청계천' },
    ],
  },
  {
    id: 'hunminjeongeum',
    signal: 7,
    name: '훈민정음',
    era: '조선',
    holder: '간송미술관',
    description:
      '1446년에 완성된 목판본 책입니다. 세종이 한글을 만든 까닭과, 글자의 원리와 쓰는 법을 풀이한 내용이 담겨 있습니다.',
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0065805',
    spots: [
      { x: -168, z: -292, nearLandmark: '경복궁' },
      { x: -82, z: -266, nearLandmark: '경복궁' },
      { x: -190, z: -206, nearLandmark: '경복궁' },
    ],
  },
];
