import {sortMemories,carouselView,mountMemoryCarousel} from './memory-carousel.js?v=20261209';
import {japanDate,releaseLabel} from './content-order.js?v=20261209';
import {contentNewBadge,newBadge} from './whats-new.js?v=20261209';
import {memoryUnlocked,resizeMemoryCopies,setMemoryUnlocked} from './sub-candidates.js?v=memory-inventory';
import {MEMORY_PURPOSES,filterMemories,filterOwnedMemories,memoryEffectNames,validateMemoryInventory} from './memory-model.js?v=memory-inventory';
import {abilityName} from './ability-names.js';
import {EQUIPMENT_FILTERS} from './equipment-model.js';
import {subPicker} from './sub-ability-picker.js';

const pageSize=24;
const scopes=[
 ['all','すべてのアビリティ'],
 ['main','メインアビリティ'],
 ['sub','サブアビリティ'],
 ['subsub','サブサブアビリティ']
];
const sourceLabels={monster:'魔獣討伐',paid:'課金パック',event:'イベント',exchange:'交換所',box:'かけらBOX',pack:'パック'};
const number=n=>Number(n).toLocaleString('ja-JP',{maximumFractionDigits:4});
const emptySub=()=>({status:'unknown',name:'',unit:'%',value:null});
const ownedAbilityTypes=[
 ...Object.values(MEMORY_PURPOSES),
 {label:'防御系',pattern:/防御効率|被ダメージ/},
 {label:'経験値・報酬系',pattern:/獲得経験値|(?:メモリ|報酬)倍化率/}
];

function groupOwnedAbilities(names){
 const groups=Object.fromEntries(ownedAbilityTypes.map(({label})=>[label,[]]));
 groups['その他']=[];
 for(const name of names){
  const type=ownedAbilityTypes.find(({pattern})=>pattern.test(name));
  groups[type?.label??'その他'].push(name);
 }
 return groups;
}

export function createMemoryUI({$,esc,modal,toast,state,save,data}){
 let draft=null;
 let query='',rarity='',owned=false,acquisition='',ability='',scope='all',purpose='',page=1,sort='desc',view='owned';
 const inventory=()=>state().memoryInventory||{};
 const option=(value,label,selected)=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`;
 const art=(r,decorative=false)=>r.image
  ?`<img class="memory-art" src="${esc(r.image)}" alt="${decorative?'':esc(r.name)}" loading="lazy">`
  :'<span class="memory-art memory-placeholder" aria-hidden="true">◇</span>';
 const amount=e=>e.value==null?'未確認':number(e.value)+esc(e.unit);
 const abilityItem=e=>`<span>${esc(e.name)}</span><b>${amount(e)}</b>`;
 const effects=r=>r.mainEffectsKnown
  ?`<ul class="main-abilities">${r.mainEffects.map(e=>`<li>${abilityItem(e)}</li>`).join('')}</ul>`
  :'<p class="hint">メインアビリティは未確認です。</p>';
 const sourceBadges=r=>[...new Set((r.acquisition||[]).map(a=>a.type))]
  .map(t=>`<span class="memory-source ${t==='paid'?'paid':''}">${sourceLabels[t]||'未確認'}</span>`).join('')
  ||'<span class="memory-source">入手先未確認</span>';

 function pagination(pages){
  if(pages===1)return '';
  return `<div class="pagination"><button type="button" data-memory="prev" ${page===1?'disabled':''}>← 前へ</button><span>${page} / ${pages}</span><button type="button" data-memory="next" ${page===pages?'disabled':''}>次へ →</button></div>`;
 }

 function subCell(sub){
  if(sub.status!=='set')return `<td><span class="memory-slot-status">${sub.status==='empty'?'未解放':'未登録'}</span></td>`;
  const extra=sub.subSubAbility;
  return `<td><div class="memory-table-effect">${abilityItem(sub)}</div>${extra?`
   <div class="memory-table-subsub"><small>サブサブ</small><div class="memory-table-effect">${abilityItem(extra)}</div></div>`:''}</td>`;
 }

 function ownedResults(copies,filters,revealCopyId){
  const rows=filterOwnedMemories(sortMemories(data().records,sort),copies,filters);
  if(revealCopyId){
   const index=rows.findIndex(({copy})=>copy.id===revealCopyId);
   if(index>=0)page=Math.floor(index/pageSize)+1;
  }
  const total=Object.values(copies).reduce((n,items)=>n+items.length,0);
  const pages=Math.max(1,Math.ceil(rows.length/pageSize));
  page=Math.min(page,pages);
  const count=`<p class="memory-result-count" role="status">表示 ${rows.length}個 / 所持 ${total}個</p>`;
  const emptyMessage=total
   ?'絞り込み条件に一致する所持メモリがありません。'
   :'「所持メモリを追加」から、ゲーム内で作成したメモリを登録できます。';
  return `${count}
   <p class="hint memory-table-hint">表は左右にスクロールできます。</p>
   <div class="table-wrap memory-inventory-scroll" role="region" aria-label="所持メモリの比較" tabindex="0">
    <table class="memory-inventory-table" aria-label="所持メモリ一覧">
     <thead><tr><th scope="col">メモリ</th><th scope="col">メインアビリティ</th>${[1,2,3].map(i=>`<th scope="col">サブアビリティ ${i}</th>`).join('')}</tr></thead>
     <tbody>${rows.slice((page-1)*pageSize,page*pageSize).map(({record:r,copy,index})=>`
      <tr><th scope="row">
       <div class="memory-identity">${art(r,true)}<div>
        <strong>${esc(r.name)}</strong>
        <small>☆${r.rarity} · ${index+1}個目</small>
        ${copy.label?`<small class="memory-copy-label">${esc(copy.label)}</small>`:''}
       </div></div>
       <button type="button" class="quiet small memory-row-edit" data-memory="detail" data-id="${esc(r.id)}" data-copy-id="${esc(copy.id)}" aria-label="${esc(r.name)} ${index+1}個目を編集">編集</button>
      </th><td>${effects(r)}</td>${copy.subs.map(subCell).join('')}</tr>`).join('')||`<tr><td class="memory-inventory-empty" colspan="5"><p>${emptyMessage}</p></td></tr>`}</tbody>
    </table>
   </div>${pagination(pages)}`;
 }

 function results(revealCopyId){
  const copies=inventory(),filters={query,rarity,ability,scope,purpose};
  if(view==='owned')return ownedResults(copies,filters,revealCopyId);

  const list=sortMemories(filterMemories(data().records,copies,{...filters,owned,acquisition}),sort);
  if(view==='carousel'){
   requestAnimationFrame(()=>mountMemoryCarousel($('#memory-results')));
   return carouselView(list,esc);
  }
  const today=japanDate(),pages=Math.max(1,Math.ceil(list.length/pageSize));
  page=Math.min(page,pages);
  return `<p class="memory-result-count" role="status">${list.length}種類 ／ 所持 ${Object.values(copies).reduce((n,c)=>n+c.length,0)}個</p>
   <div class="card-grid memory-grid">${list.slice((page-1)*pageSize,page*pageSize).map(r=>{
    const n=copies[r.id]?.length||0;
    const subScopes=scope==='all'?['sub','subsub']:scope==='main'?[]:[scope];
    const matchesSub=ability&&subScopes.some(s=>memoryEffectNames(r,copies,s).includes(ability));
    return `<article class="panel memory-card"><div class="memory-identity">${art(r)}<div>
     <div class="memory-labels"><span class="stars">☆${r.rarity}</span>${sourceBadges(r)}${r.releaseDate||r.firstSeenOn?'<span class="memory-release">'+esc(releaseLabel(r,today))+'</span>':''}${contentNewBadge(r.id)}</div>
     <h3><button class="memory-open" data-memory="detail" data-id="${esc(r.id)}" aria-label="${esc(r.name)}の詳細・所持品を管理">${esc(r.name)}</button></h3>
     <small>${n?n+'個所持':'未所持'}</small></div></div>${effects(r)}
     ${matchesSub?`<small class="memory-sub-match">所持効果：${esc(ability)}</small>`:''}</article>`;
   }).join('')||'<p class="hint">一致するメモリがありません。</p>'}</div>${pagination(pages)}`;
 }

 function abilityOptions(){
  const copies=inventory(),names=new Set(ability?[ability]:[]);
  for(const r of data().records){
   if(view!=='owned'||copies[r.id]?.length)for(const name of memoryEffectNames(r,copies,scope))names.add(name);
  }
  const sorted=[...names].sort((a,b)=>a.localeCompare(b,'ja'));
  const groups=view==='owned'?groupOwnedAbilities(sorted):{...EQUIPMENT_FILTERS};
  if(view!=='owned'){
   const known=new Set(Object.values(groups).flat());
   groups['その他の固定・登録効果']=sorted.filter(name=>!known.has(name));
  }
  return option('','すべて',ability)+Object.entries(groups)
   .filter(([,labels])=>labels.length)
   .map(([group,labels])=>`<optgroup label="${esc(group)}">${labels.map(name=>option(name,name,ability)).join('')}</optgroup>`)
   .join('');
 }

 function pageView(){
  const formats=[['owned','所持一覧'],['list','図鑑'],['carousel','カルーセル']];
  const purposes=[['','すべて'],...Object.entries(MEMORY_PURPOSES).map(([id,{label}])=>[id,label])];
  return `<div class="page-heading memory-page-heading">
   <div class="memory-title-row"><h1>メモリ</h1><div class="memory-view-toggle" role="group" aria-label="メモリの表示形式">
    ${formats.map(([id,label])=>`<button type="button" data-memory="view" data-view="${id}" aria-pressed="${view===id}">${label}</button>`).join('')}
   </div></div>
   <button type="button" class="primary" data-memory="add">＋ 所持メモリを追加</button>
  </div>
  <div class="memory-purpose-filter" role="group" aria-labelledby="memory-purpose-label">
   <span id="memory-purpose-label">目的別</span>
   ${purposes.map(([id,label])=>`<button type="button" data-memory="purpose" data-purpose="${id}" aria-pressed="${purpose===id}">${label}</button>`).join('')}
  </div>
  <div class="toolbar memory-toolbar ${view==='owned'?'memory-owned-toolbar':''}">
   <label class="field">名称・アビリティ<input id="memory-query" type="search" value="${esc(query)}" placeholder="${view==='owned'?'名前、呼び名、アビリティ':'名前、アビリティ、入手先'}"></label>
   <label class="field">アビリティ<select id="memory-ability">${abilityOptions()}</select></label>
   <label class="field">効果の検索対象<select id="memory-scope">${scopes.map(([id,label])=>option(id,label,scope)).join('')}</select></label>
   <label class="field">レア度<select id="memory-rarity">${option('','すべて',rarity)}${[3,4,5].map(r=>option(String(r),'☆'+r,rarity)).join('')}</select></label>
   <label class="field">並び順<select id="memory-sort">${option('desc','実装順：新しい順',sort)}${option('asc','実装順：古い順',sort)}</select></label>
   ${view==='owned'?'':`<label class="field">入手方法<select id="memory-acquisition">${[['','すべて'],['paid','課金入手あり'],['nonpaid','イベント・討伐・交換入手あり'],['unknown','課金・イベント等の入手未確認']].map(([id,label])=>option(id,label,acquisition)).join('')}</select></label>
   <label class="check"><input type="checkbox" id="memory-owned" ${owned?'checked':''}>所持のみ</label>`}
  </div><div id="memory-results">${results()}</div>`;
 }

 function abilityFields(effect,prefix){
  return `${subPicker(prefix,effect?.name,esc)}
   <label class="field">効果値<input name="value" type="number" step="any" min="-1000000000" max="1000000000" value="${effect?.value??''}" placeholder="未確認"></label>
   <label class="field">単位<input name="unit" value="${esc(effect?.unit??'%')}" maxlength="20"></label>`;
 }

 function subRow(sub,i,id){
  const prefix=`memory-${id}-${i}`;
  return `<fieldset class="memory-sub" data-slot="${i}"><legend>サブアビリティ ${i+1}</legend>
   ${abilityFields(sub,prefix)}
   <button type="button" class="quiet small" data-memory="clear-sub">枠をクリア</button>
   <details class="memory-subsub" ${sub.subSubAbility?'open':''}><summary>サブサブアビリティ</summary>
    <div class="memory-subsub-fields">
     ${abilityFields(sub.subSubAbility,prefix+'-subsub')}
     <button type="button" class="quiet small" data-memory="clear-subsub">登録を解除</button>
    </div>
   </details>
  </fieldset>`;
 }

 function copyEditor(copy){
  const n=memoryUnlocked(copy);
  return `<div class="memory-copy">
   ${draft.adding?'':`<div class="memory-copy-heading"><h4>${draft.index+1}個目を編集</h4><div class="actions">
    <button type="button" class="quiet small" data-memory="duplicate">この個体を複製</button>
    <button type="button" class="quiet small" data-memory="remove">この個体を削除</button>
   </div></div>`}
   <label class="field">区別用の名前<input name="label" value="${esc(copy.label)}" maxlength="80" placeholder="例：食料速度用"></label>
   <fieldset class="memory-unlock"><legend>解放済みスロット</legend><div class="memory-unlock-buttons">
    ${[1,2,3].map(i=>`<button type="button" data-memory="unlock" data-count="${i}" aria-pressed="${n===i}">${i}枠</button>`).join('')}
   </div>${n===null?'<small class="hint">過去の記録では解放数が未確認です。ゲーム内の数を選んでください。</small>':''}</fieldset>
   <div class="memory-subs">${copy.subs.map((sub,i)=>n===null||i<n?subRow(sub,i,copy.id):'').join('')}</div>
   <details><summary>個体のメモ</summary><textarea name="note" maxlength="1000">${esc(copy.note)}</textarea></details>
  </div>`;
 }

 function copyWorkspace(){
  const tabs=draft.adding?'':`<div class="memory-copy-tabs" role="group" aria-label="編集する個体">
   ${draft.copies.map((c,i)=>`<button type="button" data-memory="copy" data-index="${i}" aria-pressed="${draft.index===i}">
    <b>${i+1}個目</b><span>${esc(c.label||'名前未設定')}</span><small>解放 ${memoryUnlocked(c)??'未確認'}${memoryUnlocked(c)===null?'':'枠'} · 登録 ${c.subs.filter(s=>s.status==='set').length}件</small>
   </button>`).join('')}
  </div>`;
  return `${tabs}<div id="memory-copy-editor">${draft.copies[draft.index]?copyEditor(draft.copies[draft.index]):'<p class="hint">所持数を入力すると、個体ごとの編集欄が表示されます。</p>'}</div>`;
 }

 function captureAbility(fields){
  const name=fields.querySelector(':scope > .sub-picker input, :scope > .sub-picker select').value.trim();
  const value=fields.querySelector(':scope > .field > [name=value]').value;
  const unit=fields.querySelector(':scope > .field > [name=unit]').value;
  return {name,value:value===''?null:Number(value),unit};
 }

 function capture(){
  const row=$('#memory-copy-editor .memory-copy');
  if(!row)return;
  const copy=draft.copies[draft.index];
  copy.label=row.querySelector('[name=label]').value;
  copy.note=row.querySelector('[name=note]').value;
  for(const slot of row.querySelectorAll('.memory-sub')){
   const i=Number(slot.dataset.slot);
   const effect=captureAbility(slot),extra=captureAbility(slot.querySelector('.memory-subsub-fields'));
   const hasExtra=extra.name||extra.value!==null;
   const empty=copy.subs[i].status==='empty'&&effect.value===null&&!hasExtra;
   copy.subs[i]={status:effect.name?'set':empty?'empty':'unknown',...effect,...(hasExtra?{subSubAbility:extra}:{})};
  }
 }

 function updateCopies(){
  $('#memory-copies').innerHTML=copyWorkspace();
  const count=$('#memory-inventory-form').elements.count;
  if(count)count.value=draft.copies.length;
 }

 function resize(){
  const raw=$('#memory-inventory-form').elements.count.value,n=raw===''?NaN:Number(raw);
  if(!Number.isInteger(n)||n<0||n>200)throw Error('所持数は0～200個にしてください。');
  if(n<draft.copies.length&&!window.confirm('末尾の個体記録を減らします。保存するまで確定しません。よろしいですか？'))return false;
  draft.copies=resizeMemoryCopies(draft.copies,n,()=>crypto.randomUUID());
  draft.index=Math.max(0,Math.min(draft.index,n-1));
  return true;
 }

 function saveActions(){
  return `<div class="form-actions memory-save">
   <button type="button" data-action="close">キャンセル</button>
   <button type="submit" class="primary" ${draft.adding?'disabled':''}>${draft.adding?'所持メモリを追加':'所持メモリを保存'}</button>
  </div>`;
 }

 function addOptions(term=''){
  const key=abilityName(term).toLocaleLowerCase('ja');
  const records=data().records.filter(r=>r.id===draft.id||abilityName(r.name).toLocaleLowerCase('ja').includes(key));
  records.sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  return option('',records.length?'メモリを選択':'一致するメモリがありません',draft.id)
   +records.map(r=>option(r.id,`☆${r.rarity} ${r.name}`,draft.id)).join('');
 }

 function add(){
  draft={id:'',adding:true,profileId:state().profile.id,index:0,copies:resizeMemoryCopies([],1,()=>crypto.randomUUID())};
  modal('所持メモリを追加',`<form id="memory-inventory-form">
   <div class="memory-add-fields">
    <label class="field">名前で候補を絞り込む<input type="search" id="memory-add-query" placeholder="メモリ名" autofocus></label>
    <label class="field">追加するメモリ<select id="memory-add-record" required>${addOptions()}</select></label>
   </div>
   <div id="memory-add-preview" class="memory-add-preview" hidden></div>
   <div id="memory-copies" hidden>${copyWorkspace()}</div>${saveActions()}
  </form>`,true);
 }

 function chooseMemory(id){
  const record=data().records.find(r=>r.id===id);
  draft.id=record?.id||'';
  const preview=$('#memory-add-preview');
  preview.hidden=!record;
  preview.innerHTML=record?effects(record):'';
  $('#memory-copies').hidden=!record;
  $('#memory-inventory-form button[type=submit]').disabled=!record;
 }

 function detail(id,copyId){
  const r=data().records.find(r=>r.id===id);
  if(!r)return;
  const current=inventory()[id]||[];
  const copies=structuredClone(current).map(c=>memoryUnlocked(c)===0?setMemoryUnlocked(c,1):c);
  draft={id,profileId:state().profile.id,index:Math.max(0,copies.findIndex(c=>c.id===copyId)),copies,original:JSON.stringify(current)};
  modal('メモリ',`<div class="memory-detail">
   <div class="memory-identity">${art(r)}<div><div class="memory-labels"><span class="stars">☆${r.rarity}</span>${sourceBadges(r)}</div><h2>${esc(r.name)}</h2></div></div>
   ${effects(r)}
   <details class="memory-acquisition"><summary>入手先・生成・説明を見る</summary>
    ${r.generation?`<p>かけら ${r.generation.fragments==null?'未確認':number(r.generation.fragments)}個 ／ エーテル ${r.generation.ether==null?'未確認':number(r.generation.ether)}個</p>`:''}
    ${r.acquisition?.length?`<ul>${r.acquisition.map(a=>`<li><b>${esc(a.name)}</b><p>${esc(a.detail)}</p><small>${sourceLabels[a.type]} · ${esc(a.master)}</small></li>`).join('')}</ul>`:'<p>入手先未確認</p>'}
    <p class="game-source-text">${esc(r.description||'')}</p><p class="hint">${esc(r.source)}。期間限定の販売・開催はゲーム内で確認してください。</p>
   </details><hr>
   <div class="memory-copy-heading"><h3>所持メモリ ${newBadge()}</h3><button type="button" data-admin-only data-candidate-edit="${esc(id)}" class="quiet small">スロット別候補の設定</button></div>
   <form id="memory-inventory-form" data-id="${esc(id)}">
    <div class="memory-count-row"><label class="field">所持数<input name="count" type="number" min="0" max="200" step="1" value="${draft.copies.length}" required></label>
    <button type="button" data-memory="count">所持数を反映</button></div>
    <div id="memory-copies">${copyWorkspace()}</div>${saveActions()}
   </form>
  </div>`,true);
 }

 function refresh(revealCopyId){
  const root=$('#memory-results');
  if(!root)return;
  root.innerHTML=results(revealCopyId);
  if(revealCopyId)root.querySelector(`[data-copy-id="${CSS.escape(revealCopyId)}"]`)?.focus();
 }

 document.addEventListener('input',e=>{
  if(e.target.id==='memory-add-query'){
   $('#memory-add-record').innerHTML=addOptions(e.target.value);
  }else if(e.target.id==='memory-query'){
   query=e.target.value;
   page=1;
   refresh();
  }
 });

 document.addEventListener('change',e=>{
  const field=e.target;
  switch(field.id){
   case 'memory-add-record':chooseMemory(field.value);return;
   case 'memory-sort':sort=field.value;break;
   case 'memory-rarity':rarity=field.value;break;
   case 'memory-owned':owned=field.checked;break;
   case 'memory-acquisition':acquisition=field.value;break;
   case 'memory-ability':ability=field.value;break;
   case 'memory-scope':
    scope=field.value;
    $('#memory-ability').innerHTML=abilityOptions();
    break;
   default:return;
  }
  page=1;
  refresh();
 });

 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-memory]');
  if(!button)return;
  try{
   switch(button.dataset.memory){
    case 'view':
     if(view===button.dataset.view)break;
     view=button.dataset.view;
     page=1;
     $('#content').innerHTML=pageView();
     $(`[data-memory="view"][data-view="${view}"]`).focus({preventScroll:true});
     break;
    case 'purpose':
     purpose=button.dataset.purpose;
     for(const choice of button.parentElement.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice===button));
     page=1;
     refresh();
     break;
    case 'add':add();break;
    case 'detail':detail(button.dataset.id,button.dataset.copyId);break;
    case 'prev':page--;refresh();break;
    case 'next':page++;refresh();break;
    case 'count':capture();if(resize())updateCopies();break;
    case 'copy':capture();draft.index=Number(button.dataset.index);updateCopies();break;
    case 'unlock':
     capture();
     draft.copies[draft.index]=setMemoryUnlocked(draft.copies[draft.index],Number(button.dataset.count));
     updateCopies();
     break;
    case 'clear-sub':
    case 'clear-subsub':{
     capture();
     const subs=draft.copies[draft.index].subs,i=Number(button.closest('.memory-sub').dataset.slot);
     if(button.dataset.memory==='clear-sub')subs[i]=emptySub();
     else delete subs[i].subSubAbility;
     updateCopies();
     break;
    }
    case 'remove':
     capture();
     if(!window.confirm('この個体を削除します。保存するまで確定しません。よろしいですか？'))break;
     draft.copies.splice(draft.index,1);
     draft.index=Math.max(0,Math.min(draft.index,draft.copies.length-1));
     updateCopies();
     break;
    case 'duplicate':
     capture();
     if(draft.copies.length>=200)throw Error('所持数は200個以内です。');
     draft.copies.push({...structuredClone(draft.copies[draft.index]),id:crypto.randomUUID()});
     draft.index=draft.copies.length-1;
     updateCopies();
     break;
   }
  }catch(err){toast(err.message);}
 });

 document.addEventListener('submit',e=>{
  if(e.target.id!=='memory-inventory-form')return;
  e.preventDefault();
  try{
   const {id,adding}=draft,copies=inventory(),current=copies[id]||[];
   if(state().profile.id!==draft.profileId||!adding&&draft.original!==JSON.stringify(current))throw Error('所持メモリが別の画面で更新されました。開き直して編集してください。');
   capture();
   if(!adding&&!resize())return;
   for(const [i,c] of draft.copies.entries()){
    if(c.subs.some(s=>!s.name&&s.value!==null))throw Error(`${adding?current.length+1:i+1}個目：数値を入力した枠のアビリティ名を入力してください。`);
   }
   const next=adding?[...current,draft.copies[0]]:draft.copies;
   state().memoryInventory=validateMemoryInventory({...copies,[id]:next},data().records);
   save();
   $('#dialog').close();
   const abilitySelect=$('#memory-ability');
   if(abilitySelect)abilitySelect.innerHTML=abilityOptions();
   refresh(adding?next.at(-1).id:undefined);
   toast(adding?'所持メモリを追加しました':'所持メモリを保存しました');
  }catch(error){toast(error.message);}
 });
 return {page:pageView};
}
