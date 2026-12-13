import test from 'node:test';
import assert from 'node:assert/strict';
import {fightNext,saveNext} from './combatGuideLogic.ts';

test('Fight flow distinguishes eligibility, roll sequence and legal blocks',()=>{
 assert.match(fightNext({range:'no'}),/Fight 불가/);
 assert.match(fightNext({range:'yes',ap:'no'}),/1AP/);
 assert.match(fightNext({range:'yes',ap:'yes',weapons:'no'}),/근접 무기/);
 assert.match(fightNext({range:'yes',ap:'yes',weapons:'yes',rolled:'no'}),/동시에/);
 assert.match(fightNext({mySuccess:'no',enemySuccess:'yes'}),/방어자가/);
 assert.match(fightNext({mySuccess:'yes',block:'yes',enemyCritical:'yes',myCritical:'no'}),/Block할 수 없습니다/);
 assert.match(fightNext({mySuccess:'yes',block:'yes',enemyCritical:'yes',myCritical:'yes'}),/Block/);
 assert.match(fightNext({mySuccess:'yes',block:'no'}),/Strike/);
});

test('Shooting save flow preserves the three-dice pool and cover exceptions',()=>{
 assert.equal(saveNext({attackSuccess:'no'}).message,'남은 공격 성공이 없어 방어 주사위를 굴릴 필요가 없습니다.');
 assert.deepEqual({dice:saveNext({piercing:'yes',cover:'yes',saturate:'no',useCover:'yes'},1).dice,cover:saveNext({piercing:'yes',cover:'yes',saturate:'no',useCover:'yes'},1).coverSave},{dice:2,cover:'일반 1개'});
 assert.equal(saveNext({piercing:'yes',cover:'yes',saturate:'no',improved:'yes',useCover:'yes'},2).coverSave,'치명 1개');
 assert.equal(saveNext({cover:'yes',saturate:'no',improved:'yes',useCover:'yes'}).coverSave,'치명 1개 또는 일반 2개');
 assert.equal(saveNext({cover:'yes',saturate:'no',useCover:'no'}).coverSave,'없음');
 assert.equal(saveNext({cover:'yes',saturate:'yes',useCover:'yes'}).coverSave,'없음');
 assert.equal(saveNext({piercing:'yes',cover:'yes',useCover:'yes'},3).coverSave,'없음');
 assert.match(saveNext({rolled:'yes',defenceSuccess:'yes',attackCritical:'yes'}).message,/일반 방어 성공 2개/);
});
