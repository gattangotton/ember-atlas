import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardSummary,dashboard} from '../public/dashboard-ui.js';
import {equipmentArchive,equipmentRoadmap,equipmentSeriesItems,equipmentUpdates} from '../public/equipment-roadmap.js';
import {craftingData} from '../public/equipment-crafting-data.js';
import {craftingTables} from '../public/equipment-crafting-ui.js';
import fs from 'node:fs';
const decemberUpdate=Date.parse('2026-12-30T19:00:00+09:00');

test('Dashboard keeps the latest and past month of equipment series collapsed',()=>{
 const read=n=>JSON.parse(fs.readFileSync(new URL('../public/data/'+n+'.json',import.meta.url)));
 const masters=read('game-masters'),images=read('game-images');
 const records=masters.extraRecords.map(r=>({...r,...masters.equipment[r.id],portrait:images.equipment[r.id]}));
 const hero={...read('game-heroes').extraRecords.find(r=>r.masterId===86),portrait:images.heroes['characters-game-86']};
 records.push(hero);
 const {recent:series,archive}=equipmentUpdates(records,decemberUpdate);
 const html=dashboard({records,state:{profile:{name:'test'}},nodes:[],memories:[],esc:String,icon:()=>'',progressRow:()=>'',weaponSeries:series});
 assert.deepEqual(series.map(s=>s.key),['new-year','geryon','christmas']);
 assert.match(html,/最新・直近1か月の追加武具/);
 for(const group of series){
  assert.ok(html.includes('<details class="craft-series" data-craft-series="'+group.key+'"'));
  for(const record of group.records)assert.ok(equipmentSeriesItems(group,String).includes('src="'+record.portrait+'"'));
 }
 assert.ok(html.includes('data-action="detail" data-id="'+hero.id+'"'));
 assert.ok(!html.includes('craft-costs'));
 assert.ok(!html.includes('src=""'));
 assert.match(html,/2026\.12\.30 UPDATE/);
 assert.match(html,/ゲーリュオーン攻略メモ/);
 assert.match(html,/href="#research" data-lab="group" data-id="叡智"/);
 assert.doesNotMatch(html,/FF13・|海中王国の特殊武具/);
 assert.match(html,/href="#equipment-archive"/);
 const archiveHtml=equipmentArchive(archive,String,decemberUpdate);
 assert.match(archiveHtml,/2026年11月[\s\S]+FF13・ベヒーモス素材の武具[\s\S]+イベント終了[\s\S]+FF13・設計図を使うイベント武具[\s\S]+2026年10月[\s\S]+海中王国の特殊武具/);
 assert.doesNotMatch(archiveHtml,/新たな歳の黎明の武具|ゲーリュオーンのレイド武具|聖夜イベント武具/);
 assert.ok(!archiveHtml.includes('craft-costs'));
 const archived=Object.fromEntries(archive.map(group=>[group.key,group]));
 assert.match(equipmentSeriesItems(archived.blueprint,String),/data-id="equipment-pc-50701"/);
 assert.match(craftingTables(archived.blueprint,String),/専用ショップでコインと交換/);
 assert.match(craftingTables(archived.sea,String),/選べるBOX換算/);
 const next=equipmentUpdates([...records,{id:'new-equipment',kind:'equipment',releaseDate:'2026-12-20'}],decemberUpdate).recent;
 assert.deepEqual(next.map(s=>s.key),['new-year','release-2026-12-20','geryon','christmas']);
 assert.deepEqual([50801,50802,50803].map(id=>craftingData[id].total[50173]),[68,74,60]);
});

test('Limited event equipment moves to the archive at the event end in Japan, even while exchange shops remain open',()=>{
 const records=[50901,20071,50801,50701,291].map(id=>({id:'equipment-pc-'+id,kind:'equipment'}));
 const updates=now=>equipmentUpdates(records,Date.parse(now));
 const keys=now=>updates(now).recent.map(group=>group.key);
 assert.ok(keys('2026-11-30T23:59:59+09:00').includes('blueprint'));
 assert.ok(keys('2026-11-30T23:59:59+09:00').includes('behemoth'));
 assert.ok(!keys('2026-12-01T00:00:00+09:00').some(key=>['blueprint','behemoth'].includes(key)));
 assert.deepEqual(updates('2026-12-01T00:00:00+09:00').archive.map(group=>group.key),['behemoth','blueprint']);
 assert.deepEqual(keys('2026-12-31T14:59:59+09:00'),['new-year','geryon','christmas']);
 assert.deepEqual(keys('2026-12-31T15:00:00+09:00'),['new-year','geryon']);
 assert.equal(updates('2026-12-31T15:00:00+09:00').archive[0].key,'christmas');
 assert.deepEqual(keys('2027-01-31T14:59:59+09:00'),['new-year']);
 assert.deepEqual(keys('2027-01-31T15:00:00+09:00'),[]);
 assert.deepEqual(updates('2027-01-31T15:00:00+09:00').archive.map(group=>group.key),['new-year','geryon','christmas','behemoth','blueprint']);
 assert.match(equipmentRoadmap([],String),/href="#equipment-archive"/);
});

test('The equipment window uses a calendar month in Japan and preserves the latest long-running collection',()=>{
 const records=['2027-03-01','2027-02-28','2027-02-27'].map(releaseDate=>({id:releaseDate,kind:'equipment',releaseDate}));
 const keys=now=>equipmentUpdates(records,Date.parse(now)).recent.map(group=>group.releaseDate);
 assert.deepEqual(keys('2027-03-31T00:00:00+09:00'),['2027-03-01','2027-02-28']);
 assert.deepEqual(keys('2027-04-01T00:00:00+09:00'),['2027-03-01']);
 assert.deepEqual(keys('2027-05-01T00:00:00+09:00'),['2027-03-01']);
 assert.deepEqual(equipmentUpdates(records,Date.parse('2027-04-01T00:00:00+09:00')).archive.map(group=>group.releaseDate),['2027-02-28','2027-02-27']);
});

test('New Year gear displays its timed release, exact G6 abilities and blueprint exchange costs',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data/game-masters.json',import.meta.url)));
 const ids=[50901,50902,50903],profiles=[[254.25,59.63,16.88],[127.13,59.63,84.38],[150.75,52.88,37.13]];
 const records=ids.map(id=>({id:'equipment-pc-'+id,kind:'equipment',...data.equipment['equipment-pc-'+id]}));
 for(const [i,record] of records.entries()){
  assert.equal(record.releaseAt,'2026-12-31T15:00:00+09:00');
  assert.deepEqual(record.unlockGrades,[1,5,null]);
  assert.deepEqual(record.mainAbilities.map(ability=>ability.values[5]),profiles[i]);
 }
 assert.deepEqual(ids.map(id=>craftingData[id].total[50183]),[74,74,50]);
 const tables=craftingTables(equipmentUpdates(records,decemberUpdate).recent[0],String);
 assert.match(tables,/設計図1枚につきコイン1,000枚/);
 assert.match(tables,/迎春破魔弓<\/th><td>74<\/td>/);
 assert.match(tables,/開運ネックレス<\/th><td>50<\/td>/);
 assert.ok(fs.existsSync(new URL('../public/assets/game/material-thumbnail-00226.png',import.meta.url)));
});
test('Dashboard counts owned copies, researched nodes and actionable skill goals without seeding progress',()=>{
 const records=[{id:'a',kind:'characters'},{id:'b',kind:'characters'},{id:'c',kind:'characters'},{id:'g',kind:'equipment'},{id:'h',kind:'equipment'},{id:'i',kind:'equipment'}];
 const nodes=[{id:'r1',documentedMax:5},{id:'r2',documentedMax:10},{id:'r3',documentedMax:1}];
 const state={progress:{a:{owned:true,skills:{charge:1},targetSkills:{charge:2}},b:{owned:true,skills:{charge:3},targetSkills:{charge:3}},c:{owned:false,targetSkills:{charge:7}},g:{owned:false,instances:[{id:'1'},{id:'2'}]},h:{owned:true,level:5},i:{owned:true,instances:[]}},memoryInventory:{m:[{id:'1'},{id:'2'}]},research:{r1:5,r2:3,unknown:99},researchPlan:{targetId:'r2',targetLevel:9},buildingProgress:{'building-1':[18]}};
 const before=structuredClone(state),s=dashboardSummary(records,state,nodes);
 assert.equal(s.owned.length,2);assert.deepEqual(s.training.map(r=>r.id),['a']);assert.equal(s.equipment,3);assert.equal(s.memories,2);assert.equal(s.completed,1);assert.equal(s.researched,2);assert.equal(s.castle,18);assert.equal(s.plan.id,'r2');assert.deepEqual(state,before);
 const empty=dashboardSummary(records,{},nodes);assert.equal(empty.equipment,0);assert.equal(empty.memories,0);assert.equal(empty.plan,undefined);assert.equal(empty.castle,0);
});
