import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {shootingGuideVersion,shootingRuleCards} from './shootingGuideRules';
import type {Roster,Team} from './types';
import {ShootingFlow} from './ShootingFlow';
import './shootingGuide.css';

const future=['이동 및 지형','근접전','경계 및 카운터액트','무기 특수 규칙'];
function GuideImage(){
 const [open,setOpen]=useState(false),[scale,setScale]=useState(1),[pan,setPan]=useState({x:0,y:0});
 const pointers=useRef(new Map<number,{x:number,y:number}>());
 const last=useRef<{x:number,y:number,distance?:number}|null>(null);
 useEffect(()=>{if(!open)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[open]);
 const path=`${import.meta.env.BASE_URL}images/guides/shooting-user-infographic.png`;
 const reset=()=>{setScale(1);setPan({x:0,y:0});pointers.current.clear();last.current=null};
 const down=(e:PointerEvent)=>{e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});last.current=null};
 const move=(e:PointerEvent)=>{if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=[...pointers.current.values()];if(p.length===2){const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),previous=last.current?.distance;if(previous)setScale(s=>Math.min(5,Math.max(1,s*d/previous)));last.current={x:0,y:0,distance:d}}else if(p.length===1){const previous=last.current;if(previous&&!previous.distance){const dx=p[0].x-previous.x,dy=p[0].y-previous.y;setPan(v=>({x:v.x+dx,y:v.y+dy}))}last.current={...p[0]}}};
 const up=(e:PointerEvent)=>{pointers.current.delete(e.pointerId);last.current=null};
 return <section className="guide-graphic"><div className="heading"><h2>제공하신 규칙 인포그래픽</h2><small>원본 이미지 · 터치해서 확대</small></div><p className="guide-note">이 이미지는 참고용입니다. 판정이 다르면 위 예/아니오 도우미와 공식 규칙을 우선하세요.</p><button className="guide-image-preview" onClick={()=>{reset();setOpen(true)}} aria-label="사격 판정 요약 확대"><img src={path} alt="제공된 킬팀 사격·시야 판정 인포그래픽"/><span>⤢ 전체 화면에서 확대</span></button>{open&&<div className="guide-lightbox" role="dialog" aria-modal="true" aria-label="사격 판정 인포그래픽"><div className="guide-lightbox-tools"><button onClick={()=>setScale(s=>Math.max(1,s/1.35))} aria-label="축소">−</button><strong>{Math.round(scale*100)}%</strong><button onClick={()=>setScale(s=>Math.min(5,s*1.35))} aria-label="확대">＋</button><button onClick={reset}>원래 크기</button><button onClick={()=>setOpen(false)}>닫기 ✕</button></div><div className="guide-lightbox-canvas" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={e=>{e.preventDefault();setScale(s=>Math.max(1,Math.min(5,s*(e.deltaY<0?1.1:0.9))))}}><img draggable={false} src={path} alt="사격 판정 요약" style={{transform:`translate(${pan.x}px,${pan.y}px) scale(${scale})`}}/></div></div>}</section>;
}
export function ShootingGuide({team,roster}:{team?:Team;roster?:Roster}){
 return <div className="shooting-guide"><div className="heading"><div><p className="eyebrow">QUICK RULE GUIDE</p><h1>초보자 가이드</h1></div></div><p className="hint">위에서 아래로 예/아니오를 선택해 사격 가능 여부를 확인하세요. 시야와 지형의 실제 위치는 말판에서 판단합니다.</p><div className="guide-menu"><div className="guide-menu-active">◎ 사격·시야 판정 <small>지금 사용 가능</small></div>{future.map(title=><div className="guide-menu-future" key={title}>{title}<small>추후 추가</small></div>)}</div><ShootingFlow team={team} roster={roster}/><details className="guide-graphic"><summary>규칙 인포그래픽 펼쳐보기</summary><GuideImage/></details><section className="guide-references"><h2>규칙 빠른 참조</h2><div className="guide-rule-grid">{shootingRuleCards.map(c=><details className="panel guide-rule" key={c.id}><summary><strong>{c.ko}</strong><small>{c.en}</small></summary><p>{c.rule}</p><p><b>거리</b> {c.distance}</p><p><b>예외</b> {c.exception}</p><figure className="guide-mini" data-rule={c.id}><div aria-hidden="true"><span>◎</span><span>┄┄ ▥ ┄┄</span><span>◉</span></div><figcaption>{c.example}</figcaption></figure><a href={shootingGuideVersion[c.source]} target="_blank" rel="noreferrer">규칙 출처 ↗</a></details>)}</div><p className="hint">기준: {shootingGuideVersion.edition} · 최종 검증 {shootingGuideVersion.verified} · <a href={shootingGuideVersion.official} target="_blank" rel="noreferrer">GW 공식 다운로드 ↗</a> · <a href={shootingGuideVersion.faq} target="_blank" rel="noreferrer">최신 공식 FAQ ↗</a></p></section></div>;
}

