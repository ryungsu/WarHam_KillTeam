import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const raw=readFileSync('data-original/missions/italian-candidate.json','utf8');
const upstream=JSON.parse(raw);
const official=readFileSync('docs/mission-audit/approved-update-2026-08.txt','utf8').replace(/\r/g,'');
const url='https://assets.warhammer-community.com/eng_kt_approved_ops_update_log-c46bfdlsms-senqgrexsi.pdf';
const sweepOfficial=readFileSync('docs/mission-audit/approved-ops-2026-10-sweep-clear.txt','utf8').trim();
const sweepUrl='https://assets.warhammer-community.com/eng_28-10_kill_team_key_downloads_approved_ops_update_log-yezxhbjlbm-xg2epdenil.pdf#page=1';
const updateDates={'crit-05':'2026-08-26','crit-06':'2026-08-26','tac-recon-01':'2026-08-26','tac-recon-03':'2026-08-26','tac-sec-02':'2026-08-26','tac-sec-03':'2026-08-26','tac-seek-01':'2026-10-28','tac-seek-03':'2026-12-02'};
const mappings=[['crit-01','Secure','확보'],['crit-02','Loot','약탈'],['crit-03','Transmission','전송'],['crit-04','Orb','구체'],['crit-05','Stake Claim','권리 주장'],['crit-06','Energy Cells','에너지 셀'],['crit-07','Download','다운로드'],['crit-08','Data','데이터'],['crit-09','Reboot','재부팅'],['tac-recon-01','Flank','측면 확보'],['tac-recon-02','Scout Enemy Movement','적 이동 정찰'],['tac-recon-03','Retrieval','회수'],['tac-infil-01','Track Enemy','적 추적'],['tac-infil-02','Steal Intelligence','정보 탈취'],['tac-infil-03','Plant Devices','장치 설치'],['tac-sec-01','Plant Banner','깃발 설치'],['tac-sec-02','Martyrs','순교자'],['tac-sec-03','Envoy','특사'],['tac-seek-01','Sweep & Clear','소탕 및 확보'],['tac-seek-02','Rout','패주'],['tac-seek-03','Dominate','지배'],['kill-op-1','Kill Op','킬 옵']];
const sections={
 'crit-05':['5. STAKE CLAIM','6. ENERGY CELLS'],
 'crit-06':['6. ENERGY CELLS','\nC\nA\n'],
 'tac-recon-01':['\nFLANK\n','\nRETRIEVAL\n'],
 'tac-recon-03':['\nRETRIEVAL\n','SECURITY TAC OPS'],
 'tac-sec-02':['\nMARTYRS\n','\nENVOY\n'],
 'tac-sec-03':['\nENVOY\n','PREVIOUS RULES COMMENTARIES'],
 'tac-seek-03':['\nDOMINATE\n','\nSWEEP & CLEAR\n'],
};
const cards=[...upstream.crit_ops,...upstream.tac_ops,upstream.kill_op].map(c=>{
 const m=mappings.find(x=>x[0]===c.id);if(!m)throw Error('Unknown card '+c.id);
 let english='';if(sections[c.id]){const [a,b]=sections[c.id];const start=official.indexOf(a),end=official.indexOf(b,start+a.length);if(start<0||end<start)throw Error('Missing official section '+c.id);english=official.slice(start,end).trim()}
 if(c.id==='tac-seek-01')english=sweepOfficial;
 if(c.id==='tac-seek-03'){
  const updated=english.replace(/Wounds\s+stat of 12 or more/i,'Wounds stat of 13 or more');
  if(updated===english)throw Error('Dominate source text no longer matches the expected pre-December threshold');
  english=updated;
 }
 return {id:c.id,title:m[1],ko:m[2],kind:c.id.startsWith('crit')?'crit':c.id.startsWith('tac')?'tac':'kill',archetype:c.archetypeId??null,status:english?'official-text':'catalog-only',updateStatus:updateDates[c.id]?'updated':undefined,updateDate:updateDates[c.id],english,source:c.id==='tac-seek-01'?sweepUrl:english?url:'https://github.com/ArturoBianchi/kt-op-2025',note:c.id==='tac-seek-03'?'공식 본문을 기반으로 했으며 2026년 12월 2일 Wounds 기준 13+ 변경을 반영했습니다. 한국어는 번역 초안.':c.id==='tac-seek-01'?'2026년 10월 Approved Ops 공식 업데이트의 변경된 Sweep & Clear 본문을 반영했습니다. 한국어는 번역 초안.':english?'공식 2026년 8월 업데이트의 해당 카드 본문 대조 완료. 한국어는 번역 초안.':'카드 본문 전체의 최신 공식 일치는 아직 검증되지 않았습니다. 실물 카드 또는 공식 앱을 참고하세요.'};
});
const koreanDrafts=JSON.parse(readFileSync('data-original/missions/korean-drafts.json','utf8'));
for(const card of cards){if(card.status!=='official-text'&&koreanDrafts[card.id])Object.assign(card,koreanDrafts[card.id]);}
writeFileSync('public/data/missions.json',JSON.stringify({id:'approved-ops-2025',title:'Approved Ops 2025',checked:'2026-12-04',officialUpdated:'2026-12-02',sourceCommit:'0d5e0b370a41e4f2cc519f20ad2e853fcbd1efdb',candidateSha256:createHash('sha256').update(raw).digest('hex'),officialSource:url,latestUpdate:'https://www.warhammer-community.com/en-gb/articles/nvmk1oyg/the-kill-team-rules-update-december-2026/',companion:'https://assets.warhammer-community.com/eng_kt_approved_ops_2025_tournament_companion-fpsaag6ryp-uwnxgflxow.pdf',cards},null,2));
console.log('Mission catalog:',cards.length,'cards;',cards.filter(c=>c.english).length,'official text sections.');
