import {useState} from 'react';

const steps=[
 {title:'공격 성공부터 확인',text:'공격자가 Atk만큼 굴린 뒤 Hit 이상을 성공으로 남깁니다. 6은 치명 성공, 1은 실패입니다. Obscured 등 공격 효과를 먼저 적용합니다.'},
 {title:'방어 주사위 수집',text:'방어자는 기본 3개를 수집합니다. Piercing X가 있으면 수집할 주사위가 X개 줄어듭니다. Cover Save는 주사위를 추가하지 않습니다.'},
 {title:'Cover Save 선택',text:'표적이 Cover에 있다면 수집한 방어 주사위 중 1개를 굴리지 않고 일반 성공으로 확보할 수 있습니다. 남은 주사위만 굴립니다.',tip:'Saturate는 Cover Save를 막습니다. Seek는 표적 선택에 영향을 주지만 Cover Save는 없애지 않습니다.'},
 {title:'방어 주사위 굴리기',text:'주사위 결과가 요원의 Save 이상이면 성공입니다. 6은 치명 성공, 1은 실패입니다. 자동 확보한 Cover Save에는 주사위 눈이 없고 재굴림할 수 없습니다.'},
 {title:'공격 성공 차단',text:'방어자가 성공을 배분합니다. 일반 방어 성공 1개는 일반 공격 성공 1개를, 일반 방어 성공 2개는 치명 공격 성공 1개를 막습니다. 치명 방어 성공 1개는 어느 쪽이든 1개를 막습니다.',tip:'사격 방어는 근접전처럼 번갈아 Strike/Block하지 않습니다.'},
 {title:'남은 피해 적용',text:'막히지 않은 일반 공격 성공은 무기의 첫 번째 Dmg, 치명 공격 성공은 두 번째 Dmg만큼 운드를 줄입니다.',tip:'Vantage로 개선된 Cover Save와 팀 고유 방어 능력은 해당 규칙을 확인하세요.'},
] as const;

export function ShootingSaveTutorial(){
 const [index,setIndex]=useState(0);
 const [all,setAll]=useState(false);
 return <section className="quick-tutorial panel"><div className="heading"><div><p className="eyebrow">QUICK TUTORIAL</p><h2>사격 방어·세이브</h2></div><button type="button" onClick={()=>setAll(v=>!v)}>{all?'한 단계씩':'전체 순서 보기'}</button></div><p className="guide-note">방어 주사위 → Cover Save → 성공 차단 → 피해 적용</p>{all?<ol className="tutorial-list">{steps.map((step,i)=><li key={step.title}><b>{i+1}. {step.title}</b><p>{step.text}</p>{'tip' in step&&<small>{step.tip}</small>}</li>)}</ol>:<><div className="tutorial-progress" aria-label="사격 방어 단계">{steps.map((_,i)=><button type="button" key={i} className={index===i?'active':''} onClick={()=>setIndex(i)} aria-label={`${i+1}단계`}>{i+1}</button>)}</div><article className="tutorial-card"><span>{index+1} / {steps.length}</span><h3>{steps[index].title}</h3><p>{steps[index].text}</p>{'tip' in steps[index]&&<aside>{steps[index].tip}</aside>}</article><div className="tutorial-actions"><button type="button" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>이전</button><button type="button" disabled={index===steps.length-1} onClick={()=>setIndex(i=>i+1)}>다음</button></div></>}<div className="save-example"><b>한눈에 보는 차단</b><span>일반 방어 1개 → 일반 공격 1개</span><span>일반 방어 2개 → 치명 공격 1개</span><span>치명 방어 1개 → 일반 또는 치명 공격 1개</span></div><a className="tutorial-source" href="https://wahapedia.ru/kill-team3/the-rules/core-rules/" target="_blank" rel="noreferrer">코어 룰 원문 ↗</a></section>;
}
