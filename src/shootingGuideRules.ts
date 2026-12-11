export const shootingGuideVersion = {
  edition: 'Kill Team 2024 · 3판', verified: '2026-12-12',
  core: 'https://wahapedia.ru/kill-team3/the-rules/core-rules/',
  terrain: 'https://wahapedia.ru/kill-team3/the-rules/killzones/',
  official: 'https://www.warhammer-community.com/en-gb/downloads/kill-team/',
  faq: 'https://assets.warhammer-community.com/eng_02-12_kt_key_downloads_core_rules_update_log-jkflhrcqzs-zcnt2bj4j3.pdf',
} as const;

export const shootingRuleCards = [
  {id:'visible',en:'Visible',ko:'가시성',rule:'사격자 머리에서 표적 모델의 일부(베이스 제외)까지 막히지 않은 직선을 그을 수 있어야 합니다.',distance:'거리 제한 없음',exception:'Blocking 지형·킬존의 별도 시야 규칙을 확인하세요.',example:'벽이 모델 전부를 가리면 보이지 않습니다.',source:'core'},
  {id:'engage',en:'Engage',ko:'교전 명령',rule:'보이는 적은 원칙적으로 유효한 표적입니다.',distance:'거리 제한 없음',exception:'무기 사거리와 사격 행동 제한은 별도로 적용됩니다.',example:'Engage + Visible이면 일반적으로 사격할 수 있습니다.',source:'core'},
  {id:'conceal',en:'Conceal',ko:'은폐 명령',rule:'보이더라도 Cover에 있는 요원은 원칙적으로 유효한 표적이 아닙니다.',distance:'Cover 조건은 표적 1″ 이내 지형, 사격자 2″ 초과',exception:'Vantage·Seek 등은 표적 선택 제한을 바꿀 수 있습니다.',example:'엄폐 지형이 끼어 있지 않으면 Conceal도 표적이 됩니다.',source:'core'},
  {id:'cover',en:'Cover',ko:'엄폐',rule:'Targeting Line에 지형이 개입하고, 해당 지형이 표적의 Control Range 안에 있어야 합니다.',distance:'표적 Control Range 1″ · 사격자와 표적 2″ 이내면 Cover 없음',exception:'표적 선택에 쓰는 Cover와 방어 단계의 Cover Save를 구분합니다.',example:'사격자와 표적이 2″ 이내라면 지형 뒤여도 Cover가 아닙니다.',source:'core'},
  {id:'cover-save',en:'Cover Save',ko:'엄폐 방어',rule:'방어 주사위 3개 중 하나를 굴리지 않고 일반 성공으로 확보할 수 있습니다.',distance:'Cover인 경우',exception:'Saturate는 Cover Save를 막습니다. Vantage로 Light Cover 표적을 선택했다면 치명 성공 1개 또는 일반 성공 2개를 확보할 수 있습니다.',example:'방어 주사위 총수는 3개 그대로입니다.',source:'core'},
  {id:'obscured',en:'Obscured',ko:'시야 방해',rule:'Heavy 지형의 개입 부분이 양쪽 요원 모두에게서 1″ 초과 떨어져 있으면 Obscured입니다. 공격자는 성공 1개를 버리고 모든 치명 성공을 일반 성공으로 처리합니다.',distance:'개입한 Heavy 부분이 양쪽에서 각각 1″ 초과',exception:'유효 표적을 고른 뒤, 같은 지형으로 Cover도 얻는다면 방어자가 둘 중 하나를 선택합니다. 이 선택으로 Conceal 표적이 새로 유효해지지는 않습니다. 연결된 Vantage Heavy 부분은 해당 판정에서 무시합니다.',example:'멀리 있는 Heavy 창문을 통해 사격하면 표적은 보이더라도 Obscured일 수 있습니다.',source:'core'},
  {id:'vantage',en:'Vantage',ko:'고지대',rule:'사격자가 Vantage에 있고 Engage 표적보다 2″/4″ 이상 높으면 Accurate 1/2를 얻습니다. 2″ 이상 낮은 Conceal 표적은 Light Cover로 표적 선택을 피할 수 없습니다.',distance:'높이 차 2″ / 4″',exception:'Light Cover의 방어 효과는 개선되어 유지됩니다. Heavy Cover는 무시하지 않습니다. 아래에서 위로는 Accurate가 없습니다.',example:'위에서 2″ 낮은 Conceal + Light Cover 표적은 사격 가능하며 개선된 Cover Save를 얻습니다.',source:'terrain'},
  {id:'accurate',en:'Accurate X',ko:'정확 사격',rule:'공격 주사위 X개 이하를 굴리지 않고 일반 성공으로 확보합니다.',distance:'무기 또는 Vantage 조건',exception:'공격 주사위 총수는 늘지 않습니다. 여러 Accurate X가 있으면 Accurate 2 한 개로 취급합니다.',example:'Atk 4, Accurate 1이면 최대 1개 자동 일반 성공 + 나머지 3개 굴림.',source:'core'},
  {id:'seek',en:'Seek / Seek Light',ko:'엄폐 표적 탐색',rule:'Conceal 표적 선택 시 Seek는 모든 지형, Seek Light는 Light 지형의 Cover를 무시합니다.',distance:'무기 사거리 안',exception:'가시성은 필요하고 Cover Save는 유지됩니다. Vantage + Seek Light라면 Seek를 선택해 개선된 Cover Save를 막을 수 있습니다.',example:'Seek Light로 Heavy Cover는 무시할 수 없습니다.',source:'core'},
  {id:'saturate',en:'Saturate',ko:'제압',rule:'방어자는 Cover Save를 확보할 수 없습니다.',distance:'무기 사거리 안',exception:'Conceal + Cover의 표적 선택 제한은 그대로입니다.',example:'Engage + Cover 표적은 사격 가능하지만 자동 엄폐 성공은 없습니다.',source:'core'},
  {id:'piercing',en:'Piercing X',ko:'관통',rule:'방어자가 수집하는 방어 주사위를 X개 줄입니다.',distance:'무기 사거리 안',exception:'Piercing Crits는 치명 성공을 유지했을 때만 적용됩니다.',example:'Piercing 1이면 기본 방어 주사위 3개에서 2개 수집.',source:'core'},
  {id:'silent',en:'Silent',ko:'무음',rule:'Conceal 명령인 사격자도 이 무기로 Shoot 행동을 수행할 수 있습니다.',distance:'무기 사거리 안',exception:'적의 Control Range에 있는 등 다른 Shoot 제한은 남습니다.',example:'Silent 무기 사용 시 Conceal을 유지하고 사격할 수 있습니다.',source:'core'},
] as const;
