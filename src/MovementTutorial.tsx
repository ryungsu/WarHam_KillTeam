import {useState} from 'react';

const actions=[
 {name:'Reposition',ko:'재배치',cost:'1AP',distance:'Move 능력치',rule:'적의 Control Range 안에서는 시작할 수 없습니다. Charge 또는 Fall Back을 한 활성화에는 사용할 수 없습니다.'},
 {name:'Dash',ko:'짧은 이동',cost:'1AP',distance:'최대 3″',rule:'등반할 수 없습니다. 낙하와 점프는 가능합니다. 적의 Control Range 안이나 Charge를 한 활성화에는 사용할 수 없습니다.'},
 {name:'Charge',ko:'돌격',cost:'1AP',distance:'Move + 2″',rule:'Engage 명령이 필요하고 적의 Control Range 안에서 끝나야 합니다. Reposition·Dash·Fall Back을 한 활성화에는 사용할 수 없습니다.'},
 {name:'Fall Back',ko:'후퇴',cost:'2AP',distance:'Move 능력치',rule:'적의 Control Range 안에서 시작해 그 밖에서 끝납니다. Reposition 또는 Charge를 한 활성화에는 사용할 수 없습니다.'},
] as const;

const steps=[
 {title:'행동과 AP 선택',body:'행동에 고정된 순서는 없습니다. 하나를 수행한 뒤 결과를 보고 다음 행동을 정할 수 있습니다. 단, AP와 행동별 금지 조합을 지켜야 합니다.',tip:'Reposition+Dash는 어느 순서든 가능할 수 있습니다. Fall Back+Dash는 적에게 붙어 시작했다면 Fall Back을 먼저 해야 합니다.'},
 {title:'이동 경로 재기',body:'Reposition은 Move 능력치만큼, Dash는 최대 3″, Charge는 Move + 2″ 이동합니다. 경로는 직선 구간으로 나누고 각 구간을 인치 단위로 올림합니다.',tip:'예: 0.5″ + 2.75″는 각각 1″ + 3″로 계산해 총 4″입니다.'},
 {title:'적 요원의 Control Range 확인',body:'Control Range는 보이는 대상과 1″ 이내일 때 성립합니다. Reposition은 원칙적으로 적의 범위에 들어갈 수 없고, Charge는 적의 범위 안에서 끝나야 합니다.',tip:'아군이 이미 해당 적의 Control Range 안에 있으면 Reposition 중 그 범위를 지나갈 수 있으나, 그 안에서 끝날 수는 없습니다.'},
 {title:'지형을 만났다면',body:'지형을 그대로 통과하지 말고 돌아가거나 등반·낙하·점프 비용을 이동 거리에서 계산합니다. Accessible 지형은 통과할 수 있지만 1″가 추가됩니다.',tip:'Dash는 등반할 수 없습니다. Insignificant 지형은 등반·낙하 계산에서 무시합니다.'},
 {title:'등반 · Climb',body:'보이는 지형의 수평 1″, 수직 3″ 이내에서 등반을 시작합니다. 수직 이동 거리는 최소 2″로 계산합니다.',tip:'여러 구간을 이어 등반하면 수직 거리를 합친 뒤 올림합니다. 해당 킬존의 지형 예외도 확인하세요.'},
 {title:'낙하·점프 · Drop/Jump',body:'한 이동 행동에서 내려간 총 수직 거리 중 2″를 무시합니다. 바닥보다 2″ 넘게 높은 Vantage에서 점프하면 가장자리에서 수평 최대 4″를 한 직선 구간으로 이동한 뒤 낙하하거나 등반합니다.',tip:'여러 번 낙하해도 무시하는 수직 거리는 행동 전체에 2″뿐입니다. 점프 거리도 이동 허용량을 사용합니다.'},
 {title:'끝 위치 확인',body:'요원 베이스를 실제로 놓을 수 있는 위치에서 이동을 끝냅니다. 등반·낙하·점프 중간에서 멈출 수 없다면 그 이동을 시작할 수 없습니다.',tip:'킬존별 문·벽·난간 규칙과 팀 고유 이동 규칙은 해당 데이터시트를 확인하세요.'},
] as const;

export function MovementTutorial(){
 const [index,setIndex]=useState(0);
 const [all,setAll]=useState(false);
 return <section className="quick-tutorial panel movement-tutorial"><div className="heading"><div><p className="eyebrow">QUICK TUTORIAL</p><h2>이동 및 지형</h2></div><button type="button" onClick={()=>setAll(v=>!v)}>{all?'한 단계씩':'전체 순서 보기'}</button></div>
 <p className="guide-note">행동 선택 → 경로·거리 → 지형 비용 → 끝 위치</p>
 <div className="movement-order"><strong>행동 순서는 자유 · 조합 제한은 유지</strong><p>AP가 충분하면 행동을 하나씩 수행하며 다음 행동을 결정합니다. 같은 활성화에서 <b>Reposition ↔ Charge</b>, <b>Dash ↔ Charge</b>, <b>Fall Back ↔ Reposition/Charge</b>는 순서와 관계없이 함께 사용할 수 없습니다.</p><p><b>가능한 예:</b> Reposition → Dash 또는 Dash → Reposition. 적의 Control Range 안에서 시작하면 Fall Back → Dash는 APL 3 이상일 때 가능합니다.</p></div>
 <div className="movement-actions" aria-label="이동 행동 비교">{actions.map(a=><details key={a.name}><summary><span><strong>{a.ko}</strong><small>{a.name}</small></span><b>{a.cost} · {a.distance}</b></summary><p>{a.rule}</p></details>)}</div>
 {all?<ol className="tutorial-list">{steps.map((step,i)=><li key={step.title}><b>{i+1}. {step.title}</b><p>{step.body}</p><small>{step.tip}</small></li>)}</ol>:<><div className="tutorial-progress" aria-label="이동 튜토리얼 단계">{steps.map((_,i)=><button type="button" key={i} className={index===i?'active':''} onClick={()=>setIndex(i)} aria-label={`${i+1}단계`}>{i+1}</button>)}</div><article className="tutorial-card"><span>{index+1} / {steps.length}</span><h3>{steps[index].title}</h3><p>{steps[index].body}</p><aside>{steps[index].tip}</aside></article><div className="tutorial-actions"><button type="button" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>이전</button><button type="button" disabled={index===steps.length-1} onClick={()=>setIndex(i=>i+1)}>다음</button></div></>}
 <div className="movement-sources"><a href="https://wahapedia.ru/kill-team3/the-rules/core-rules/" target="_blank" rel="noreferrer">코어 이동 행동 ↗</a><a href="https://wahapedia.ru/kill-team3/the-rules/killzones/" target="_blank" rel="noreferrer">지형·이동 원문 ↗</a><a href="https://www.warhammer-community.com/en-gb/downloads/kill-team/" target="_blank" rel="noreferrer">GW 공식 규칙 ↗</a></div>
 </section>;
}
