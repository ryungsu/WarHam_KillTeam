export type ShootingInput = {
  canPerformShoot:boolean; shooterOrder:'Engage'|'Conceal'; enemyInControl:boolean; targetFriendlyInControl:boolean;
  visible:boolean; targetOrder:'Engage'|'Conceal'; distance:number; range:number|null;
  intervening:boolean; terrainInTargetControl:boolean; coverType:'Light'|'Heavy'|'None';
  shooterOnVantage:boolean; heightAdvantage:number;
  heavyIntervening:boolean; heavyPartFarFromBoth:boolean; heavyConnectedToVantage:boolean;
  sameTerrain:boolean; sameTerrainChoice:'cover'|'obscured';
  seek:'none'|'light'|'all'; saturate:boolean; silent:boolean; piercing:number; weaponAccurate:0|1|2;
};
export type ShootingResult = {possible:boolean; reasons:string[]; cover:boolean; coverSave:0|1|2; improvedCover:boolean; obscured:boolean; accurate:0|1|2; defenceDice:number; attackEffects:string[]; defenceEffects:string[]; warnings:string[]};
export const initialShootingInput:ShootingInput={canPerformShoot:true,shooterOrder:'Engage',enemyInControl:false,targetFriendlyInControl:false,visible:true,targetOrder:'Engage',distance:6,range:null,intervening:false,terrainInTargetControl:false,coverType:'None',shooterOnVantage:false,heightAdvantage:0,heavyIntervening:false,heavyPartFarFromBoth:false,heavyConnectedToVantage:false,sameTerrain:false,sameTerrainChoice:'cover',seek:'none',saturate:false,silent:false,piercing:0,weaponAccurate:0};

export function parseGuideWeaponRules(text:string):Pick<ShootingInput,'range'|'seek'|'saturate'|'silent'|'piercing'|'weaponAccurate'> {
 const range=text.match(/\b(?:Range|Rng)\s*(\d+(?:\.\d+)?)/i);
 const piercing=text.match(/\b(?:Piercing|Prc)\s*(?!Crits)(\d+)/i);
 const accurate=text.match(/\b(?:Accurate|Acc)\s*(\d+)/i);
 return {range:range?Number(range[1]):null,seek:/\bSeek\s*Light\b/i.test(text)?'light':/\bSeek\b/i.test(text)?'all':'none',saturate:/\b(?:Saturate|Sat)\b/i.test(text),silent:/\b(?:Silent|Sil)\b/i.test(text),piercing:piercing?Number(piercing[1]):0,weaponAccurate:accurate?Math.min(2,Number(accurate[1])) as 0|1|2:0};
}

export function judgeShooting(x:ShootingInput):ShootingResult {
  const reasons:string[]=[]; const warnings:string[]=[];
  if(!x.canPerformShoot)reasons.push('이번 활성화에서 Shoot 행동을 수행할 수 없습니다(AP 또는 행동 제한).');
  if(x.shooterOrder==='Conceal'&&!x.silent)reasons.push('사격자가 Conceal 명령이며 무기에 Silent가 없습니다.');
  if(x.enemyInControl)reasons.push('사격자가 적의 Control Range 안에 있어 Shoot 행동을 할 수 없습니다.');
  if(x.targetFriendlyInControl)reasons.push('표적이 아군 요원의 Control Range 안에 있습니다.');
  if(x.range!==null&&x.distance>x.range)reasons.push(`표적 거리 ${x.distance}″가 무기 사거리 ${x.range}″를 넘습니다.`);
  if(!x.visible)reasons.push('표적 모델이 보이지 않습니다(Visible 불충족).');
  const physicalCover=x.intervening&&x.terrainInTargetControl&&x.coverType!=='None'&&x.distance>2;
  const potentialObscured=x.heavyIntervening&&x.heavyPartFarFromBoth&&!x.heavyConnectedToVantage;
  const exclusive=physicalCover&&potentialObscured&&x.sameTerrain;
  const cover=physicalCover&&(!exclusive||x.sameTerrainChoice==='cover');
  const obscured=potentialObscured&&(!exclusive||x.sameTerrainChoice==='obscured');
  if(exclusive)warnings.push('같은 지형이 Cover와 Obscured를 모두 만든다면 방어자가 선택합니다.');
  const vantageLight=x.shooterOnVantage&&x.heightAdvantage>=2&&x.coverType==='Light';
  const seekBypass=x.seek==='all'||(x.seek==='light'&&x.coverType==='Light');
  // Target eligibility is checked before the defender chooses Cover or Obscured
  // from one terrain feature. That later choice cannot make a concealed target valid.
  if(x.targetOrder==='Conceal'&&physicalCover&&!seekBypass&&!vantageLight)reasons.push('Conceal 표적이 Cover에 있고 적용 가능한 Seek·Vantage 예외가 없습니다.');
  const possible=reasons.length===0;
  const improvedCover=possible&&cover&&x.targetOrder==='Conceal'&&vantageLight&&!seekBypass;
  const defenceDice=Math.max(0,3-x.piercing);
  const coverSave:0|1|2=possible&&cover&&!x.saturate?Math.min(defenceDice,improvedCover?2:1) as 0|1|2:0;
  const vantageAccurate:0|1|2=x.shooterOnVantage&&x.targetOrder==='Engage'?(x.heightAdvantage>=4?2:x.heightAdvantage>=2?1:0):0;
  const accurate:0|1|2=possible?(vantageAccurate&&x.weaponAccurate?2:Math.max(vantageAccurate,x.weaponAccurate) as 0|1|2):0;
  const attackEffects:string[]=[]; const defenceEffects:string[]=[];
  if(possible){
    if(accurate)attackEffects.push(`Accurate ${accurate}: 공격 주사위 최대 ${accurate}개를 굴리지 않고 일반 성공으로 확보 (총 주사위 수 증가 없음)`);
    if(obscured)attackEffects.push('Obscured: 성공 1개를 공격자가 선택해 버리고 모든 치명 성공을 일반 성공으로 처리');
    if(coverSave===1)defenceEffects.push(improvedCover?'개선된 Cover Save: 남은 방어 주사위 1개를 굴리지 않고 치명 성공으로 확보 가능':'Cover Save: 방어 주사위 중 1개를 굴리지 않고 일반 성공으로 확보');
    if(coverSave===2)defenceEffects.push('개선된 Cover Save: 치명 성공 1개 또는 일반 성공 2개 확보 (방어 주사위 총수는 그대로)');
    if(x.saturate&&cover)defenceEffects.push('Saturate: Cover Save 불가');
    if(x.piercing)defenceEffects.push(`Piercing ${x.piercing}: 방어 주사위 ${defenceDice}개 수집`);
  }
  if(x.seek!=='none'&&cover)warnings.push('Seek는 표적 선택만 바꿉니다. Cover Save는 유지됩니다.');
  if(x.heavyConnectedToVantage&&x.heavyIntervening)warnings.push('요원이 서 있는 Vantage와 연결된 Heavy 지형은 Obscured 판정에서 제외했습니다.');
  return {possible,reasons:possible?['Visible·명령·엄폐·사거리 조건을 통과했습니다.']:reasons,cover,coverSave,improvedCover,obscured,accurate,defenceDice,attackEffects,defenceEffects,warnings};
}
