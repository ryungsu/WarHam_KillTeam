import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const raw=readFileSync(new URL('../data-original/upstream.json',import.meta.url),'utf8');
const teams=JSON.parse(raw).filter(t=>['IMP-AOD','IMP-SCT','IMP-DW','IMP-TEMPAQ','CHAOS-PM','CHAOS-NC','TYR-RAV','TAU-VESP','NEC-CAN'].includes(t.killteamId));
mkdirSync(new URL('../data-original/',import.meta.url),{recursive:true});
writeFileSync(new URL('../data-original/teams.json',import.meta.url),JSON.stringify(teams,null,2));
const overrides=JSON.parse(readFileSync(new URL('../data-original/new-team-overrides.json',import.meta.url),'utf8'));
for(const t of teams){
 for(const o of t.opTypes){if(t.killteamId==='TYR-RAV')o.WOUNDS=o.opTypeId==='TYR-RAV-PRM'?19:18;for(const a of o.abilities){if(t.killteamId==='CHAOS-PM'&&a.abilityName==='*Toxic')a.description=overrides.abilities['CHAOS-PM-CHAMP-A-TOX'];if(t.killteamId==='TYR-RAV'&&['Burrow','Tunnel','Predatory Instincts'].includes(a.abilityName))a.isFactionRule=true;if(overrides.abilities[a.abilityId])a.description=overrides.abilities[a.abilityId];if(overrides.abilityNotes?.[a.abilityId])a.description+=`\n\n${overrides.abilityNotes[a.abilityId]}`;}for(const w of o.weapons)if(w.wepName==='Venom Blast'&&t.killteamId==='TYR-RAV')w.wepName='Venom Bolt'}
 for(const p of t.ploys)if(overrides.ploys[p.ployId])p.description=overrides.ploys[p.ployId];
 if(t.killteamId==='CHAOS-NC')for(const ability of t.opTypes.flatMap(o=>o.abilities))if(ability.abilityName==='In Midnight Clad')ability.description=ability.description.replace(/- t’s within 1"/g,'- It’s within 1"');
 if(t.killteamId==='CHAOS-PM')for(const ability of t.opTypes.flatMap(o=>o.abilities))if(ability.abilityName==='Flail')ability.description=ability.description.replace('that iss both visible','that’s both visible');
 if(t.killteamId==='NEC-CAN'){
  const geomancer=t.opTypes.find(o=>o.opTypeId==='NEC-CAN-GEO');
  if(!geomancer)throw Error('Missing Canoptek Geomancer');
  geomancer.keywords='CANOPTEK CIRCLE, NECRON, LEADER, CRYPTEK, GEOMANCER';
  const matrix=t.opTypes.flatMap(o=>o.abilities).filter(a=>a.abilityName==='Obelisk Node Matrix');
  for(const ability of matrix)ability.description=ability.description.replace('Accurate 1 weapon rule','Accurate 2 weapon rule');
  const crawler=t.opTypes.find(o=>o.opTypeId==='NEC-CAN-TC');
  if(!crawler)throw Error('Missing Canoptek Tomb Crawler');
  crawler.WOUNDS=21;
  const defence=t.opTypes.find(o=>o.opTypeId==='NEC-CAN-WAR')?.abilities.find(a=>a.abilityName==='Aggressive Defence');
  if(!defence)throw Error('Missing Canoptek Aggressive Defence');
  defence.description=defence.description.replace('inflict 1 damage on that enemy operative','inflict damage on that enemy operative equal to the result');
  for(const o of t.opTypes)for(const w of o.weapons)for(const p of w.profiles)p.WR=p.WR.replace(/\bSev\b/g,'Severe');
 }
 if(t.killteamId==='IMP-TEMPAQ'){
  // Official datacards clarify Salvo targeting; keep upstream English in data-original.
  const salvo=t.opTypes.flatMap(o=>o.abilities).find(a=>a.abilityName==='*Salvo');
  salvo.description="Select up to two different valid targets that aren't within control range of friendly operatives. Shoot with this weapon against both of them in an order of your choice (roll each sequence separately).";
 }

 // The upstream represents one equipment selection as two independent grenade records.
 // Expose three explicit, legal pairs so one equipment slot always grants exactly two.
 for(const [group,a,b] of [['UG','SMK','STN'],['XG','FRAG','KRAK']]){
  const first=t.equipments.find(e=>e.eqId===`UNIVERSAL-UE-${group}-${a}`),second=t.equipments.find(e=>e.eqId===`UNIVERSAL-UE-${group}-${b}`);
  const label=group==='UG'?'Utility Grenades':'Explosive Grenades';
  const na=group==='UG'?'Smoke':'Frag',nb=group==='UG'?'Stun':'Krak';
  t.equipments=t.equipments.filter(e=>![first.eqId,second.eqId].includes(e.eqId));
  t.equipments.push(...[[a,`2 ${na}`,first.description],[`${a}-${b}`,`1 ${na} + 1 ${nb}`,`${first.description}\n\n${second.description}`],[b,`2 ${nb}`,second.description]].map(([suffix,name,description])=>({...first,eqId:`UNIVERSAL-UE-${group}-${suffix}`,eqName:`${label}: ${name}`,description:`**Selected supply: ${name}. This is one equipment selection.**\n\n${description}`})));
 }
  // Apply the official December 2026 universal equipment update to every
  // generated supply choice, including the combined smoke/stun selection.
  for(const equipment of t.equipments){
   if(!/STUN GRENADE/i.test(equipment.description))continue;
   equipment.description=equipment.description.replace(/(STUN GRENADE[\s\S]*?roll one D6: on a )3\+/i,(_,prefix)=>`${prefix}2+`);
   if(/STUN GRENADE[\s\S]*?roll one D6: on a 3\+/i.test(equipment.description))throw Error(`Stun Grenade threshold not updated: ${equipment.eqId}`);
  }
}
const deathwatch=teams.find(t=>t.killteamId==='IMP-DW');
if(deathwatch){
 const shell=deathwatch.opTypes.find(o=>o.opTypeName==='Bombard')?.weapons.find(w=>w.wepName==='Frag Cannon')?.profiles.find(p=>p.profileName==='Shell');
 if(!shell)throw Error('Missing Deathwatch Bombard Frag Cannon Shell profile');
 if(!/\bRending\b/i.test(shell.WR))shell.WR=`${shell.WR}, Rending`.replace(/^,\s*/, '');
 const suffer=deathwatch.ploys.find(p=>p.ployId==='IMP-DW-T-SNTA');
 if(!suffer||!overrides.ploys[suffer.ployId])throw Error('Missing official December Deathwatch Suffer Not the Alien override');
 suffer.description=overrides.ploys[suffer.ployId];
}
writeFileSync(new URL('../public/data/teams.json',import.meta.url),JSON.stringify(teams,null,2));
writeFileSync(new URL('../public/data/version.json',import.meta.url),JSON.stringify({edition:'Kill Team 2024',file:'kt24_v4.json',downloaded:'2026-10-14',sha256:createHash('sha256').update(raw).digest('hex'),source:'https://github.com/vjosset/killteamjson',teamRuleOverrides:{reviewed:overrides.reviewed,officialUpdated:overrides.officialUpdated,sources:overrides.sources},patchAudit:'2026-12-04',patchAuditPath:'patch-audit-2026-12.json',note:'Community base snapshot with individually recorded official patches; not a claim that every team has passed full rule-by-rule verification.'},null,2));
