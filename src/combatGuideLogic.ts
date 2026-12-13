export type Answer='yes'|'no';
export type FightAnswers={range?:Answer;ap?:Answer;weapons?:Answer;rolled?:Answer;mySuccess?:Answer;enemySuccess?:Answer;block?:Answer;enemyCritical?:Answer;myCritical?:Answer};
export type SaveAnswers={attackSuccess?:Answer;piercing?:Answer;cover?:Answer;saturate?:Answer;improved?:Answer;useCover?:Answer;rolled?:Answer;defenceSuccess?:Answer;attackCritical?:Answer};

export function fightNext(a:FightAnswers):string {
 if(a.range==='no')return 'Fight 불가: 적이 Control Range(보이고 1″ 이내)에 없습니다.';
 if(a.ap==='no')return 'Fight 불가: 행동에 필요한 1AP가 없습니다.';
 if(a.weapons==='no')return '양쪽이 근접 무기 하나씩 선택하고 각 무기의 Atk만큼 주사위를 준비하세요.';
 if(a.rolled==='no')return '양쪽이 동시에 굴립니다. Hit 이상 성공, 6은 치명 성공, 1은 실패입니다.';
 if(a.mySuccess==='no')return a.enemySuccess==='yes'?'공격자의 성공이 없습니다. 방어자가 남은 성공을 해결합니다.':'양쪽에 해결할 성공이 없으므로 Fight가 끝납니다.';
 if(a.block==='no')return 'Strike: 내 성공 주사위 하나를 해결해 즉시 일반/치명 Dmg를 줍니다. 상대에게 미해결 성공이 있으면 상대 차례입니다.';
 if(a.enemyCritical==='yes'&&a.myCritical==='no')return '일반 성공으로 상대의 치명 성공을 Block할 수 없습니다. 다른 미해결 일반 성공을 막거나 Strike를 선택하세요.';
 return 'Block: 내 성공 하나로 상대의 미해결 성공 하나를 막습니다. 이미 해결된 Strike 피해는 취소하지 못합니다.';
}

export function saveNext(a:SaveAnswers,piercing=1):{dice:number;coverSave:string;message:string}{
 const dice=Math.max(0,3-(a.piercing==='yes'?piercing:0));
 const coverSave=a.cover==='yes'&&a.saturate!=='yes'&&a.useCover==='yes'&&dice>0?(a.improved==='yes'?dice>=2?'치명 1개 또는 일반 2개':'치명 1개':'일반 1개'):'없음';
 let message='';
 if(a.attackSuccess==='no')message='남은 공격 성공이 없어 방어 주사위를 굴릴 필요가 없습니다.';
 else if(a.rolled==='no')message=`방어 주사위 ${dice}개를 수집하세요. Cover Save를 사용했다면 확보한 주사위는 굴리지 않고, 나머지만 굴립니다.`;
 else if(a.defenceSuccess==='no'&&coverSave==='없음')message='방어 성공이 없으므로 남은 공격 성공이 모두 피해를 줍니다.';
 else if(a.attackCritical==='yes')message='치명 공격 성공은 치명 방어 성공 1개 또는 일반 방어 성공 2개로 막습니다. 남은 일반 공격 성공은 방어 성공 1개당 하나씩 막습니다.';
 else message='일반 공격 성공은 일반 또는 치명 방어 성공 1개당 하나씩 막습니다. 막히지 않은 성공은 피해를 줍니다.';
 return {dice,coverSave,message};
}
