export type Spot = { x: number; z: number };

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

/**
 * 국보 12점. 신호 번호는 PRD 6.2를 따른다.
 * 후보 위치는 서로 45 m 이상 떨어져 있고, 한 국보의 세 후보는 서로 다른 동네에 있다.
 */
export const TREASURES: readonly Treasure[] = [
  {
    id: 'banga',
    signal: 1,
    name: '금동미륵보살반가사유상',
    era: '삼국',
    holder: '국립중앙박물관',
    description:
      '한쪽 다리를 다른 무릎에 얹고, 손가락을 뺨에 댄 채 생각에 잠긴 보살의 모습입니다. 국립중앙박물관에는 이런 모습의 국보 반가사유상이 두 점 있습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111100830000&pageNo=1_1_1_1',
    spots: [
      { x: 262, z: 343 },
      { x: -33, z: -304 },
      { x: -290, z: -300 },
    ],
  },
  {
    id: 'crown',
    signal: 2,
    name: '황남대총 북분 금관',
    era: '신라',
    holder: '국립중앙박물관',
    description:
      '경주 황남대총의 북쪽 무덤에서 나온 신라 금관입니다. 머리띠 양옆으로 드리개가 세 쌍이나 달려 있습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113701910000&pageNo=1_1_1_1',
    spots: [
      { x: -145, z: -250 },
      { x: 451, z: 353 },
      { x: -405, z: 227 },
    ],
  },
  {
    id: 'burner',
    signal: 3,
    name: '백제 금동대향로',
    era: '백제',
    holder: '국립부여박물관',
    description:
      '1993년 부여 능산리 절터의 진흙 속에서 발견된 향로입니다. 높이가 60cm를 넘는 큰 향로로, 꼭대기에 봉황이 서 있습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113402870000&pageNo=1_1_1_1',
    spots: [
      { x: -190, z: -112 },
      { x: 262, z: 84 },
      { x: -294, z: 330 },
    ],
  },
  {
    id: 'openwork',
    signal: 4,
    name: '청자 투각칠보문뚜껑 향로',
    era: '고려',
    holder: '국립중앙박물관',
    description:
      '뚜껑에 칠보 무늬를 뚫어 새긴 12세기 고려청자 향로입니다. 받침에서는 작은 토끼 세 마리가 향로를 떠받치고 있습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111100950000&pageNo=1_1_1_1',
    spots: [
      { x: -104, z: -337 },
      { x: 125, z: 330 },
      { x: 312, z: -240 },
    ],
  },
  {
    id: 'rider',
    signal: 5,
    name: '도기 기마인물형 명기',
    era: '신라',
    holder: '국립중앙박물관',
    description:
      '1924년 경주 금령총에서 나온, 말 탄 사람 모양의 토기 한 쌍입니다. CT로 살펴보니 물이나 술을 따르는 주전자였습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111100910000&pageNo=1_1_1_1',
    spots: [
      { x: 62, z: -194 },
      { x: -341, z: -396 },
      { x: 20, z: 366 },
    ],
  },
  {
    id: 'maebyeong',
    signal: 6,
    name: '청자 상감운학문 매병',
    era: '고려',
    holder: '간송미술관',
    description:
      '구름 사이로 학이 날아오르는 무늬를 상감 기법으로 새긴 고려청자입니다. 학을 위아래로 다르게 배치해 좁은 표면이 넓어 보입니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111100680000&pageNo=1_1_1_1',
    spots: [
      { x: 172, z: -176 },
      { x: -301, z: 16 },
      { x: 520, z: 285 },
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
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111100700000&pageNo=1_1_1_1',
    spots: [
      { x: -129, z: -170 },
      { x: -103, z: -29 },
      { x: 441, z: 32 },
    ],
  },
  {
    id: 'moonjar',
    signal: 8,
    name: '백자 달항아리',
    era: '조선',
    holder: '국립고궁박물관',
    description:
      '보름달처럼 둥글고 넉넉한 모양의 조선 백자입니다. 높이가 40cm를 넘으며, 2007년에 국보로 지정되었습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111103100000&pageNo=1_1_1_1',
    spots: [
      { x: 42, z: -40 },
      { x: 111, z: 91 },
      { x: -460, z: 290 },
    ],
  },
  {
    id: 'kundika',
    signal: 9,
    name: '청동 은입사 포류수금문 정병',
    era: '고려',
    holder: '국립중앙박물관',
    description:
      '깨끗한 물을 담는 병입니다. 청동에 은실을 박아 버드나무와 갈대, 물새가 있는 물가 풍경을 그려 넣었습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111100920000&pageNo=1_1_1_1',
    spots: [
      { x: -200, z: 145 },
      { x: 318, z: 30 },
      { x: 132, z: -268 },
    ],
  },
  {
    id: 'ewer',
    signal: 10,
    name: '청자 어룡형 주전자',
    era: '고려',
    holder: '국립중앙박물관',
    description:
      '용의 머리와 물고기의 몸을 가진 상상의 동물을 본뜬 고려청자 주전자입니다. 1962년에 국보로 지정되었습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111100610000&pageNo=1_1_1_1',
    spots: [
      { x: 105, z: 275 },
      { x: 500, z: 110 },
      { x: -84, z: -176 },
    ],
  },
  {
    id: 'sehando',
    signal: 11,
    name: '김정희 필 세한도',
    era: '조선',
    holder: '국립중앙박물관',
    description:
      '추사 김정희가 제주도에서 유배 생활을 하던 1844년에 그린 그림입니다. 2020년 손창근 님이 기증해 모두의 문화유산이 되었습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111101800000&pageNo=1_1_1_1',
    spots: [
      { x: 96, z: -100 },
      { x: -280, z: -190 },
      { x: 222, z: 292 },
    ],
  },
  {
    id: 'inwang',
    signal: 12,
    name: '정선 필 인왕제색도',
    era: '조선',
    holder: '국립중앙박물관',
    description:
      '겸재 정선이 75세이던 1751년에 그린, 비 온 뒤의 인왕산입니다. 2021년 국립중앙박물관에 기증되었습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111102160000&pageNo=1_1_1_1',
    spots: [
      { x: -368, z: -360 },
      { x: 202, z: -291 },
      { x: -64, z: 331 },
    ],
  },
];
