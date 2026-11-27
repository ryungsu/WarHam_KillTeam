export const wtcMapSource =
  'https://wtc-belgium.com/wp-content/uploads/2026/07/WTC-ITD-2026-LAYOUT.pdf';

export const wtcMaps = Array.from({ length: 6 }, (_, index) => ({
  value: `WTC 2026 Gallowdark · 맵 ${index + 1}`,
  name: `WTC 2026 갈로우다크 · 맵 ${index + 1}`,
  image: `wtc-2026-${index + 1}.jpg`,
  boardImage: `wtc-2026-board-${index + 1}.jpg`,
  source: `${wtcMapSource}#page=${index + 5}`,
  page: index + 5,
  credit: 'WTC Kill Team · Killzone Mechelen',
  note: '2026 맵팩 v1.4 · 갈로우다크 + Into the Dark 내러티브 지형 필요. C1~C5는 오르기 2인치·내려가기 0인치, 사다리 설치 불가.',
}));
