import {GATHER_DROP_MAX} from './gather-drop-data.js';
import {LOOT_SLOTS,LOOT_RACES} from './loot-model.js';
import {PVP_TROOPS} from './pvp-effects.js';
export const PARTY_MODES={loot:'素材倍化',attack:'種族別攻撃力',gather:'採集'};
const text=(s,n=160)=>typeof s==='string'&&s.length<=n;
const id=s=>text(s,80)&&/^[\w-]+$/.test(s)&&!['__proto__','prototype','constructor'].includes(s);
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
export function validatePartySettings(v,allowTerritory=true){
 if(!v||typeof v!=='object'||!['field','fieldBoss','raid','rally','pvp'].includes(v.battle)||!LOOT_RACES.includes(v.race)||!number(v.grade,1,6)||!Number.isInteger(v.grade)||!text(v.boss,80)||!['hero','gear','memory'].includes(v.tab)||!PVP_TROOPS.includes(v.troop)||!['all','normal','counter','charge','active'].includes(v.attackType))throw Error('編成の計算条件が不正です。');
 if(v.chargeEffects!==undefined&&!['off','active'].includes(v.chargeEffects))throw Error('チャージ効果の設定が不正です。');
 const list=(xs)=>{if(!Array.isArray(xs)||xs.length!==3||xs.some(x=>!text(x)))throw Error('編成の選択が不正です。');return [...xs];};
 const heroes=list(v.heroes),memories=list(v.memories);if(new Set(heroes.filter(Boolean)).size!==heroes.filter(Boolean).length||v.owned&&new Set(memories.filter(Boolean)).size!==memories.filter(Boolean).length)throw Error('同じエンバース・メモリ個体が重複しています。');
 const enemyElement=v.enemyElement??'auto',heroSort=v.heroSort??'main',partnerMatch=v.partnerMatch??'any',supportCount=v.supportCount??0,supports=v.supports??['',''];
 if(!['auto','火','水','風','土','雷','光','闇'].includes(enemyElement)||!['main','fitness'].includes(heroSort)||!['any','troop','element','both','world'].includes(partnerMatch)||![0,1,2].includes(supportCount)||!Array.isArray(supports)||supports.length!==2||supports.some(x=>!text(x)||x&&!id(x))||supports.slice(supportCount).some(Boolean))throw Error('適性・サポートの設定が不正です。');
 const selected=[...heroes,...supports].filter(Boolean);if(new Set(selected).size!==selected.length)throw Error('サポートと戦闘枠で同じエンバースは選択できません。');
 let pvp;
 if(v.battle==='pvp'){
  const p=v.pvp,source=x=>['catalog','owned'].includes(x);
  if(!heroes[0]||heroes[2]||supportCount||v.thirdHero||v.attackType==='active'||!p||!source(p.gearSource)||!source(p.memorySource)||
   !['',...PVP_TROOPS].includes(p.enemyTroop)||typeof p.autoTroop!=='boolean'||v.thirdMemory!==true&&memories[2])throw Error('対人部隊の設定が不正です。');
  pvp={gearSource:p.gearSource,memorySource:p.memorySource,enemyTroop:p.enemyTroop,autoTroop:p.autoTroop};
 }
 const gear={};for(const slot of LOOT_SLOTS){if(v.gear?.[slot]!==undefined){if(!text(v.gear[slot]))throw Error('武具の選択が不正です。');gear[slot]=v.gear[slot];}}
 const heroSettings={};
 for(const hero of heroes.filter(Boolean)){
  if(!id(hero))throw Error('エンバースIDが不正です。');
  const s=v.heroSettings?.[hero]||{},levels={},enabled={};
  for(const key of ['charge','trigger1','trigger2','trigger3']){
   const lv=s.levels?.[key];
   if(lv!==undefined||!pvp&&key!=='charge'){
    if(!Number.isInteger(lv??0)||!number(lv??0,0,7))throw Error('スキルLvが不正です。');
    levels[key]=lv??0;
   }
   if(key!=='charge'||lv!==undefined)enabled[key]=s.enabled?.[key]===true;
  }
  if(!Number.isInteger(s.stacks??0)||!number(s.stacks??0,0,6))throw Error('発動回数が不正です。');
  heroSettings[hero]={levels,enabled,stacks:s.stacks||0};
 }
 const drops={};for(const [key,value] of Object.entries(v.drops||{})){if(!/^\d+$/.test(key)||!text(value,80))throw Error('雫の選択が不正です。');drops[key]=value;}if(Object.keys(drops).length>50)throw Error('雫の件数が不正です。');
 if(!['auto','manual','none'].includes(v.base?.mode))throw Error('拠点の設定が不正です。');
 const resource=v.resource??'食料',resourceLevel=v.resourceLevel??6,droplet=v.droplet??0,objective=v.objective??'amount';
 if(!['食料','木材','金属','エーテル'].includes(resource)||![4,5,6,7].includes(resourceLevel)||!number(droplet,0,GATHER_DROP_MAX)||!['speed','amount'].includes(objective))throw Error('採集の設定が不正です。');
 const goalTarget=v.goalTarget??0,goalSub=v.goalSub??0,goalUncertain=v.goalUncertain!==false;
 if(!number(goalTarget,0,1e7)||!number(goalSub,0,1e7))throw Error('目標値・サブ能力の追加量が不正です。');
 let territory;
 if(v.territory!==undefined){
  if(!allowTerritory||v.battle!=='fieldBoss'||!v.owned)throw Error('複数部隊の設定が不正です。');
  const b=v.territory,o=b?.options;
  if(!o||![2,3].includes(o.teamCount)||!['auto','歩兵','弓兵','騎兵'].includes(o.troop)||![0,1,2].includes(o.supportCount)||o.shared!==false||!['auto','火','水','風','土','雷','光','闇'].includes(o.enemyElement)||!Array.isArray(b.teams)||b.teams.length!==o.teamCount)throw Error('複数部隊の条件が不正です。');
  const usedHeroes=new Set(),usedItems=new Set();
  const teams=b.teams.map(t=>{const settings=validatePartySettings(t.settings,false);if(settings.battle!=='fieldBoss'||!settings.owned||['race','boss','attackType'].some(k=>settings[k]!==v[k])||settings.chargeEffects!==(v.chargeEffects??'off')||settings.thirdHero!==(v.thirdHero===true)||settings.thirdMemory!==(v.thirdMemory===true)||settings.heroes.filter(Boolean).length!==(settings.thirdHero?3:2)||!Array.isArray(t.supports)||t.supports.length>o.supportCount||t.supports.some(x=>!id(x)))throw Error('複数部隊の選択が不正です。');
   if(settings.supports.some(Boolean)&&JSON.stringify(settings.supports.filter(Boolean))!==JSON.stringify(t.supports))throw Error('保存したサポートの設定が一致しません。');
   for(const h of [...settings.heroes.filter(Boolean),...t.supports]){if(usedHeroes.has(h))throw Error('部隊間でエンバースが重複しています。');usedHeroes.add(h);}
   if(!o.shared)for(const k of [...Object.values(settings.gear),...settings.memories].filter(Boolean)){if(usedItems.has(k))throw Error('部隊間で所持品が重複しています。');usedItems.add(k);}
   return {settings,supports:[...t.supports]};});
  territory={options:{teamCount:o.teamCount,troop:o.troop,supportCount:o.supportCount,shared:o.shared,enemyElement:o.enemyElement},teams};
 }
 return {goalTarget,goalSub,goalUncertain,...(territory?{territory}:{}),...(pvp?{pvp}:{}),enemyElement,heroSort,partnerMatch,supportCount,supports:[...supports],chargeEffects:v.chargeEffects??'off',battle:v.battle,race:v.race,grade:v.grade,boss:v.boss,tab:v.tab,troop:v.troop,attackType:v.attackType,owned:v.owned===true,heroes,memories,gear,heroSettings,drops,thirdHero:v.thirdHero===true,thirdMemory:v.thirdMemory===true,base:{mode:v.base.mode,...Object.fromEntries(['research','core','building','extra'].map(k=>[k,v.base[k]===true]))},resource,resourceLevel,droplet,objective,gatherItem:v.gatherItem===true};
}
export function validateParties(input=[]){if(!Array.isArray(input)||input.length>100)throw Error('保存編成は100件以内です。');const seen=new Set();return input.map(p=>{if(!p||!id(p.id)||seen.has(p.id)||!Object.hasOwn(PARTY_MODES,p.mode)||!text(p.name,80)||!p.name.trim()||!Number.isFinite(Date.parse(p.updatedAt)))throw Error('保存編成の形式が不正です。');seen.add(p.id);if(p.mode!=='attack'&&(p.settings?.territory||p.settings?.battle==='pvp'))throw Error('複数部隊と対人部隊は種族別攻撃力で保存してください。');const result=p.result||{};if(!number(result.total,-1e9,1e9)||!Number.isInteger(result.unknown)||!number(result.unknown,0,10000))throw Error('保存した計算結果が不正です。');return {id:p.id,name:p.name.trim(),mode:p.mode,updatedAt:p.updatedAt,settings:validatePartySettings(p.settings),result:{total:result.total,unknown:result.unknown}};});}
