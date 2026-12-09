import {useEffect,useState} from 'react';
import './patchAudit.css';

type Change={id:string;teamId?:string;name:string;before:string;after:string;source:string;status:'updated'|'new'|'fixed';applied:boolean};
type TeamAudit={id:string;name:string;latestOfficialSourceDate:string;source:string;decemberArticleChange:string;fullRulesVerified:boolean};
type Audit={reviewedAt:string;officialUpdateDate:string;officialUpdateSource:string;officialDownloads:string;approvedOps2026:{status:string;note:string;documents:{label:string;observed:string}[];finding:string;officialReleaseSource:string};commonChanges:Change[];teams:TeamAudit[];teamChanges:Change[];dataCorrections?:Change[];auditLimit:string};

export function PatchBadge({status='updated'}:{status?:'updated'|'new'|'fixed'}){
 return <span className={`patch-badge patch-badge-${status}`} aria-label={status==='new'?'신규 규칙':status==='fixed'?'데이터 오류 수정':'업데이트 규칙'}>{status==='new'?'NEW':status==='fixed'?'FIXED':'UPDATED'}</span>;
}

export function PatchAuditPanel(){
 const [audit,setAudit]=useState<Audit|null>(null);
 useEffect(()=>{fetch(`${import.meta.env.BASE_URL}data/patch-audit-2026-12.json`).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setAudit).catch(()=>setAudit(null))},[]);
 if(!audit)return <section className="panel"><h2>패치 이력·규칙 검수</h2><p>검수 이력을 불러오지 못했습니다. 오프라인 상태면 다시 연결한 뒤 확인하세요.</p></section>;
 const changeCard=(change:Change)=><details className="patch-change" key={change.id}><summary><span><PatchBadge status={change.status}/><strong>{change.name}</strong></span><span>변경 내용 보기⌄</span></summary><dl><dt>변경 전</dt><dd>{change.before}</dd><dt>변경 후</dt><dd>{change.after}</dd></dl><p>{change.applied?'현재 앱 데이터에 반영됨':'앱 데이터에 미반영'}</p><a href={change.source} target="_blank" rel="noreferrer">공식 원문 ↗</a></details>;
 return <section className="panel patch-audit-panel">
  <div className="patch-audit-heading"><div><p className="eyebrow">RULES AUDIT · {audit.officialUpdateDate}</p><h2>패치 이력·규칙 검수</h2></div><a href={audit.officialDownloads} target="_blank" rel="noreferrer">GW 공식 자료 ↗</a></div>
  <p>검토일 {audit.reviewedAt} · 2026년 12월 2일 공식 업데이트를 반영했습니다. 팀 데이터 전체 정합성은 아래에 검수 상태를 따로 표시합니다.</p>
  <h3>공통 규칙</h3><div className="patch-change-list">{audit.commonChanges.map(changeCard)}</div>
  <h3>팀별 확인 현황 <small>{audit.teams.length}팀</small></h3>
  <div className="patch-team-list">{audit.teams.map(team=><details className="patch-team" key={team.id}><summary><span><strong>{team.name}</strong><small>{team.id} · 팀 문서 {team.latestOfficialSourceDate}</small></span><span className={team.fullRulesVerified?'patch-status-done':'patch-status-pending'}>{team.fullRulesVerified?'전체 대조 완료':'전체 규칙 대조 대기'}</span></summary><p>{team.decemberArticleChange==='updated-and-applied'?'12월 공식 변경을 앱에 반영했습니다.':'12월 2일 변경 요약에 팀 전용 변경 언급은 없습니다.'} 이 표시는 변경 요약 기준이며, 전체 데이터카드·무장·능력·플로이·장비·편성의 영문 원문 대조 완료를 뜻하지 않습니다.</p><a href={team.source} target="_blank" rel="noreferrer">해당 팀 공식 문서 ↗</a></details>)}</div>
  <h3>팀별 변경</h3><div className="patch-change-list">{audit.teamChanges.map(changeCard)}</div>
  {(audit.dataCorrections?.length??0)>0&&<><h3>기존 데이터 오류 수정</h3><div className="patch-change-list">{audit.dataCorrections?.map(changeCard)}</div></>}
  <details className="patch-unofficial"><summary>Approved Ops 2026 발매·검증 상태</summary><p>{audit.approvedOps2026.note}</p><ul>{audit.approvedOps2026.documents.map(doc=><li key={doc.label}><strong>{doc.label}:</strong> {doc.observed}</li>)}</ul><p>{audit.approvedOps2026.finding}</p><a href={audit.approvedOps2026.officialReleaseSource} target="_blank" rel="noreferrer">Approved Ops 2026 공식 안내 ↗</a><p>공식 앱 또는 카드의 영문 세부 규칙을 확인하기 전까지 번역 PDF 내용은 미션 목록에 추가하지 않습니다.</p></details>
  <p className="patch-audit-limit">{audit.auditLimit}</p><a href={audit.officialUpdateSource} target="_blank" rel="noreferrer">2026년 12월 GW 업데이트 원문 ↗</a>
 </section>;
}
