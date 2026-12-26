import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RAID_BOSSES,RAID_SLOTS,raidBossFor,raidBadge} from '../public/raid-data.js';
import {raidPage} from '../public/raid-ui.js';
import {craftingData} from '../public/equipment-crafting-data.js';
import {geryonGuide} from '../public/geryon-guide.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../public/data/catalog.json',import.meta.url)));
const mechanics=JSON.parse(fs.readFileSync(new URL('../public/data/mechanics.json',import.meta.url)));
const masters=JSON.parse(fs.readFileSync(new URL('../public/data/game-masters.json',import.meta.url)));
const records=[...catalog.records,...mechanics.extraRecords,...masters.extraRecords].map(r=>({...r,...mechanics.additions[r.id],...masters.equipment[r.id]}));
test('Raid correspondence resolves every equipment ID once, with the correct slot and raid classification',()=>{
 const ids=new Set();
 for(const boss of RAID_BOSSES){
  assert.equal(boss.gear.length,5);
  assert.ok(fs.existsSync(new URL('../public/'+boss.image,import.meta.url)));
  boss.gear.forEach((id,i)=>{if(!id)return;assert.ok(!ids.has(id));ids.add(id);const r=records.find(r=>r.id===id);assert.ok(r,id);assert.equal(r.slot,RAID_SLOTS[i]);assert.equal(r.raid,'yes');assert.equal(raidBossFor(id),boss);});
 }
 assert.equal(ids.size,31);
 assert.equal(raidBossFor('not-equipment'),null);
 assert.equal(raidBadge({id:'ordinary',raid:'no'},String),'');
});
test('Unreleased slots and missing database entries remain distinct; all available weapons open database details',()=>{
 const page=raidPage(records,String);
 assert.equal((page.match(/data-action="detail"/g)||[]).length,43);
 assert.equal((page.match(/<small>未実装<\/small>/g)||[]).length,4);
 assert.doesNotMatch(page,/href="null"/);
 const missing=raidPage(records.filter(r=>r.id!==RAID_BOSSES[0].gear[0]),String);
 assert.match(missing,/データ未登録/);
});
test('Geryon gear uses the game release timestamp, unlocks its third slot at G6, and sums the four new materials',()=>{
 const materialIds=[20131,20132,20133,20134];
 const required=[[0,152,79,42],[321,162,84,0],[372,189,0,52],[321,0,84,46]];
 for(const [i,id] of [20071,20072,20073,20074].entries()){
  const record=masters.equipment['equipment-pc-'+id];
  assert.equal(record.releaseAt,'2026-12-19T22:00:00+09:00');
  assert.deepEqual(record.unlockGrades,[1,5,6]);
  assert.ok(record.mainAbilities.every(effect=>effect.values.length===6&&effect.values.every(Number.isFinite)));
  assert.deepEqual(materialIds.map(material=>craftingData[id].total[material]??0),required[i]);
 }
});
test('Only Geryon has a guide entry, and the guide presents the observed attacks in order',()=>{
 const page=raidPage(records,String),guide=geryonGuide();
 assert.equal((page.match(/data-action="geryon-raid-guide"/g)||[]).length,1);
 assert.match(page,/<h3>ゲーリュオーン<\/h3>[\s\S]*aria-haspopup="dialog" aria-label="ゲーリュオーンの攻略メモ"/);
 assert.match(guide,/開幕の攻撃 ×2[\s\S]*逃れえぬ天誅[\s\S]*トリプルバースト[\s\S]*灰煉兵召喚/);
 assert.match(guide,/灰煉兵を倒して詠唱を延ばす/);
 assert.match(guide,/深淵ハードの行動順は未確認/);
});
