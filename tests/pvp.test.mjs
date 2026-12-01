import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluatePvp, pvpContext, pvpItemChoices, pvpMemoryOptions, rankPvpItems, rankPvpSeconds} from '../public/pvp-model.js';
import {TERRITORY_COMBAT} from '../public/territory-combat-data.js';
import {effectWeight} from '../public/loadout-model.js';
import {validateParties, validatePartySettings} from '../public/party-model.js';
import {createLoadoutUI} from '../public/loadout-ui.js';

const effect=(name,value)=>({name,unit:'%',value});
const hero=(id,troop,element,attack=0)=>({
 id:'hero-'+id, masterId:id, name:'エンバース'+id, kind:'characters', troop, element,
 skills:{trigger1:{name:'効果',effects:attack?[{...effect('対部隊攻撃力',attack),values:[attack]}]:[]},trigger2:{effects:[]},trigger3:{effects:[]}},
});
const main=hero(2,'歩兵','火');
const context=pvpContext(main,{troop:'auto',enemyTroop:'騎兵',enemyElement:'風',attackType:'normal',chargeEffects:'off'});
const empty={context,base:{mode:'none'},heroes:[{record:main}],state:{progress:{}}};

test('PvP includes enemy troop, own troop and leader predicates while leaving monster-specific effects to monster battles',()=>{
 const matching=['攻撃力','部隊時攻撃力','対部隊攻撃力','歩兵攻撃力','歩兵単兵種編成時攻撃力','火属性リーダー攻撃力','対騎兵攻撃力','対騎兵単兵種編成攻撃力','通常攻撃攻撃力'];
 for (const name of matching) assert.equal(effectWeight(name,context),1,name);
 for (const name of ['対魔獣攻撃力','対悪魔攻撃力','対フィールドボス攻撃力','対歩兵攻撃力','集結部隊時攻撃力','対拠点攻撃力','反撃攻撃力','水属性リーダー攻撃力']) {
  assert.equal(effectWeight(name,{...context,race:'悪魔'}),0,name);
 }
 assert.equal(effectWeight('対騎兵攻撃力',{...context,enemyTroop:''}),0);
 assert.equal(effectWeight('対魔獣攻撃力',{...context,battle:'fieldBoss'}),1);
});

test('PvP uses the game troop and element affinity columns and caps combined outgoing damage',()=>{
 const skills={...main.skills,charge:{name:'チャージ',effects:[
  {name:'与ダメージ',unit:'%',values:[40]},
  {name:'与ダメージ 効果時間',unit:'秒',values:[10]},
 ]}};
 const r=evaluatePvp({...empty,context:{...context,chargeEffects:'active'},heroes:[{record:{...main,skills},levels:{charge:1}}],memories:[{record:{
  id:'m',name:'メモリ',mainEffects:[effect('対部隊攻撃力',50),effect('対部隊与ダメージ',190),effect('対魔獣与ダメージ',90),effect('反撃時与ダメージ',90)],
 }}]});
 assert.equal(r.result.total,50);
 assert.equal(r.result.damageBonus,190);
 assert.equal(r.damage,200);
 assert.equal(r.factors.elementAffinity,1.15);
 assert.equal(r.factors.troopAffinity,1.2);
 assert.equal(r.score,621);
 assert.equal(r.unknown,0);
});

test('Secondary candidates are reevaluated in context and can sort by formation or score',()=>{
 const similar={record:hero(3,'歩兵','火'),heroLevel:40};
 const attacker={record:hero(8,'弓兵','水',50),heroLevel:40,levels:{trigger1:1}};
 const options=[{record:main},similar,attacker];
 const byBonus=rankPvpSeconds(options,empty,'bonus');
 const byScore=rankPvpSeconds(options,empty,'score');
 assert.deepEqual(byBonus.map(x=>x.record.id),[similar.record.id,attacker.record.id]);
 assert.equal(byBonus[0].bonus.total,23);
 assert.equal(byScore[0].record.id,attacker.record.id);
 const chosen=evaluatePvp({...empty,heroes:[empty.heroes[0],attacker]});
 assert.equal(byScore[0].score,chosen.score);
 assert.equal(TERRITORY_COMBAT.heroes[85].birthplace,7);
});

test('Owned gear ranking includes only the registered copy and catalogue ranking uses grade main effects',()=>{
 const gear=[
  {id:'strong-main',name:'メイン効果大',kind:'equipment',mainAbilities:[{name:'対部隊攻撃力',unit:'%',values:[12,15,17,19,21,24]}]},
  {id:'strong-sub',name:'登録サブ大',kind:'equipment',mainAbilities:[{name:'歩兵攻撃力',unit:'%',values:[1,2,3,4,5,6]}]},
 ];
 const progress=Object.fromEntries(gear.map((r,i)=>[r.id,{instances:[{id:'copy',grade:6,subAbilities:[i?effect('火属性リーダー攻撃力',25):null,null,null]}]}]));
 const catalogue=pvpItemChoices(gear,[],{progress},{gearSource:'catalog',grade:6}).gear;
 const owned=pvpItemChoices(gear,[],{progress},{gearSource:'owned',grade:1}).gear;
 assert.equal(rankPvpItems(catalogue,'gear',empty)[0].key,'strong-main');
 const best=rankPvpItems(owned,'gear',{...empty,heroes:[empty.heroes[0],undefined]})[0];
 assert.equal(best.key,'strong-sub:copy');
 assert.equal(best.main.total,6);
 assert.equal(best.actual.total,31);
});

test('Memory slots use distinct names and the third slot never restricts a two-slot draft',()=>{
 const make=(key,name)=>({key,record:{id:key,name}});
 const items=[make('a1','雪'),make('a2','雪'),make('b','花'),make('c','風')];
 assert.deepEqual(pvpMemoryOptions(items,['a1','','c'],1,3).map(m=>m.key),['b']);
 assert.deepEqual(pvpMemoryOptions(items,['a1','','c'],1,2).map(m=>m.key),['b','c']);
 assert.deepEqual(pvpMemoryOptions(items,['a1','b',''],0,3).map(m=>m.key),['a1','a2','c']);
});

test('Saved PvP drafts retain separate sources, settings and exactly two or three memories',()=>{
 const settings={
  battle:'pvp',race:'悪魔',grade:6,boss:'',tab:'hero',troop:'歩兵',attackType:'normal',
  pvp:{gearSource:'owned',memorySource:'catalog',enemyTroop:'騎兵',autoTroop:true},
  heroes:['hero-2','hero-3',''],memories:['memory-1','memory-2',''],base:{mode:'auto'},
  heroSettings:{'hero-2':{levels:{trigger2:1}}},
 };
 const checked=validatePartySettings(settings);
 assert.deepEqual(checked.pvp,settings.pvp);
 assert.deepEqual(checked.heroSettings['hero-2'].levels,{trigger2:1});
 const three={...settings,thirdMemory:true,memories:['memory-1','memory-2','memory-3']};
 assert.deepEqual(validatePartySettings(three).memories,three.memories);
 assert.throws(()=>validatePartySettings({...three,thirdMemory:false}),/対人部隊/);
 assert.throws(()=>validateParties([{id:'x',mode:'loot',name:'x',updatedAt:'2026-12-01',settings,result:{total:100,unknown:0}}]));
});

test('Restoring a PvP party selects the PvP screen, its memories and its saved sources',()=>{
 globalThis.document={addEventListener(){}};
 try {
  const memoryList=[1,2,3].map(i=>({id:'memory-'+i,name:'記憶'+i,rarity:4,mainEffects:[effect('対部隊攻撃力',i)]}));
  const ui=createLoadoutUI({
   $:()=>null,esc:String,records:()=>[main],memories:()=>({records:memoryList}),
   state:()=>({profile:{id:'local'},progress:{}}),data:()=>({research:[]}),
   evidence:()=>({}),simulation:()=>({drops:[],bosses:[]}),
  },'attack');
  ui.load({
   battle:'pvp',race:'悪魔',grade:6,boss:'',tab:'hero',troop:'歩兵',attackType:'normal',
   pvp:{gearSource:'owned',memorySource:'catalog',enemyTroop:'騎兵',autoTroop:true},
   heroes:[main.id,'',''],memories:memoryList.map(m=>m.id),thirdMemory:true,base:{mode:'none'},
  });
  const page=ui.page();
  assert.match(page,/data-attack-mode="pvp" aria-pressed="true"/);
  assert.match(page,/メモリ 3<\/b><small>記憶3<\/small>/);
  assert.match(page,/data-pvp-select="gearSource">.*?value="owned" selected/);
  assert.doesNotMatch(page,/NaN/);
 } finally {
  delete globalThis.document;
 }
});
