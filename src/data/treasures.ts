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
      '오른발을 왼쪽 무릎에 얹고 손가락으로 턱을 살며시 괸 보살상입니다. 국립중앙박물관에 있는 또 다른 국보 반가사유상과 함께 국내에서 가장 큰 금동 반가사유상입니다.',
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
      '경주 황남대총에서 발견된 신라 금관입니다. 푸른 굽은옥을 많이 달아 화려하고, 길게 늘어뜨린 드리개가 좌우에 세 개씩 있습니다.',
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
      '부여 능산리 무덤들 근처의 절터에서 450여 점의 유물과 함께 발견된 높이 64cm의 큰 향로입니다. 용이 몸체를 받치고, 꼭대기에는 봉황이 날개를 펴고 서 있습니다.',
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
      '향이 피어오르도록 뚜껑을 뚫어 장식한 고려청자 향로입니다. 높이는 15.3cm이고, 토끼 세 마리가 등으로 향로를 떠받치고 있습니다.',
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
      '1924년 경주 금령총에서 나온, 말을 탄 주인과 하인 모양의 토기 한 쌍입니다. 비어 있는 말의 배 속을 통해 물을 따를 수 있습니다.',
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
      '구름과 학을 상감으로 새긴 고려청자입니다. 원 안의 학은 하늘로 날아오르고, 원 밖의 학은 아래로 내려옵니다.',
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
      '1446년 세종의 명으로 정인지 등 집현전 학사들이 만든 한문 해설서입니다. 이 책 덕분에 한글을 만든 원리가 뚜렷이 밝혀졌습니다.',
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
      '둥근 달을 떠올리게 하는 높이 43.8cm의 조선 백자입니다. 크기가 커서 위와 아래를 따로 만든 뒤 붙여 완성했습니다.',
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
      '청동 바탕을 파내고 은을 박아 무늬를 넣은 병입니다. 갈대와 수양버들이 있는 물가에 물새가 노닐고, 사공이 조각배를 젓습니다.',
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
      '용의 머리와 물고기의 몸을 가진 상상의 동물 모양 청자 주전자입니다. 손잡이는 연꽃 줄기 모양이고, 뚜껑은 물고기 꼬리를 본떴습니다.',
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
      '추사 김정희가 1844년 제주도에서 귀양살이할 때 그린 그림입니다. 북경에서 귀한 책을 구해다 준 제자 이상적에게 답례로 그려 주었습니다.',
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
      '겸재 정선이 1751년에 비 온 뒤 안개가 피어오르는 인왕산을 직접 보고 그린 그림입니다. 비에 젖은 바위는 큰 붓을 거듭 내리그어 표현했습니다.',
    sourceUrl: 'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111102160000&pageNo=1_1_1_1',
    spots: [
      { x: -368, z: -360 },
      { x: 202, z: -291 },
      { x: -64, z: 331 },
    ],
  },
];
