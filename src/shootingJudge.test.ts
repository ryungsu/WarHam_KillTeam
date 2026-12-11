import test from 'node:test';
import assert from 'node:assert/strict';
import {initialShootingInput,judgeShooting,parseGuideWeaponRules,type ShootingInput} from './shootingJudge.ts';
const judge=(changes:Partial<ShootingInput>={})=>judgeShooting({...initialShootingInput,...changes});
const light:Partial<ShootingInput>={intervening:true,terrainInTargetControl:true,coverType:'Light',distance:6};
const heavy:Partial<ShootingInput>={...light,coverType:'Heavy'};

test('Visible, Engage and Conceal target selection',()=>{
 assert.equal(judge({visible:false}).possible,false);
 assert.equal(judge().possible,true);
 assert.equal(judge({targetOrder:'Conceal'}).possible,true);
 assert.equal(judge({...light,targetOrder:'Conceal'}).possible,false);
 assert.equal(judge({...heavy,targetOrder:'Conceal',shooterOnVantage:true,heightAdvantage:4}).possible,false);
 assert.equal(judge({...light,targetOrder:'Conceal',distance:2}).possible,true);
});
test('Vantage height and direction alter target and Accurate',()=>{
 const elevated={shooterOnVantage:true,targetOrder:'Engage' as const};
 assert.equal(judge({...elevated,heightAdvantage:1}).accurate,0);
 assert.equal(judge({...elevated,heightAdvantage:2}).accurate,1);
 assert.equal(judge({...elevated,heightAdvantage:4}).accurate,2);
 assert.equal(judge({heightAdvantage:0,targetOrder:'Engage'}).accurate,0);
 const below=judge({...light,targetOrder:'Conceal',shooterOnVantage:true,heightAdvantage:2});
 assert.equal(below.possible,true);assert.equal(below.coverSave,2);assert.equal(below.accurate,0);
});
test('Seek changes targeting, not cover saves; Saturate removes cover saves',()=>{
 assert.equal(judge({...light,targetOrder:'Conceal',seek:'light'}).coverSave,1);
 assert.equal(judge({...heavy,targetOrder:'Conceal',seek:'light'}).possible,false);
 assert.equal(judge({...heavy,targetOrder:'Conceal',seek:'all'}).possible,true);
 assert.equal(judge({...light,saturate:true}).coverSave,0);
 assert.equal(judge({...light,targetOrder:'Conceal',saturate:true}).possible,false);
});
test('Obscured, same terrain choice and connected Vantage',()=>{
 const obscure={...heavy,heavyIntervening:true,heavyPartFarFromBoth:true};
 assert.equal(judge(obscure).obscured,true);
 assert.equal(judge({...obscure,sameTerrain:true,sameTerrainChoice:'cover'}).obscured,false);
 assert.equal(judge({...obscure,sameTerrain:true,sameTerrainChoice:'obscured'}).cover,false);
 assert.equal(judge({...obscure,targetOrder:'Conceal',sameTerrain:true,sameTerrainChoice:'obscured'}).possible,false);
 assert.equal(judge({...obscure,heavyConnectedToVantage:true}).obscured,false);
 assert.equal(judge({...obscure,heavyPartFarFromBoth:false}).obscured,false);
});
test('Shoot action restrictions and dice effects',()=>{
 assert.equal(judge({canPerformShoot:false}).possible,false);
 assert.equal(judge({shooterOrder:'Conceal'}).possible,false);
 assert.equal(judge({shooterOrder:'Conceal',silent:true}).possible,true);
 assert.equal(judge({enemyInControl:true}).possible,false);
 assert.equal(judge({targetFriendlyInControl:true}).possible,false);
 assert.equal(judge({range:8,distance:9}).possible,false);
 assert.equal(judge({piercing:1}).defenceDice,2);
 assert.equal(judge({...light,targetOrder:'Conceal',shooterOnVantage:true,heightAdvantage:2,piercing:2}).coverSave,1);
 assert.equal(judge({...light,piercing:3}).coverSave,0);
 assert.equal(judge({weaponAccurate:1,shooterOnVantage:true,heightAdvantage:2}).accurate,2);
});
test('roster weapon profile adapter reads only unconditional targeting rules',()=>{
 assert.deepEqual(parseGuideWeaponRules('Range 8", Seek Light, Saturate, Piercing 1, Accurate 1, Silent'),{range:8,seek:'light',saturate:true,piercing:1,weaponAccurate:1,silent:true});
 assert.equal(parseGuideWeaponRules('PrcCrits1, Devastating 2').piercing,0);
 assert.equal(parseGuideWeaponRules('Rng 6", Seek').seek,'all');
});
