import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newMemoryCopy,validateMemoryInventory,filterMemories,filterOwnedMemories} from '../public/memory-model.js';
import {sharedMemories} from '../public/model.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/game-memories.json',import.meta.url)));
test('Memory common data excludes unnamed placeholders and preserves unknown fixed effects',()=>{
 assert.equal(data.records.length,95);assert.equal(new Set(data.records.map(r=>r.id)).size,95);
 assert.equal(data.records.find(r=>r.id==='memory-10001').mainEffects[0].value,20);
 const unknown=data.records.filter(r=>!r.mainEffectsKnown);assert.deepEqual(unknown.map(r=>r.name),['忘れられし者','テンプルドラゴン']);
 for(const r of data.records){assert.ok(r.name.trim());assert.equal(r.maxSubSlots,3);assert.ok(r.mainEffects.every(e=>Number.isFinite(e.value)));}
});
test('Copies of the same memory keep independent sub abilities, zero, empty and unknown slots',()=>{
 const a=newMemoryCopy('one'),b=newMemoryCopy('two');a.label='討伐用';a.subs[0]={status:'set',name:'対魔獣攻撃力',value:0,unit:'%'};b.subs[0]={status:'set',name:'採集速度',value:5.5,unit:'%'};b.subs[1].status='empty';
 const saved=validateMemoryInventory({'memory-10001':[a,b]},data.records),restored=validateMemoryInventory(JSON.parse(JSON.stringify(saved)),data.records);
 assert.deepEqual(restored,saved);assert.equal(restored['memory-10001'][0].subs[0].value,0);assert.equal(restored['memory-10001'][1].subs[0].value,5.5);assert.equal(restored['memory-10001'][1].subs[1].status,'empty');assert.equal(restored['memory-10001'][1].subs[2].status,'unknown');
 restored['memory-10001'][0].label='変更';assert.equal(saved['memory-10001'][0].label,'討伐用');
 assert.equal(filterMemories(data.records,saved,{owned:true,query:'採集速度'}).length,1);
 assert.equal(filterMemories(data.records,saved,{owned:true,rarity:'5'}).length,0);
});
test('Invalid inventory cannot overwrite a valid memory backup',()=>{
 for(const input of [null,[],{'memory-unknown':[]},{'memory-10001':[newMemoryCopy('x'),newMemoryCopy('x')]},{'memory-10001':[{...newMemoryCopy('x'),subs:[]}]},{'memory-10001':[{...newMemoryCopy('x'),label:'a'.repeat(81)}]}])assert.throws(()=>validateMemoryInventory(input,data.records));
 const c=newMemoryCopy('ok');c.subs[0]={status:'set',name:'',unit:'%',value:10};assert.throws(()=>validateMemoryInventory({'memory-10001':[c]},data.records));
 c.subs[0].name='攻撃力';c.subs[0].value=NaN;assert.throws(()=>validateMemoryInventory({'memory-10001':[c]},data.records));
 assert.deepEqual(validateMemoryInventory({},data.records),{});
});

test('Sub-sub abilities round-trip with their parent slot and shared effect values',()=>{
 const copy=newMemoryCopy('nested');
 copy.label='自分用の呼び名';
 copy.note='自分用メモ';
 copy.subs[0]={status:'set',name:'採集量',unit:'%',value:null,subSubAbility:{name:' 食料採集速度 ',unit:'%',value:0}};
 const input={'memory-10001':[copy,newMemoryCopy('legacy')]};
 const saved=validateMemoryInventory(input,data.records);
 assert.deepEqual(validateMemoryInventory(JSON.parse(JSON.stringify(saved)),data.records),saved);
 assert.deepEqual(saved['memory-10001'][0].subs[0].subSubAbility,{name:'食料採集速度',unit:'%',value:0});
 assert.deepEqual(saved['memory-10001'][1],input['memory-10001'][1]);
 const [shared]=sharedMemories(saved)['memory-10001'];
 assert.deepEqual(shared.subs,saved['memory-10001'][0].subs);
 assert.equal(shared.label,'');
 assert.equal(shared.note,'');

 for(const invalid of [
  {...copy.subs[0],status:'unknown',name:''},
  {...copy.subs[0],subSubAbility:{name:'',unit:'%',value:5}},
  {...copy.subs[0],subSubAbility:{name:'採集量',unit:'%',value:Infinity}}
 ]){
  copy.subs[0]=invalid;
  assert.throws(()=>validateMemoryInventory(input,data.records),/サブサブアビリティ/);
 }
});

test('Purpose and ability filters match the same owned copy and respect the selected effect scope',()=>{
 const record={id:'memory-test',name:'検証用',rarity:5,mainEffects:[{name:'集結部隊行軍速度'}]};
 const first=newMemoryCopy('first'),second=newMemoryCopy('second');
 first.label='素材用';
 first.subs[0]={status:'set',name:'対竜素材倍加率',unit:'%',value:3,subSubAbility:{name:'食料採取速度',unit:'%',value:2}};
 second.subs[1]={status:'set',name:'歩兵攻撃力',unit:'%',value:7};
 const inventory={[record.id]:[first,second]};
 const filter=filters=>filterOwnedMemories([record],inventory,filters).map(({copy,index})=>[copy.id,index]);
 assert.deepEqual(filter({purpose:'materials',query:'素材用'}),[['first',0]]);
 assert.deepEqual(filter({purpose:'gather',scope:'subsub',ability:'食料採集速度'}),[['first',0]]);
 assert.deepEqual(filter({purpose:'gather',scope:'sub'}),[]);
 assert.deepEqual(filter({purpose:'attack'}),[['second',1]]);
 assert.deepEqual(filter({purpose:'march',scope:'main'}),[['first',0],['second',1]]);
 assert.deepEqual(filter({purpose:'materials',ability:'歩兵攻撃力'}),[]);
 assert.deepEqual(filterMemories([record],inventory,{purpose:'gather',scope:'subsub'}),[record]);
});
