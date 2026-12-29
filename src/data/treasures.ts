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
 * 후보 위치는 광화문~청계천 구역용이다. 맵을 넓히는 M4에서 서울 전체로 다시 정한다.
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
    sourceUrl: 'https://weekly.khan.co.kr/article/202109241459051',
    spots: [
      { x: -207, z: -258 },
      { x: -49, z: -154 },
      { x: 88, z: -298 },
    ],
  },
  {
    id: 'crown',
    signal: 2,
    name: '황남대총 북분 금관',
    era: '신라',
    holder: '국립경주박물관',
    description:
      '경주 황남대총의 북쪽 무덤에서 나온 신라 금관입니다. 머리띠 양옆으로 드리개가 세 쌍이나 달려 있습니다.',
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0007600',
    spots: [
      { x: -203, z: -155 },
      { x: -31, z: -329 },
      { x: 203, z: -337 },
    ],
  },
  {
    id: 'burner',
    signal: 3,
    name: '백제 금동대향로',
    era: '백제',
    holder: '국립부여박물관',
    description:
      '1993년 부여 능산리 절터의 진흙 속에서 발견된 향로입니다. 높이가 61.8cm에 이르는 큰 향로로, 꼭대기에 봉황이 서 있습니다.',
    sourceUrl: 'https://m.seoul.co.kr/news/2023/12/12/20231212500190',
    spots: [
      { x: -197, z: -339 },
      { x: 12, z: -214 },
      { x: 163, z: -308 },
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
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0056695',
    spots: [
      { x: -151, z: -340 },
      { x: -69, z: -309 },
      { x: 114, z: -338 },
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
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0015845',
    spots: [
      { x: -145, z: -250 },
      { x: -32, z: -270 },
      { x: 51, z: -334 },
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
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0056651',
    spots: [
      { x: 100, z: -176.5 },
      { x: 62, z: -193.8 },
      { x: 172, z: -176.5 },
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
      { x: -168, z: -292 },
      { x: -82, z: -266 },
      { x: -190, z: -206 },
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
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111103100000',
    spots: [
      { x: -129, z: -159 },
      { x: 11, z: -310 },
      { x: 200, z: -244 },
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
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0056369',
    spots: [
      { x: -122, z: -291 },
      { x: 48, z: -284 },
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
    sourceUrl: 'https://encykorea.aks.ac.kr/Article/E0056624',
    spots: [
      { x: -111, z: -215 },
      { x: -38, z: -219 },
      { x: 75, z: -251 },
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
    sourceUrl: 'https://mediahub.seoul.go.kr/archives/2000286',
    spots: [
      { x: -104, z: -337 },
      { x: 9, z: -165 },
      { x: 202, z: -291 },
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
    sourceUrl: 'https://www.seoul.co.kr/news/life/exhibition/2021/04/28/20210428500142',
    spots: [
      { x: -89, z: -176 },
      { x: 13, z: -260 },
      { x: 134, z: -214 },
    ],
  },
];
