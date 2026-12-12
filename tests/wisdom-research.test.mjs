import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {aggregateAbilities,planResearch} from '../public/strategy-model.js';
import {seedGameResearch} from '../public/game-masters.js';
import {GAME_RESEARCH_ICONS} from '../public/game-research-icons.js';

const read=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const game=read('game-masters'),nodes=read('mechanics').research;
const wisdom=nodes.filter(n=>n.group==='叡智'),id=master=>'research-5-'+master;

test('Wisdom captures all game nodes with separate dates, costs, prerequisites and native icons',()=>{
 assert.equal(wisdom.length,51);
 assert.equal(wisdom.filter(n=>n.releaseAt==='2026-12-11T11:00:00+09:00').length,36);
 assert.equal(wisdom.filter(n=>n.releaseAt==='2027-03-26T11:00:00+09:00').length,15);
 for(const n of wisdom){
  const s=game.researchSpecs[n.id];
  assert.equal(n.minimumSeason,4);
  assert.equal(game.researchMapping[n.id].groupId,6);
  assert.equal(n.levels.length,n.documentedMax);
  assert.deepEqual(n.levels,game.researchCosts[n.id]);
  assert.ok(n.levels.every(row=>row.length===5&&row.every(Number.isSafeInteger)));
  assert.equal(s.values.length,n.documentedMax);
  assert.equal(s.requirementsKnown,true);
  assert.deepEqual(s.requirements.map(r=>r.id),n.parents);
  assert.ok(existsSync(new URL('../public/'+GAME_RESEARCH_ICONS[n.id].path,import.meta.url)));
 }
 assert.deepEqual(game.researchCosts[id(231)][0],[2550000,1318200,1318200,1318200,188100]);
 assert.deepEqual(game.researchSpecs[id(249)].values,[60,120,180,240,300]);
 assert.equal(game.researchSpecs[id(249)].unit,'秒');
 assert.deepEqual(game.researchSpecs[id(268)].requirements,[{id:id(265),level:1}]);
});

test('The plan counts both prerequisite branches, shared parents once, and only remaining levels',()=>{
 const config={targetId:id(242),targetLevel:1};
 const full=planResearch(nodes,{},game.researchSpecs,config);
 assert.ok(full.complete);
 assert.deepEqual([...new Set(full.rows.map(r=>r.id))],[id(231),id(232),id(233),id(242)]);
 assert.equal(full.rows.length,16);
 assert.deepEqual(full.totals,[240450000,127104600,127104600,127104600,13507200]);
 const single=planResearch(nodes,{},game.researchSpecs,{...config,includeParents:false});
 assert.deepEqual(single.totals,[3300000,1650000,1650000,1650000,225900]);
 const remaining=planResearch(nodes,{[id(231)]:5,[id(232)]:4},game.researchSpecs,{...config,speed:100,efficiency:20});
 assert.equal(remaining.rows.length,7);
 assert.deepEqual(remaining.totals,[102625000,54223500,54223500,54223500,3456900]);
});

test('Owned Wisdom research contributes its reached level to the existing bonus totals',()=>{
 const state={research:{[id(288)]:5,[id(252)]:4}};
 seedGameResearch(state,game);
 const bonuses=aggregateAbilities({nodes,state});
 assert.equal(bonuses.find(r=>r.key==='研究速度|%').total,20);
 assert.equal(bonuses.find(r=>r.key==='宝庫制圧不可短縮(秒)|秒').total,600);
});
