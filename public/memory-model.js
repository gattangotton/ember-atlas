import {abilityName} from './ability-names.js';

export const MEMORY_PURPOSES={
 gather:{label:'採集系',pattern:/採集(?:速度|量)|運搬量/},
 attack:{label:'攻撃系',pattern:/攻撃力|与ダメージ/},
 materials:{label:'素材倍化率系',pattern:/素材倍化率/},
 march:{label:'行軍速度系',pattern:/行軍速度/}
};

const text=(s,max)=>typeof s==='string'&&s.length<=max;
const validEffect=e=>e&&text(e.name,200)&&text(e.unit,20)&&(e.value===null||Number.isFinite(e.value)&&Math.abs(e.value)<=1e9);
const cleanEffect=e=>({name:e.name.trim(),unit:e.unit,value:e.value});
const normalize=s=>abilityName(s).toLocaleLowerCase('ja');

export function validateMemoryInventory(input={},records=[]){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length>1000)throw Error('メモリの所持記録の形式が不正です。');
 const known=new Set(records.map(r=>r.id)),ids=new Set(),result={};let count=0;
 for(const [id,copies] of Object.entries(input)){
  if(!known.has(id)||!Array.isArray(copies)||copies.length>200)throw Error('メモリの種類・個数を確認してください。');
  count+=copies.length;if(count>2000)throw Error('所持メモリは合計2,000個以内です。');
  result[id]=copies.map(c=>{
   if(!c||!text(c.id,80)||!/^[\w-]+$/.test(c.id)||ids.has(c.id)||!text(c.label,80)||!text(c.note,1000)||!Array.isArray(c.subs)||c.subs.length!==3)throw Error('メモリの個体ID・名前・メモを確認してください。');
   ids.add(c.id);
   const subs=c.subs.map(s=>{
    if(!validEffect(s)||!['unknown','empty','set'].includes(s.status))throw Error('サブアビリティの入力を確認してください。');
    if(s.status==='set'&&!s.name.trim())throw Error('登録するサブアビリティ名を入力してください。');
    const extra=s.subSubAbility;
    if(extra!==undefined){
     if(!validEffect(extra))throw Error('サブサブアビリティの入力を確認してください。');
     if(s.status!=='set'||!extra.name.trim())throw Error('サブアビリティ名とサブサブアビリティ名を入力してください。');
    }
    if(s.status!=='set')return {status:s.status,name:'',unit:'%',value:null};
    return {status:'set',...cleanEffect(s),...(extra?{subSubAbility:cleanEffect(extra)}:{})};
   });
   if(c.unlockedSlots!==undefined){if(!Number.isInteger(c.unlockedSlots)||c.unlockedSlots<0||c.unlockedSlots>3||subs.some((s,i)=>i>=c.unlockedSlots&&s.status!=='empty'))throw Error('解放枠とサブアビリティの状態が一致していません。');}
   return {id:c.id,label:c.label.trim(),note:c.note,subs,...(c.unlockedSlots!==undefined?{unlockedSlots:c.unlockedSlots}:{})};
  });
 }
 return result;
}
export function newMemoryCopy(id){return {id,label:'',note:'',subs:Array.from({length:3},()=>({status:'unknown',name:'',unit:'%',value:null}))};}

function effectNames(record,copies,scope){
 const names=scope==='sub'||scope==='subsub'?[]:(record.mainEffects||[]).map(e=>e.name);
 if(scope!=='main')for(const copy of copies)for(const sub of copy.subs){
  if(sub.status!=='set')continue;
  if(scope!=='subsub')names.push(sub.name);
  if(scope!=='sub'&&sub.subSubAbility)names.push(sub.subSubAbility.name);
 }
 return [...new Set(names.map(abilityName))];
}

export function memoryEffectNames(record,inventory={},scope='all'){
 return effectNames(record,inventory[record.id]||[],scope);
}

function memoryMatcher({query='',rarity='',acquisition='',ability='',scope='all',purpose=''}={}){
 const term=normalize(query),wanted=abilityName(ability);
 const pattern=Object.hasOwn(MEMORY_PURPOSES,purpose)?MEMORY_PURPOSES[purpose].pattern:null;
 return (record,copies)=>{
  if(rarity&&record.rarity!==Number(rarity))return false;
  if(acquisition==='paid'&&!record.paidAvailable||acquisition==='nonpaid'&&!record.nonPaidAvailable||acquisition==='unknown'&&(record.paidAvailable||record.nonPaidAvailable))return false;
  if(wanted||pattern){
   const names=effectNames(record,copies,scope);
   if(wanted&&!names.includes(wanted)||pattern&&!names.some(name=>pattern.test(name)))return false;
  }
  return !term||normalize([
   record.name,...(record.acquisition||[]).map(a=>a.name),...effectNames(record,copies,'all'),...copies.map(c=>c.label)
  ].join(' ')).includes(term);
 };
}

export function filterMemories(records,inventory,filters={}){
 const matches=memoryMatcher(filters);
 return records.filter(record=>{
  const copies=inventory[record.id]||[];
  return (!filters.owned||copies.length>0)&&matches(record,copies);
 });
}

export function filterOwnedMemories(records,inventory,filters={}){
 const matches=memoryMatcher(filters);
 return records.flatMap(record=>(inventory[record.id]||[]).flatMap((copy,index)=>
  matches(record,[copy])?[{record,copy,index}]:[]
 ));
}
