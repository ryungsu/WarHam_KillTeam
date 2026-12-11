import {useState} from 'react';

type Lesson={title:string;body:string;tip?:string};
const source='https://wahapedia.ru/kill-team3/the-rules/core-rules/';
const lessons:{game:Lesson[];fight:Lesson[]}={
 game:[
  {title:'임무와 팀 준비',body:'사용할 미션팩의 순서에 따라 킬존·미션·팀·장비를 준비하고 요원을 배치합니다.',tip:'배치와 선행 정찰 등 준비 순서는 미션팩마다 다를 수 있습니다.'},
  {title:'TP 시작 · 주도권',body:'첫 TP의 주도권은 미션팩 절차를 따릅니다. 이후 TP는 주사위 대결로 정하고, 동률이면 이전 TP에 주도권이 없던 플레이어가 결정합니다.'},
  {title:'전략 단계 · 준비',body:'각자 CP 1점을 받고 모든 아군 요원을 준비 상태로 돌립니다. 첫 TP 이후 주도권이 없는 플레이어는 CP 2점을 받습니다.'},
  {title:'전략 단계 · 갬빗',body:'주도권 플레이어부터 전략 플로이 등 Strategic Gambit을 쓰거나 패스합니다. 양쪽이 연속 패스하면 다음 단계로 갑니다.',tip:'같은 Strategic Gambit은 해당 TP에 한 번만 사용합니다.'},
  {title:'교전 단계 · 번갈아 활성화',body:'주도권 플레이어부터 준비된 요원 하나를 활성화합니다. Engage/Conceal 명령을 정하고 APL 안에서 행동한 다음 소진 상태로 표시합니다.',tip:'원칙적으로 같은 행동은 한 활성화에 한 번입니다. 팀 고유 예외는 데이터시트를 확인하세요.'},
  {title:'카운터액트와 TP 종료',body:'한쪽 요원이 모두 소진되면 그 플레이어는 상대의 남은 활성화 사이에 Counteract할 수 있습니다. 모두 소진되면 TP가 끝납니다.',tip:'득점 시점과 전투 종료 TP는 사용 중인 미션팩을 확인하세요.'},
 ],
 fight:[
  {title:'Fight 행동 선언 · 1AP',body:'활성 요원의 Control Range 안에 있는 적 하나를 선택합니다. 선택된 적은 이 전투에서 반격합니다.',tip:'Charge는 이동 행동이고, Fight는 별도의 행동입니다.'},
  {title:'양쪽 근접 무기 선택',body:'공격자와 방어자가 각각 근접 무기 하나를 고르고, 무기의 Atk 수만큼 공격 주사위를 준비합니다.'},
  {title:'양쪽 공격 주사위 굴리기',body:'양쪽이 주사위를 굴립니다. Hit 이상은 성공, 6은 치명 성공, 1은 실패입니다. 실패는 버리고 성공을 유지합니다.',tip:'부상·지원·무기 특수 규칙이 Hit 또는 결과에 영향을 줄 수 있습니다.'},
  {title:'공격자부터 번갈아 해결',body:'공격자가 먼저 성공 주사위 하나를 Strike(피해) 또는 Block(상대의 미해결 성공 제거)으로 사용합니다. 이후 서로 번갈아 하나씩 해결합니다.'},
  {title:'Strike / Block 선택',body:'Strike는 즉시 무기의 일반·치명 Dmg를 줍니다. 일반 성공은 일반 성공을 막고, 치명 성공은 일반 또는 치명 성공을 막습니다.',tip:'Block은 이미 들어온 피해를 취소하지 않고, 아직 해결하지 않은 상대 주사위를 막습니다.'},
  {title:'종료와 제거',body:'한쪽 성공이 모두 해결되면 다른 쪽이 남은 성공을 해결합니다. 요원이 사망하면 전투가 끝나고 해당 요원을 제거합니다.',tip:'전투 중 사망 시 발동하는 팀 능력이 있으면 제거 전에 확인하세요.'},
 ]
};

export function QuickTutorial({kind}:{kind:'game'|'fight'}){
 const [index,setIndex]=useState(0);
 const [showAll,setShowAll]=useState(false);
 const items=lessons[kind];
 const title=kind==='game'?'게임 흐름':'근접전 순서';
 return <section className="quick-tutorial panel"><div className="heading"><div><p className="eyebrow">QUICK TUTORIAL</p><h2>{title}</h2></div><button type="button" onClick={()=>setShowAll(v=>!v)}>{showAll?'한 단계씩':'전체 순서 보기'}</button></div><p className="guide-note">{kind==='game'?'준비 → 전략 단계 → 교전 단계 → TP 종료':'Fight 1AP → 무기 선택 → 주사위 → 번갈아 해결'}</p>{showAll?<ol className="tutorial-list">{items.map((item,i)=><li key={item.title}><b>{i+1}. {item.title}</b><p>{item.body}</p>{item.tip&&<small>{item.tip}</small>}</li>)}</ol>:<><div className="tutorial-progress" aria-label="튜토리얼 단계">{items.map((_,i)=><button type="button" key={i} className={index===i?'active':''} onClick={()=>setIndex(i)} aria-label={`${i+1}단계`}>{i+1}</button>)}</div><article className="tutorial-card"><span>{index+1} / {items.length}</span><h3>{items[index].title}</h3><p>{items[index].body}</p>{items[index].tip&&<aside>{items[index].tip}</aside>}</article><div className="tutorial-actions"><button type="button" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>이전</button><button type="button" disabled={index===items.length-1} onClick={()=>setIndex(i=>i+1)}>다음</button></div></>}<a className="tutorial-source" href={source} target="_blank" rel="noreferrer">코어 룰 원문 ↗</a></section>;
}
