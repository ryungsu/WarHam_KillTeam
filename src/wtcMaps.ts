export const wtcMapSource =
  'https://wtc-belgium.com/wp-content/uploads/2026/07/WTC-ITD-2026-LAYOUT.pdf';

export const wtcIndoorMaps = Array.from({ length: 6 }, (_, index) => ({
  value: `WTC 2026 Gallowdark · 맵 ${index + 1}`,
  name: `WTC 2026 갈로우다크 · 맵 ${index + 1}`,
  image: `wtc-2026-${index + 1}.jpg`,
  boardImage: `wtc-2026-board-${index + 1}.jpg`,
  source: `${wtcMapSource}#page=${index + 5}`,
  page: index + 5,
  credit: 'WTC Kill Team · Killzone Mechelen',
  packLabel: 'WTC 2026 · v1.4 · 2026-07-26',
  localPdf: 'wtc-2026-v1.4.pdf',
  note: '2026 맵팩 v1.4 · 갈로우다크 + Into the Dark 내러티브 지형 필요. C1~C5는 오르기 2인치·내려가기 0인치, 사다리 설치 불가.',
}));

export const wtcOutdoorMapSource =
  'https://wtc-belgium.com/wp-content/uploads/2025/08/WTC25-KT3-MapPack.1.6-1.pdf';

export const wtcOutdoorMaps = ['1.1', '1.2', '2.1', '5.1', '6.1', '6.2'].map(
  (id, index) => ({
    value: `WTC 2025 Open · 맵 ${id}`,
    name: `WTC 야외 · Bandua ${id}`,
    image: `wtc-open-2025-${id}.jpg`,
    boardImage: `wtc-open-2025-board-${id}.jpg`,
    source: `${wtcOutdoorMapSource}#page=${index + 12}`,
    page: index + 12,
    credit: 'WTC Kill Team · Killzone Mechelen · Bandua',
    packLabel: 'WTC 야외 맵팩 · 2025 v1.6 · 2025-08',
    localPdf: 'wtc-open-2025-v1.6.pdf',
    note: 'Bandua WTC 야외 지형 사용 · 2025 맵팩 v1.6의 Non-Specific Killzone 배치도입니다. 원본 번호를 유지했습니다. 2026 실내 맵팩과 판본이 다르며, 지형 특성과 거점 치수는 원본 PDF를 확인하세요.',
  }),
);

export const wtcMaps = [...wtcOutdoorMaps, ...wtcIndoorMaps];
