import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sortMemories,carouselView} from '../public/memory-carousel.js';
import {releaseLabel,sortCharactersByRelease} from '../public/content-order.js';
import {SEA_KINGDOM_GEAR} from '../public/raid-data.js';
import {normalizeAbilityRecord} from '../public/ability-names.js';
import {unlockedSlots} from '../public/mechanics.js';
import {validateCopies} from '../public/equipment-inventory.js';
const game=JSON.parse(fs.readFileSync(new URL('../public/data/game-masters.json',import.meta.url)));
test('Sea Kingdom equipment remains special and its third owned sub slot opens only at G6',()=>{
 assert.equal(SEA_KINGDOM_GEAR.length,5);
 for(const id of SEA_KINGDOM_GEAR){const r=normalizeAbilityRecord({id,kind:'equipment',...game.equipment[id]});assert.equal(r.raid,'no');assert.deepEqual(r.unlockGrades,[1,5,6]);assert.deepEqual(unlockedSlots(r,5),[true,true,false]);assert.deepEqual(unlockedSlots(r,6),[true,true,true]);const copy={id:'sea',grade:6,target:6,subAbilities:[null,null,{name:'攻撃力',value:5}]};assert.doesNotThrow(()=>validateCopies([copy],r));assert.throws(()=>validateCopies([{...copy,grade:5}],r));}
});
test('Release sorting keeps unknown dates last in both directions and does not mutate filtered input',()=>{
 const rows=[{id:'unknown',masterId:1},{id:'new',masterId:3,releaseDate:'2026-11-01'},{id:'old',masterId:2,releaseDate:'2025-01-01'}];
 assert.deepEqual(sortMemories(rows,'asc').map(r=>r.id),['old','new','unknown']);assert.deepEqual(sortMemories(rows,'desc').map(r=>r.id),['new','old','unknown']);assert.equal(rows[0].id,'unknown');assert.match(carouselView([],String),/一致するメモリがありません/);
});
test('Recent memory sorting uses verified dates and the first recorded date for undated additions',()=>{
 const {records}=JSON.parse(fs.readFileSync(new URL('../public/data/game-memories.json',import.meta.url)));
 const order=sortMemories(records);
 assert.deepEqual(order.slice(0,8).map(r=>r.masterId),[92,90,93,86,88,89,87,85]);
 assert.equal(order[2].releaseSource,'Announcement 1020');
 assert.equal(order[3].releaseDate,'2026-12-14');
 assert.equal(order[5].releaseSource,'Announcement 988');
 assert.equal(order[6].releaseDate,'2026-12-02');
 assert.equal(order[7].releaseDate,'2026-11-27');
 const pack=order[0];
 assert.equal(releaseLabel(pack,'2027-01-06',Date.parse('2027-01-06T14:59:59+09:00')),'2027-01-06 15:00 追加予定');
 assert.equal(releaseLabel(pack,'2027-01-06',Date.parse(pack.releaseAt)),'2027-01-06 実装');
});
test('Character release sorting follows the game order, including old IDs added later',()=>{
 const {characters}=JSON.parse(fs.readFileSync(new URL('../public/data/game-heroes.json',import.meta.url)));
 const rows=Object.values(characters);
 assert.deepEqual(sortCharactersByRelease(rows).slice(0,5).map(r=>r.masterId),[87,86,85,84,83]);
 assert.equal(sortCharactersByRelease(rows,'oldest')[0].name,'ニュクス');
 const later=sortCharactersByRelease(rows).map(r=>r.name);
 assert.ok(later.indexOf('朱天\u00a0残夜')<later.indexOf('エプレ[情夏]'));
});
test('November military research includes source values, prerequisites and costs for all seven additions',()=>{
 const added=Object.entries(game.researchMapping).filter(([,r])=>r.groupId===4&&r.masterId>=311&&r.masterId<=317);assert.equal(added.length,7);for(const [id] of added){assert.equal(game.researchCosts[id].length,5);assert.equal(game.researchSpecs[id].values.length,5);assert.ok(game.researchSpecs[id].requirements.length);}
});
