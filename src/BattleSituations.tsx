import {emitRuleHint} from './ruleHints';
import {teamSources} from './teamSources';
import {PloyUseCard} from './PloyUseCard';
import {usedPloys,ployCost,type PloyUsage} from './ployUsage';
import {ForwardScouting} from './ScoutingChecklist';
import {useState} from 'react';
import type {Team,Roster} from './types';
import {texts,tactics} from './translations';
const situations=['준비·배치','전략·전술','이동·돌격','사격','근접·반격','방어·피격','대응 행동','전체'] as const;
const timing:Record<string,string[]>={
 'Commune':['준비·배치','전략·전술'],
 'Communion':['전략·전술','이동·돌격','사격'],
 'Communion Helm':['전략·전술'],
 'Fly':['이동·돌격'],
 'Neutron Charge':['이동·돌격','사격'],
 'Aerial Guidance':['사격'],
 'Evasive Drone':['방어·피격'],
 '*Neutron Fragment':['사격'],
 'Camouflaged':['방어·피격'],
 'Ghost Rig':['방어·피격'],
 '*Neutron Bombardment':['사격'],
 'Neutron Fallout':['이동·돌격'],
 '*Skytorch':['사격'],
 'Skytorch Assault':['이동·돌격','사격'],
 'Warrior Instincts':['사격'],
 'Aerial Agility':['방어·피격'],
 'Airborne Predators':['사격','근접·반격'],
 'Hardened Exoskeleton':['근접·반격','방어·피격'],
 'Sting':['근접·반격'],
 'Darting Flight':['이동·돌격'],
 'Neutron Overload':['사격'],
 'Ocelli':['사격'],
 'Vicious Venom':['근접·반격'],
 'Neurostimulant':['전략·전술'],
 'Accelerant Stimulant':['이동·돌격'],
 'Convergence Stimulant':['전략·전술'],
 'Aggression Stimulant':['근접·반격'],

"In Midnight Clad":["방어·피격"],"Premonition":["전략·전술"],"Prescience":["전략·전술", "방어·피격"],"*Terrorchem":["사격", "근접·반격"],"Poison Objective":["준비·배치", "이동·돌격"],"Terrochem Poison":["방어·피격"],"Appetite For Cruelty":["근접·반격"],"Screecher":["방어·피격", "근접·반격"],"Flay Them Alive":["근접·반격"],"Tyrant Of The Skinning Pits":["근접·반격", "방어·피격"],"Disconcerting Mimicry":["전략·전술", "이동·돌격"],"Icon Bearer":["이동·돌격"],"Cruel Tormentor":["사격", "근접·반격"],"Preysight":["사격"],"Return To Darkness":["이동·돌격"],"The Black Hunt":["사격", "근접·반격"],"We Have Come For You":["이동·돌격"],"Dirty Fighter":["근접·반격"],"Death To The False Emperor":["사격", "근접·반격"],"Proclivity For Murder":["근접·반격", "이동·돌격"],"Vox Scream":["전략·전술"],"Chain Snare":["이동·돌격"],"Comms Jammer":["전략·전술"],"Flayed Skin":["방어·피격"],"Grisly Trophy":["근접·반격", "방어·피격"],"*Poison":["사격", "근접·반격"],"*Toxic":["사격", "근접·반격"],"Disgustingly Resilient":["방어·피격"],"Grandfather's Blessing":["방어·피격"],"Poisonous Miasma":["사격"],"Putrescent Vitality":["방어·피격"],"Flail":["근접·반격"],"Icon Of Contagion":["전략·전술"],"Repulsive Fortitude":["방어·피격"],"Cloud Of Flies":["방어·피격"],"Contagion":["방어·피격", "이동·돌격"],"Lumbering Death":["사격", "근접·반격"],"Nurglings":["전략·전술"],"Curse Of Rot":["사격", "근접·반격"],"Poisonous Demise":["방어·피격"],"Sickening Resilience":["방어·피격"],"Virulent Poison":["사격", "근접·반격"],"Plague Bells":["이동·돌격"],"Blight Grenades":["사격"],"Plague Rounds":["사격"],"Poison Vents":["방어·피격"],"Burrow":["준비·배치", "이동·돌격", "대응 행동"],"Tunnel":["준비·배치", "전략·전술"],"Neuropredatory Crest":["이동·돌격", "전략·전술"],"Predatory Instincts":["근접·반격", "대응 행동"],"Synaptic Link":["전략·전술"],"Toxic Lunge":["근접·반격"],"Hypersensory Hunter":["이동·돌격"],"Subterranean Ambush":["대응 행동"],"Distend Dorsal Sac":["사격"],"Instinctive Behaviour":["사격", "근접·반격"],"*Crush":["근접·반격"],"Reinforced Carapace":["방어·피격"],"Death From Below":["근접·반격"],"Tunnel Lurkers":["방어·피격"],"Whipcord Emergence":["방어·피격"],"Writhe Out Of Sight":["이동·돌격"],"Burrowing Strike":["이동·돌격", "근접·반격"],"Death Frenzy":["방어·피격"],"Slithering Evasion":["이동·돌격"],"Subterranean Horror":["근접·반격"],"Chromatospore Camouflage":["방어·피격"],"Acid Blood":["근접·반격"],"Metamorphic Flesh":["방어·피격"],"Heightened Senses":["전략·전술"],

'Drop Insertion':['준비·배치','전략·전술','이동·돌격'],'Grav Chute':['이동·돌격'],'Command':['전략·전술'],'Tempestus Veteran':['전략·전술','사격','근접·반격','방어·피격'],'*Salvo':['사격'],'Gunfight':['사격','방어·피격'],'*Concealed Position':['사격'],"Sniper's Vantage":['사격'],'Dynamic':['이동·돌격','사격','근접·반격'],'Vicious Knife Fighter':['근접·반격'],'Machine':['이동·돌격','대응 행동'],'Turret':['사격'],'Rapid Insertion':['준비·배치','전략·전술','이동·돌격'],'Swift Landing':['이동·돌격'],'Drop And Secure':['전략·전술','근접·반격'],'Eye Above':['전략·전술','방어·피격'],'Maintain Momentum':['전략·전술','사격','근접·반격'],'Sudden Offensive':['전략·전술','사격','근접·반격'],'Adjust Coordinates':['이동·돌격'],'Hot Drop':['사격','근접·반격'],'Progena':['방어·피격'],'Tempestus Exemplars':['이동·돌격'],'Tempestus Dagger':['근접·반격'],'Combat Stimms':['이동·돌격'],'Drop Augury':['이동·돌격'],'Remote Overseer':['전략·전술'],

'Adaptable Armoury':['준비·배치'],'Special Issue Ammunition':['사격'],'Veteran Astartes':['사격','근접·반격','대응 행동'],'Strategic Command':['전략·전술'],'*Shield':['근접·반격'],'Storm Shield':['방어·피격'],'*Phase Sweep':['근접·반격'],'Adaptive Swordsmanship':['근접·반격'],'Aggressive Force':['근접·반격','방어·피격'],'Brutal Assault':['이동·돌격','근접·반격'],'Advanced Omni-Scrambler':['전략·전술'],'Auspex Triangulation':['사격'],'Clandestine Headtaker':['이동·돌격','근접·반격'],'Grav-chute and Grapnel Launcher':['이동·돌격'],'Vigilant Marksman':['사격','대응 행동'],'Mission Tactics':['전략·전술','사격','근접·반격'],'The Long Vigil':['방어·피격'],'The Shield That Slays':['방어·피격'],'Suffer Not The Alien':['사격','근접·반격'],'Auspicator Tracking':['대응 행동'],'Advanced Auspex Scan':['사격'],'Digital Weapons':['근접·반격'],'Scrutavore Servo-Thrall':['전략·전술'],'Sanctus-V Bioscryer Cuffs':['방어·피격','전략·전술'],'Ammunition Reserve':['사격'],
'Astartes':['사격','근접·반격','대응 행동'],'Heroic Leader':['전략·전술'],'Iron Halo':['방어·피격'],'Camo Cloak':['방어·피격'],'Chapter Veteran':['준비·배치'],'Doctrine Warfare':['전략·전술'],'Grenadier':['사격'],'Optics':['사격'],'Stealthy':['방어·피격'],'Adaptive Equipment':['사격','이동·돌격'],'Auspex Scan':['사격'],'Forward Scouting':['준비·배치'],'Grapnel Assault':['이동·돌격','근접·반격'],'Grapnel Launcher':['이동·돌격'],'Guidance And Experience':['전략·전술'],'Heavy Weapon Bipod':['사격','대응 행동'],'Track Enemy':['사격'],
'Adaptive Tactics':['전략·전술'],'And They Shall Know No Fear':['전략·전술','방어·피격'],'Combat Doctrine':['전략·전술','사격','근접·반격'],'Indomitus':['전략·전술','방어·피격'],'Adjust Doctrine':['전략·전술'],'Shock Assault':['이동·돌격','근접·반격'],'Transhuman Physiology':['방어·피격'],'Wrath Of Vengeance':['대응 행동'],'Adaptable Training':['전략·전술'],'Ambush':['전략·전술','사격','근접·반격'],'Guerilla Engagement':['전략·전술','방어·피격'],'Stealth Relocation':['전략·전술','이동·돌격'],'Astartes Training':['사격','근접·반격'],'Covert Position':['방어·피격'],'Emboldened Aspirant':['사격','근접·반격'],'Raw Physiology':['이동·돌격','방어·피격'],
'Chapter Reliquaries':['대응 행동'],'Purity Seals':['사격','근접·반격'],'Tilting Shields':['근접·반격','방어·피격'],'Auspex':['사격'],'Combat Blades':['근접·반격'],'Tactical Vox-Link':['전략·전술','사격','근접·반격'],'Targeting Oculars':['사격'],
'[CT] Aggressive':['근접·반격'],'[CT] Dueller':['근접·반격'],'[CT] Hardy':['방어·피격','근접·반격'],'[CT] Mobile':['이동·돌격'],'[CT] Resolute':['방어·피격'],'[CT] Sharpshooter':['사격'],'[CT] Siege Specialist':['사격','근접·반격'],'[CT] Stealthy':['방어·피격']};
type Entry={id:string;name:string;description:string;ko?:string;kind:string;owners:string[]};
export function BattleSituations({team,roster,name:n,show,rule,scouting=[],onScoutingChange,tp=1,ployUsage,onPloyUsed,cp=0}:{cp?:number;tp?:number;ployUsage?:PloyUsage;onPloyUsed?:(id:string,cost:number)=>void;scouting?:string[];onScoutingChange?:(value:string[])=>void;team:Team;roster:Roster;name:(s:string)=>string;show:(title:string,en:string,id?:string,ko?:string)=>void;rule:(s:string)=>void}){
 const showWeaponRule=(r:string)=>{const key=r.trim().replace(/^\*/, '').toLowerCase();const a=team.opTypes.flatMap(o=>o.abilities).find(a=>a.abilityName.replace(/^\*/, '').toLowerCase()===key);if(a){emitRuleHint({id:a.abilityId,en:r.trim(),ko:n(a.abilityName),body:texts[a.abilityId]??a.description,english:a.description,englishKind:'original',source:teamSources[team.killteamId]});return}rule(r)};
 const [situation,setSituation]=useState<string>('준비·배치');
 const selectedSituation=situations.includes(situation as typeof situations[number])?situation:'준비·배치';
 const entries:Entry[]=[];
 for(const m of roster.members){const o=team.opTypes.find(o=>o.opTypeId===m.type);if(!o)continue;
 for(const a of o.abilities){const ko=texts[a.abilityId]??(a.abilityName==='Astartes'&&team.killteamId==='IMP-AOD'?texts['IMP-AOD-CPT-A-AS']:a.abilityName==='Chapter Veteran'?texts['IMP-AOD-ISGT-A-CVET']:undefined);const duplicate=entries.find(e=>e.name===a.abilityName&&e.description===a.description);if(duplicate){if(!duplicate.owners.includes(o.opTypeName))duplicate.owners.push(o.opTypeName)}else entries.push({id:a.abilityId,name:a.abilityName,description:a.description,ko,kind:a.AP===null?'능력':`고유 행동 · ${a.AP}AP`,owners:[o.opTypeName]})}
 for(const option of o.options.filter(opt=>roster.tactics.includes(opt.optionId.split('-CT-')[1])||m.veteranTactic===opt.optionId.split('-CT-')[1])){const id=option.optionId.split('-CT-')[1];const duplicate=entries.find(e=>e.id===`tactic-${id}`);if(duplicate){if(!duplicate.owners.includes(o.opTypeName))duplicate.owners.push(o.opTypeName)}else entries.push({id:`tactic-${id}`,name:option.optionName,description:option.description,ko:tactics[id],kind:'챕터 전술',owners:[o.opTypeName]})}
 }
 for(const p of team.ploys)entries.push({id:p.ployId,name:p.ployName,description:p.description,ko:texts[p.ployId],kind:p.ployType==='S'?'전략 플로이':'교전 플로이',owners:[]});
 for(const e of team.equipments.filter(e=>roster.equipment.includes(e.eqId)))entries.push({id:e.eqId,name:e.eqName,description:e.description,ko:texts[e.eqId],kind:'선택 장비',owners:[]});
 const used=usedPloys(ployUsage,tp);
 const matches=entries.filter(e=>selectedSituation==='전체'||(selectedSituation==='전략·전술'&&team.ploys.some(p=>p.ployId===e.id))||timing[e.name]?.includes(selectedSituation));
 const weaponTypes=selectedSituation==='사격'||selectedSituation==='대응 행동'?['R']:selectedSituation==='근접·반격'?['M']:selectedSituation==='전체'?['R','M']:[];
 const weapons=roster.members.flatMap(m=>{const o=team.opTypes.find(o=>o.opTypeId===m.type);return o?.weapons.filter(w=>m.loadout.includes(w.wepId)&&weaponTypes.includes(w.wepType))??[]});
 const uniqueWeapons=[...new Map(weapons.map(w=>[w.wepId,w])).values()];
 return <section className="panel situation-assistant"><h2>상황별 전투 보조</h2><p className="hint">내 편성의 관련 규칙을 모았습니다. 이름을 눌러 거리·타이밍·사용 횟수 등 실제 조건을 확인하세요.</p><p className="hint">TP {tp} · 플로이는 기본적으로 각각 TP당 1회입니다. 각 플로이의 사용 확정 시 CP를 한 번만 차감합니다. 사용한 전략 플로이는 다른 상황에서도 추가 CP 없이 적용하며 TP 종료까지 활성입니다(즉시 해결 효과 제외). 다른 플로이는 별도로 사용해야 합니다. 무료 사용 규칙이 있을 때만 0CP를 선택하세요. 확정 취소는 상단 되돌리기를 이용하세요.</p><nav className="situation-tabs" aria-label="전투 상황">{situations.map(s=><button key={s} className={s===selectedSituation?'selected':''} onClick={()=>setSituation(s)}>{s}</button>)}</nav><div className="situation-list">{matches.map(e=>e.name==='Forward Scouting'&&onScoutingChange?<ForwardScouting key={e.id} value={scouting} onChange={onScoutingChange} show={()=>show(n(e.name),e.description,e.id,e.ko)}/>:onPloyUsed&&team.ploys.some(p=>p.ployId===e.id)?<PloyUseCard key={`${tp}-${e.id}`} updated={e.id==="IMP-DW-T-SNTA"} strategy={team.ploys.some(p=>p.ployId===e.id&&p.ployType==='S')} immediate={['IMP-SCT-S-ADT','IMP-SCT-S-SR','CHAOS-NC-S-RTD','CHAOS-PM-S-NURG','TYR-RAV-S-WOOS'].includes(e.id)} title={n(e.name)} kind={e.kind} defaultCost={ployCost(ployUsage,tp,e.id)} tp={tp} used={used.includes(e.id)} cp={cp} onShow={()=>show(n(e.name),e.description,e.id,e.ko)} onConfirm={cost=>onPloyUsed(e.id,cost)}/>:<button key={e.id} onClick={()=>show(n(e.name),e.description,e.id,e.ko)}><span><small>{e.kind}</small><strong>{n(e.name)}</strong>{e.owners.length>0&&<small>{e.owners.map(n).join(' · ')}</small>}</span><span>설명 ↗</span></button>)}{matches.length===0&&<p className="hint">이 상황에 분류된 규칙이 없습니다. 전체 탭에서도 확인할 수 있습니다.</p>}</div>{uniqueWeapons.length>0&&<details className="panel"><summary>선택 무장 특성</summary>{uniqueWeapons.map(w=><div key={w.wepId}><strong>{n(w.wepName)}</strong>{w.profiles.map(p=><div className="tags" key={p.wepprofileId}><small>{p.profileName}</small>{p.WR.split(',').filter(Boolean).map((r,i)=><button key={i} onClick={()=>showWeaponRule(r)}>{r.trim()}</button>)}</div>)}</div>)}</details>}<small className="hint">상황 분류는 참고용이며 사용 가능 여부를 자동 판정하지 않습니다. 미분류 공용 장비는 전체 탭에 표시됩니다.</small></section>;
}
