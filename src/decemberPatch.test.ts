import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveRuleHint} from './ruleHints.ts';
import {missionKo,type MissionPack} from './missions.ts';
import type {Team} from './types.ts';
import {teamSources} from './teamSources.ts';

const teams:Team[]=JSON.parse(readFileSync(new URL('../public/data/teams.json',import.meta.url),'utf8'));
const pack:MissionPack=JSON.parse(readFileSync(new URL('../public/data/missions.json',import.meta.url),'utf8'));
const audit=JSON.parse(readFileSync(new URL('../public/data/patch-audit-2026-12.json',import.meta.url),'utf8'));

test('December common updates are reflected in Korean and English mission text',()=>{
 const dominate=pack.cards.find(c=>c.id==='tac-seek-03')!;
 assert.equal(dominate.updateStatus,'updated');
 assert.match(dominate.english,/Wounds stat of 13 or more/);
 assert.match(missionKo[dominate.id],/13 이상/);
 assert.match(resolveRuleHint('Stun Grenade')!.body,/2\+/);
 assert.doesNotMatch(resolveRuleHint('Stun Grenade')!.body,/3\+/);
 assert.match(resolveRuleHint('Volkus stronghold gap')!.body,/어느 층에서 반대편 층/);
});

test('December Deathwatch changes appear in the operative data and ploy text',()=>{
 const dw=teams.find(t=>t.killteamId==='IMP-DW')!;
 const bombard=dw.opTypes.find(o=>o.opTypeName==='Bombard')!;
 const shell=bombard.weapons.find(w=>w.wepName==='Frag Cannon')!.profiles.find(p=>p.profileName==='Shell')!;
 assert.match(shell.WR,/Rending/);
 const ploy=dw.ploys.find(p=>p.ployId==='IMP-DW-T-SNTA')!;
 assert.match(ploy.description,/doesn’t have the IMPERIUM keyword/);
 assert.doesNotMatch(ploy.description,/doesn’t have the CHAOS or IMPERIUM keyword/);
 assert.match(ploy.description,/Ceaseless/);
 assert.match(ploy.description,/Relentless/);
 const disruptor=dw.opTypes.find(o=>o.opTypeName==='Disruptor')!;
 assert.match(disruptor.abilities.find(a=>a.abilityId==='IMP-DW-DIS-AOS')!.description,/completed the activation/);
});

test('Plague Marines January Virulent Poison choices are present in English and Korean',()=>{
 const pm=teams.find(t=>t.killteamId==='CHAOS-PM')!;
 const ploy=pm.ploys.find(p=>p.ployId==='CHAOS-PM-T-VP')!;
 assert.match(ploy.description,/Select one of the following/);
 assert.match(ploy.description,/Roll 2D6/);
 const korean=readFileSync(new URL('./expansionTranslations.ts',import.meta.url),'utf8');
 assert.match(korean,/'CHAOS-PM-T-VP'.*2D6/s);
});

test('Vespid Evasive Drone restriction includes the October Breach and Operate Hatch exception',()=>{
 const vespid=teams.find(t=>t.killteamId==='TAU-VESP')!;
 const drone=vespid.opTypes.find(o=>o.opTypeName==='Oversight Drone')!;
 const ability=drone.abilities.find(a=>a.abilityId==='TAU-VESP-OSD-A-EDR')!;
 assert.match(ability.description,/Operate Hatch and Breach/);
 const korean=readFileSync(new URL('./vespidTranslations.ts',import.meta.url),'utf8');
 assert.match(korean,/'TAU-VESP-OSD-A-EDR'.*Breach/s);
});

test('official team update checks cover all registered-team deltas',()=>{
 const get=(id:string)=>teams.find(t=>t.killteamId===id)!;
 const aod=get('IMP-AOD');
 assert.ok(aod.opTypes.find(o=>o.opTypeName==='Heavy Intercessor Gunner')!.weapons.some(w=>w.wepName==='Bolt Pistol'));
 const scout=get('IMP-SCT');
 assert.ok(scout.equipments.some(e=>/Tactical Vox-Link/i.test(e.eqName)));
 assert.ok(!scout.equipments.some(e=>e.eqName==='Heavy Weapon Bipod'));
 assert.ok(scout.opTypes.find(o=>o.opTypeName==='Scout Heavy Gunner')!.abilities.some(a=>a.abilityName==='Heavy Weapon Bipod'));
 assert.ok(scout.opTypes.find(o=>o.opTypeName==='Scout Sergeant')!.abilities.find(a=>/Guidance and Experience/i.test(a.abilityName))!.description.includes('Once during each'));
 const aq=get('IMP-TEMPAQ');
 assert.match(aq.opTypes.find(o=>o.opTypeName==='Aquilon Precursor')!.weapons.find(w=>w.wepName==='Tempestus Dagger')!.profiles[0].WR,/Ceaseless/);
 assert.match(aq.ploys.find(p=>p.ployId==='IMP-TEMPAQ-T-HD')!.description,/wholly within your opponent's territory/);
 const pm=get('CHAOS-PM');
 for(const name of ['Plague Marine Fighter','Plague Marine Heavy Gunner'])assert.ok(pm.opTypes.find(o=>o.opTypeName===name)!.weapons.some(w=>w.wepName==='Bolt Pistol'));
 assert.match(pm.equipments.find(e=>e.eqId==='CHAOS-PM-PV')!.description,/inflict D3 damage/);
 const nc=get('CHAOS-NC');
 assert.match(nc.ploys.find(p=>p.ployName==='The Black Hunt')!.description,/wounded at the start of the action/);
 assert.match(nc.opTypes.find(o=>o.opTypeName==='Night Lord Ventrilokar')!.abilities.find(a=>a.abilityName==='Disconcerting Mimicry')!.description,/Do not apply your opponent's rules/);
 const rav=get('TYR-RAV');
 assert.match(rav.opTypes.find(o=>o.opTypeName==='Ravener Tremorscythe')!.abilities.find(a=>a.abilityName==='Subterranean Ambush')!.description,/RULES COMMENTARY.*A: No/s);
 assert.match(readFileSync(new URL('./expansionTranslations.ts',import.meta.url),'utf8'),/'TYR-RAV:Subterranean Ambush'.*제거 후 재배치/s);
});

test('official team rule text corrections stay readable and source-aligned',()=>{
 const nc=teams.find(t=>t.killteamId==='CHAOS-NC')!;
 const midnight=nc.opTypes.flatMap(o=>o.abilities).filter(a=>a.abilityName==='In Midnight Clad');
 assert.ok(midnight.length>0);
 for(const ability of midnight){
  assert.match(ability.description,/- It’s within 1" of Heavy terrain/);
  assert.doesNotMatch(ability.description,/- t’s within 1"/);
 }
 const pm=teams.find(t=>t.killteamId==='CHAOS-PM')!;
 const flail=pm.opTypes.find(o=>o.opTypeName==='Plague Marine Fighter')!.abilities.find(a=>a.abilityName==='Flail')!;
 assert.match(flail.description,/that’s both visible to and within 2"/);
 assert.doesNotMatch(flail.description,/iss both/);
 assert.ok(audit.dataCorrections?.length&&audit.dataCorrections.every((c:any)=>c.applied&&c.source.startsWith('https://assets.warhammer-community.com/')));
});

test('every generated universal stun supply uses the current 2+ test',()=>{
 for(const team of teams){
  const stun=team.equipments.filter(e=>/STUN GRENADE/i.test(e.description));
  assert.ok(stun.length,`${team.killteamId} has no universal Stun Grenade entry`);
  for(const option of stun){
   const section=option.description.split(/STUN GRENADE/i).slice(1).join('STUN GRENADE');
   assert.match(section,/roll one D6: on a 2\+/i,`${team.killteamId}/${option.eqId}`);
   assert.doesNotMatch(section,/roll one D6: on a 3\+/i,`${team.killteamId}/${option.eqId}`);
  }
 }
});

test('audit lists all registered teams and never marks an incomplete team fully verified',()=>{
 assert.deepEqual(audit.teams.map((t:any)=>t.id).sort(),teams.map(t=>t.killteamId).sort());
 assert.equal(audit.teams.length,8);
 assert.ok(audit.teams.every((t:any)=>t.source.startsWith('https://assets.warhammer-community.com/')));
 assert.ok(audit.teams.every((t:any)=>teamSources[t.id]===t.source), 'team source registry matches audit manifest');
 assert.ok(audit.teams.every((t:any)=>t.fullRulesVerified===false));
 assert.match(audit.auditLimit,/not complete/);
 assert.equal(audit.approvedOps2026.status,'official-release-announced-full-text-not-verified');
 assert.ok(audit.commonChanges.filter((c:any)=>c.applied).length>=3);
 assert.ok(audit.teamChanges.filter((c:any)=>c.applied).length>=6);
});
