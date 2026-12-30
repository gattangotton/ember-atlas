import {OFFICIAL_ROADMAP,roadmapDialog,openRoadmapLightbox,setRoadmapView,setRoadmapFit} from './roadmap-ui.js?v=roadmap-lightbox';
import {createCloudStore} from './cloud-store.js';
import {cloudApi,setCsrf} from './cloud-api.js';
import {createCloudRoom} from './cloud-room.js';
import {withCandidates,validateCandidateCatalog} from './sub-candidates.js';
import {createCandidateUI} from './sub-candidate-ui.js';
import {routeNewBadge,newBadge,removeExpiredNewBadges} from './whats-new.js?v=20261230-2';
import {fetchAppData,loadCommonData,lazyPageData} from './app-data.js?v=20261230';
import {sortCharactersByRelease} from './content-order.js?v=20261209';
import {equipmentUpdates,equipmentArchive,mountEquipmentRoadmap} from './equipment-roadmap.js?v=20261230-3';
import {createConsumableUI} from './consumable-ui.js';
import {validateConsumableStock} from './consumable-model.js';
import {validateResearchActivity} from './research-activity.js';
import {allianceOverview,memberExtras} from './alliance-view.js?v=memory-inventory';
import {createPartyUI} from './party-ui.js?v=20261201';
import {validateParties} from './party-model.js?v=20261201';
import {initializeSession} from './session-ui.js';
import {personalDataPage,adminPage,createTutorial} from './release-ui.js?v=roadmap-lightbox';
import {installWorkspacePolicy,workspaceRoute} from './workspace-policy.js';
import {dashboard} from './dashboard-ui.js?v=20261230-3';
import {createMemoryUI} from './memory-ui.js?v=20261227';
import {validateMemoryInventory} from './memory-model.js?v=memory-inventory';
import {withGameEquipment,seedGameResearch,seedGameBuildingEffects,gameEquipmentOverride,applyGameResearch,applyGameBuildings,withGameHero} from './game-masters.js?v=20261212';
import {gameImages} from './game-image-paths.js?v=20261230';
import {seedBaseDefinitions,withBuiltinRecord} from './builtin-base.js';
import {expandAltarBuildings} from './building-definitions.js';
import {createGatherUI} from './gather-ui.js';
import {validateBuildingProgress,validateBuildingEffects} from './building-progress.js';
import {abilityName,normalizeAbilityRecord,normalizeAbilityState} from './ability-names.js?v=20261101';
import {createCharacterEditor} from './character-editor.js?v=20261209';
import {createGrowthEditor} from './growth-editor.js';
import {createLootUI} from './loot-ui.js';
import {createLoadoutUI} from './loadout-ui.js?v=20261227';
import {equipmentDetail} from './equipment-detail.js?v=20261209';
import {createInventoryUI} from './equipment-inventory-ui.js';
import {migrateNyxValues} from './nyx-reset.js';
import {equipmentCopies,validateCopies,normalizeEquipmentProgress} from './equipment-inventory.js';
import {raidPage} from './raid-ui.js?v=20261227';
import {geryonGuide} from './geryon-guide.js?v=20261227';
import {createAbilityUI} from './ability-ui.js';
import {createResearchUI} from './research-ui.js?v=20261212';
import {validateAbilityUser,validateResearchSpecs,validatePlan} from './strategy-model.js';
import {createBuildingUI} from './building-ui.js';
import {validateBuildingRules} from './building-model.js';
import {createEquipmentUI} from './equipment-ui.js?v=20261230-3';
import {EQUIPMENT_SLOTS,validateEquipmentPatterns} from './equipment-model.js';
import {gameIcon} from './game-icons.js';
import {createFoundationUI} from './foundation-ui.js';
import {validateFoundation} from './foundation-model.js';
import {defaultCharacterFilters,matchesCharacter,characterFilterUI} from './character-filters.js';
import {createDomainUI} from './domain-ui.js?v=20261227';
import {SKILLS,skillLevels,validateResearch,validatePatterns,groupCore,coreEffects} from './mechanics.js?v=20261209';
import {STORE_KEY,KINDS,normalize,filterRecords,validateRecord,validateShare,buildShare} from './model.js?v=memory-inventory';
const $=s=>document.querySelector(s);
const isAdminWorkspace=document.documentElement.dataset.workspace==='admin';
if(!isAdminWorkspace)document.documentElement.dataset.workspace='user';
const accessSession=await initializeSession(isAdminWorkspace);
if(accessSession.guest)document.documentElement.dataset.guest="true";
let cloudStatus={text:'読み込み中…',kind:''};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',characters:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',equipment:'m14 3 7 0 0 7-12 12-7-7ZM15 6l3 3M3 21l3-3',abilities:'m13 2-9 12h7l-1 8 10-12h-7Z',progress:'M4 20V10M10 20V4M16 20v-7M22 20V7',alliance:'M12 3 3 7v6c0 5 9 9 9 9s9-4 9-9V7ZM8 12l3 3 5-5',data:'M3 4h18v16H3ZM3 9h18M8 9v11M16 9v11',search:'M21 21l-6-6M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',arrow:'M5 12h14M14 7l5 5-5 5',plus:'M12 5v14M5 12h14',star:'m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9Z',book:'M4 3h6l2 2 2-2h6v17h-6l-2 2-2-2H4ZM12 5v17',download:'M12 3v12M7 10l5 5 5-5M3 16v5h18v-5',upload:'M12 16V4M7 9l5-5 5 5M3 16v5h18v-5',check:'M5 12l4 4L20 5',close:'m6 6 12 12M6 18 18 6',diamond:'M12 2 22 12 12 22 2 12ZM12 7l5 5-5 5-5-5Z',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',list:'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',edit:'m14 4 6 6M3 21l5-1L21 7l-5-5L3 15Z'};
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]||icons.diamond}"/></svg>`;
const uid=()=>crypto.randomUUID();
const defaults=()=>({version:1,profile:{id:uid(),name:'あなた',alliance:''},progress:{},favorites:[],custom:[],overrides:{},members:[]});
let state=defaults(),catalog,records=[],sheetData=null,route='home',query='',element='',troop='',onlyOwned=false,onlyFavorite=false,page=1,view='cards',selected=[],activeSheet='エンバースリスト',sheetQuery='',sheetPage=1;
let characterFilters=defaultCharacterFilters();
let characterSort='newest';
const navigationKey='ember-atlas-navigation-v1';
let navigationOpen={};
try{const saved=JSON.parse(localStorage.getItem(navigationKey)||'{}');for(const key of ['characters','equipment'])if(typeof saved?.[key]==='boolean')navigationOpen[key]=saved[key];}catch{}
function navigationExpanded(key){return navigationOpen[key]??(key==='characters'?(route==='characters'||route==='foundation'||route==='ember-sources'):(route==='equipment'||route.startsWith('equipment-')));}

let strategyEvidence={abilities:[],specs:{}};
let memoryData={records:[],abilityNames:[]}, memoryBase={records:[],abilityNames:[]}, candidateCatalog={};
let simulationData={drops:[],bosses:[]};
let buildingData={buildings:[],resourceNames:[]};
let builtinBase={records:{}};
let gameHeroes={characters:{},extraRecords:[]};
let gameMasters={equipment:{},researchSpecs:{}};
let mechanics={additions:{},research:[],equipmentNotes:[]};
let sourceUI;
installWorkspacePolicy(isAdminWorkspace,()=>toast('共通データの編集は管理者ワークスペースで行えます。'));
const tutorial=createTutorial({modal,esc,$,cloud:!!accessSession.cloud});
const growth=createGrowthEditor({esc,records:()=>records,state:()=>state,save,toast});
const characterEditor=createCharacterEditor({esc,modal,records:()=>records,upsert,save,rebuild,render:()=>shell(),toast,growth});
const foundation=createFoundationUI({characterEditor,growth,$,esc,modal,toast,save,render:()=>shell(),records:()=>records,state:()=>state,upsert,rebuild});
const consumableUI=createConsumableUI({state:()=>state,save,esc,toast,navigate});
createCandidateUI({$,esc,modal,toast,state:()=>state,records:()=>[...records,...memoryData.records],save,rebuild,render:()=>shell()});
const memoryUI=createMemoryUI({$,esc,modal,toast,save,state:()=>state,data:()=>memoryData});
const construction=createBuildingUI({$,esc,modal,toast,save,state:()=>state,data:()=>buildingData,records:()=>records,nodes:()=>mechanics.research,evidence:()=>strategyEvidence,abilityNames:()=>strategyEvidence.abilities.map(a=>a.name)});
const simulationContext={$,esc,records:()=>records,state:()=>state,toast,data:()=>mechanics,evidence:()=>strategyEvidence,memories:()=>memoryData,simulation:()=>simulationData,buildings:()=>buildingData,saveParty:(...args)=>partyUI.saveDraft(...args)};
const lootUI=createLootUI(simulationContext);
const attackUI=createLoadoutUI(simulationContext,'attack');
const gatherUI=createGatherUI(simulationContext);
const partyUI=createPartyUI({$,esc,modal,toast,state:()=>state,save,records:()=>records,render:shell,open:p=>{({loot:lootUI,attack:attackUI,gather:gatherUI})[p.mode].load(p.settings);navigate(p.mode);if(route===p.mode)renderPage();}});
const inventory=createInventoryUI({$,esc,modal,toast,save,render:()=>shell(),records:()=>records,state:()=>state,upsert,rebuild});
const equipment=createEquipmentUI({growth,confirmGrowth:inventory.confirmGrowth,$,esc,modal,toast,save,render:()=>shell(),records:()=>records,state:()=>state,upsert,rebuild});
const researchUI=createResearchUI({$,esc,modal,toast,save,render:()=>shell(),records:()=>records,state:()=>state,data:()=>mechanics,evidence:()=>strategyEvidence});
const abilityUI=createAbilityUI({$,esc,modal,toast,save,render:()=>shell(),records:()=>records,state:()=>state,data:()=>mechanics,evidence:()=>strategyEvidence,openResearch:id=>researchUI.detail(id)});
const domain=createDomainUI({characterEditor,growth,inventorySummary:inventory.summary,confirmGrowth:inventory.confirmGrowth,$,esc,modal,toast,save,render:()=>shell(),records:()=>records,state:()=>state,data:()=>mechanics,upsert,rebuild,replaceState:v=>state=v,renderVariants:foundation.renderVariants});
let storageFailed=false;
const cloudStore=accessSession.cloud?createCloudStore({api:cloudApi,userId:accessSession.user.id,storage:localStorage,onStatus:value=>{cloudStatus=value;for(const el of document.querySelectorAll('[data-cloud-status]')){el.textContent=value.text;el.dataset.kind=value.kind;}}}):null;
const cloudRoom=accessSession.cloud?createCloudRoom({session:accessSession,esc,modal,toast}):null;
let persistedState;
async function loadPersonalState(){
 if(cloudStore){
  state=await cloudStore.load({...defaults(),profile:{id:uid(),name:accessSession.user.name,alliance:''}});
 }else{
  try{
   const saved=localStorage.getItem(STORE_KEY);
   if(saved){
    const value=JSON.parse(saved);
    if(value.version!==1||!value.profile||!Array.isArray(value.custom)||!value.progress)throw Error();
    state={...defaults(),...value};
   }
  }catch{storageFailed=true;}
 }
 persistedState=structuredClone(state);
}
function save(){try{normalizeAbilityState(state);if(cloudStore)cloudStore.queue(state);else localStorage.setItem(STORE_KEY,JSON.stringify(state));persistedState=structuredClone(state);return true;}catch(e){state=structuredClone(persistedState);if(catalog)rebuild();throw cloudStore?e:Error('端末に保存できません。バックアップを書き出してください。');}}
if(cloudStore){
 window.addEventListener('beforeunload',e=>{if(cloudStore.pending){e.preventDefault();e.returnValue='';}});
 window.addEventListener('cloud-before-logout',e=>{if(cloudStore.pending){e.preventDefault();cloudStore.flush();toast('未送信の記録があります。保存状況を確認してからログアウトしてください。');}});
 window.addEventListener('online',()=>cloudStore.flush());
 window.addEventListener('focus',()=>cloudStore.checkRemote());
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cloudStore.checkRemote();});
 document.addEventListener('click',async e=>{
  if(e.target.closest('[data-cloud-status],[data-cloud-open]'))modal('保存状況とアカウント',`<p data-cloud-status>${esc(cloudStatus.text)}</p><p>ログインID：${esc(accessSession.user.login)}。所属同盟と権限は同盟ルームで管理されます。</p><div class="cloud-sync-actions"><button data-cloud-retry>保存を再試行</button><button data-cloud-export>この端末の記録をファイルに退避</button><button data-cloud-server>サーバーの記録を読み直す</button>${localStorage.getItem(STORE_KEY)?'<button data-cloud-migrate>このブラウザーの旧記録を引き継ぐ</button>':''}</div><p class="hint">競合した場合は、まずこの端末の記録を退避してからサーバーの記録を確認してください。新しい端末からの変更を自動で上書きしません。</p><details><summary>パスワード変更</summary><form data-cloud-password class="room-admin-form"><label class="field">現在のパスワード<input name="current_password" type="password" autocomplete="current-password" required></label><label class="field">新しいパスワード（12文字以上）<input name="password" type="password" minlength="12" maxlength="72" autocomplete="new-password" required></label><button>変更する</button></form></details>`);
  try{
   if(e.target.closest('[data-cloud-retry]'))await cloudStore.flush();
   if(e.target.closest('[data-cloud-export]'))download('ember-device-record.json',{type:'ember-atlas-backup',version:1,exportedAt:new Date().toISOString(),state});
   if(e.target.closest('[data-cloud-server]')&&confirm('未送信の変更は破棄されます。必要な記録を退避済みで、サーバーの内容を読み直しますか？')){await cloudStore.useServer();location.reload();}
   if(e.target.closest('[data-cloud-migrate]')&&confirm('現在の記録を、このブラウザーに残っている旧記録で置き換えますか？')){const v=JSON.parse(localStorage.getItem(STORE_KEY));if(v?.version!==1||!v.profile||!Array.isArray(v.custom)||!v.progress)throw Error('旧記録を読み込めませんでした。');state={...defaults(),...v};save();rebuild();$('#dialog').close();shell();}
  }catch(err){toast(err.message);}
 });
 document.addEventListener('submit',async e=>{if(!e.target.matches('[data-cloud-password]'))return;e.preventDefault();e.stopImmediatePropagation();try{const result=await cloudApi('password',{data:Object.fromEntries(new FormData(e.target))});setCsrf(result.csrf);e.target.reset();toast('パスワードを変更しました。他の端末は再ログインが必要です。');}catch(err){toast(err.message);}},true);
}
function rebuild(){
 const candidates={...candidateCatalog,...state.subAbilityCandidates};
 memoryData={...memoryBase,records:memoryBase.records.map(r=>withCandidates(r,candidates))};
 seedBaseDefinitions(state,builtinBase);
 seedGameBuildingEffects(state,gameMasters);
 seedGameResearch(state,gameMasters,builtinBase.researchSpecs);
 normalizeAbilityState(state);

 const commonRecords=catalog.records.map(record=>{
  const {id}=record;
  const base=withBuiltinRecord({...record,...mechanics.additions[id]},builtinBase);
  const override={...builtinBase.recordOverrides?.[id],...state.overrides[id]};
  return {...withGameEquipment(base,gameMasters),...gameEquipmentOverride(id,override,gameMasters)};
 });
 records=[...commonRecords,...state.custom].map(record=>{
  const override=state.overrides[record.id];
  const hero=withGameHero(record,gameHeroes,override);
  const portrait=gameImages.heroes[record.id]||gameImages.equipment[record.id];
  const customPortrait=override?.commonRevision===hero.commonRevision&&override?.portrait?.startsWith('data:');
  const result=portrait&&!customPortrait?{...hero,portrait}:hero;
  return withCandidates(normalizeAbilityRecord(result),candidates);
 });
}

function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function options(items,current='',blank='すべて'){return `<option value="">${blank}</option>`+items.map(x=>`<option value="${esc(x)}" ${current===x?'selected':''}>${esc(x)}</option>`).join('');}
function navigate(r){location.hash=r;}
const labels={...Object.fromEntries(Object.entries(EQUIPMENT_SLOTS).map(([k,v])=>['equipment-'+k,v+'の装備'])),'equipment-archive':'武具更新アーカイブ','ember-sources':'攻略サイト資料',consumables:'資源・加速アイテム',memories:'メモリ',gather:'採集プランナー',loot:'素材倍化率シミュレーター',attack:'種族別攻撃力シミュレーター',raids:'レイド武具',home:'ダッシュボード',...KINDS,progress:'編成ライブラリ',alliance:'同盟ルーム',foundation:'基礎データ',research:'研究ツリー',construction:'施設建設',baseAbilities:'拠点アビリティ',sources:'元シートを調べる',data:'記録とバックアップ',guide:'使い方ガイド',admin:'管理者ホーム'};
function resetFilters(){characterFilters=defaultCharacterFilters();query='';element='';troop='';onlyOwned=false;onlyFavorite=false;page=1;selected=[];}
function header(title,sub,actions='',eyebrow='YOUR STRATEGY WORKSPACE'){return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="subtitle">${sub}</p></div><div class="actions">${actions}</div></div>`;}
function empty(title,text,action=''){return `<div class="empty">${icon('book')}<h3>${title}</h3><p>${text}</p>${action}</div>`;}
function stats(){const nums=['characters','equipment','abilities'].map(k=>k==='abilities'?groupCore(records).length:records.filter(r=>r.kind===k).length);return `<div class="stats">${['characters','equipment','abilities','progress'].map((k,i)=>`<div class="stat"><div class="stat-icon">${icon(k)}</div><div><small>${i===3?'育成中のエンバース':KINDS[k]}</small><strong>${i===3?records.filter(r=>r.kind==='characters'&&state.progress[r.id]?.owned&&isTraining(state.progress[r.id])).length:nums[i]}<span>${i===0||i===3?'人':'件'}</span></strong></div></div>`).join('')}</div>`;}
const routeScroll=new Map();
if('scrollRestoration' in history)history.scrollRestoration='manual';
function shell(top=window.scrollY){const sidebarTop=$('.sidebar')?.scrollTop||0,navTop=$('#app-navigation')?.scrollTop||0;const nav=(r,ico)=>`<a class="nav ${route===r?'active':''}" href="#${r}" ${route===r?'aria-current="page"':''}>${icon(ico||r)}${labels[r]}${routeNewBadge(r)}</a>`;
 const group=(key,children)=>{const open=navigationExpanded(key);navigationOpen[key]=open;return `<div class="nav-group"><div class="nav-group-heading">${nav(key)}<button class="nav-disclosure" data-nav-toggle="${key}" aria-expanded="${open}" aria-controls="nav-children-${key}" aria-label="${labels[key]}の下位メニューを${open?'折り畳む':'展開する'}"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button></div><div id="nav-children-${key}" ${open?'':'hidden'}>${children}</div></div>`;};
 $('#app').innerHTML=`<div class="shell"><aside class="sidebar"><a href="#home" class="brand"><span class="brand-mark">${icon('diamond')}</span><span><strong>EMBER ATLAS</strong><small>エンバーストーリア攻略ノート</small></span></a><button class="mobile-menu-toggle" type="button" data-menu-toggle aria-controls="app-navigation" aria-expanded="false">メニュー</button><nav id="app-navigation">${nav('home')}<div class="nav-label">図鑑・拠点</div>${nav('characters')}${group('equipment',equipment.menu(route))}${nav('memories','diamond')}${nav('abilities')}${nav('research','book')}${nav('construction','home')}${nav('baseAbilities','abilities')}<div class="nav-label">計算・攻略</div>${nav('raids','alliance')}${nav('loot','grid')}${nav('attack','abilities')}${nav('gather','progress')}${nav('consumables','data')}<div class="nav-label">プレイヤー</div>${nav('progress')}${accessSession.guest?'':nav('alliance')}<div class="nav-label">サポート</div>${nav('guide','book')}${nav('data')}${isAdminWorkspace?`<div class="nav-label">管理者</div>${nav('admin','data')}${nav('foundation','book')}${nav('sources','data')}`:''}</nav><div class="side-bottom"><button class="small" data-domain="accounts">プレイヤーを切り替え</button><div class="local-note">● テスト版 <span class="muted">v0.3</span><br>${cloudStore?`<button class="quiet cloud-status" data-cloud-status data-kind="${esc(cloudStatus.kind)}">${esc(cloudStatus.text)}</button>`:'<span class="hint">このブラウザーに保存</span>'}</div><button class="profile-button" data-action="profile"><span class="avatar">${esc(state.profile.name.slice(0,1))}</span><span>${esc(state.profile.name)}<small>${esc(state.profile.alliance||'同盟名を設定する')}</small></span>${icon('edit')}</button></div></aside><div class="main"><header class="topbar"><div class="breadcrumbs">ワークスペース <b>／ ${labels[route]}</b></div><div class="top-right">${accessSession.guest?'<span class="badge">閲覧モード・端末内保存</span><a class="quiet small" href="./cloud-login.html">ログイン</a>':''}${cloudStore?'<button class="quiet small" data-cloud-open>保存状況</button>':''}${isAdminWorkspace?'<a class="badge amber" href="./#home">管理者編集 · 利用者画面へ</a>':'<a class="topbar-guide" href="#guide">使い方</a>'}<button class="quiet small" data-action="profile">${esc(state.profile.name)}</button>${accessSession.enabled?'<button class="quiet small session-logout" data-session-logout>ログアウト</button>':''}</div></header>${isAdminWorkspace?'<div class="admin-mode-banner">管理者編集モード · 変更はこのブラウザーの共通データに適用されます</div>':''}<main class="workspace" id="content"></main></div></div>`;
 $('.main').insertAdjacentHTML('beforeend',`<footer class="copyright-notice" aria-label="権利表記"><p>本アプリに掲載する『エンバーストーリア』由来の画像・文章・ゲームデータ等の著作権その他の権利は、株式会社スクウェア・エニックスまたは各権利者に帰属します。</p><p class="copyright-mark">Ⓒ SQUARE ENIX</p><p>本アプリは非公式のファン向けツールであり、株式会社スクウェア・エニックスとは関係ありません。</p><a href="https://sqex.to/sTXdR" target="_blank" rel="noreferrer">公式ガイドライン</a></footer>`);
 renderPage();
 $('.sidebar').scrollTop=sidebarTop;$('#app-navigation').scrollTop=navTop;
 window.scrollTo({top,behavior:'instant'});
}
function renderHome(content){
 const {recent:weaponSeries}=equipmentUpdates(records);
 content.innerHTML=dashboard({records,state,nodes:mechanics.research,memories:memoryData.records,esc,icon,progressRow,weaponSeries});
 mountEquipmentRoadmap(content,weaponSeries,esc);
}
function renderEquipmentArchive(content){
 const now=Date.now(),{archive}=equipmentUpdates(records,now);
 content.innerHTML=header(labels['equipment-archive'],'終了したイベントや過去に追加された武具を月別に掲載。素材の入手先や交換期間は当時の情報です。',
  '<a class="button-link" href="#home">最新の更新情報へ →</a>','過去の更新情報')+equipmentArchive(archive,esc,now);
 mountEquipmentRoadmap(content,archive,esc);
}
function isTraining(p){return p?.skills?Object.keys(SKILLS).some(k=>(p.targetSkills?.[k]||0)>(p.skills[k]||0)):false;}
function progressRow(r){const p=state.progress[r.id]||{};return `<div class="progress-row">${domain.portrait(r)}<div class="grow"><b>${esc(r.name)}</b><small>${domain.summary(p,r)}</small></div><button class="small" data-action="progress-edit" data-id="${r.id}">記録する</button></div>`;}
function library(){const isEquip=route==='equipment';const all=records.filter(r=>r.kind===route);
 return header(KINDS[route]+(isEquip?'ライブラリ':'図鑑'),isEquip?'固有メイン効果、グレードごとの成長、サブアビリティの抽選候補を管理。':'初期レア度・属性・兵種・チャージ効果・育成状況から探す。',`<button data-action="record-add" class="primary">${icon('plus')} ${KINDS[route]}を追加</button>`,'DATABASE')+`<div class="toolbar"><label class="searchbox">${icon('search')}<input id="search" aria-label="名称やスキルで検索" placeholder="名称・スキル・効果を検索" value="${esc(query)}"></label>${isEquip?`<select id="troop" aria-label="装備部位で絞り込み">${options([...new Set(all.map(r=>r.slot).filter(Boolean))],troop,'すべての部位')}</select>`:`<label class="field character-sort">並び順<select id="character-sort"><option value="newest" ${characterSort==='newest'?'selected':''}>最新順（新しい順）</option><option value="oldest" ${characterSort==='oldest'?'selected':''}>実装順（古い順）</option></select></label>`}<label class="check"><input class="checkbox" type="checkbox" id="only-favorite" ${onlyFavorite?'checked':''}>お気に入り</label><button data-action="clear">条件をクリア</button></div>${isEquip?'':`<details class="ember-filter-fold"><summary>フィルタ <span data-filter-summary>${characterFilters.rarity?esc(characterFilters.rarity)+'スタート · ':''}条件を展開・折りたたみ</span></summary>${characterFilterUI(characterFilters,element,troop)}</details>`}<div id="results"></div>`;
}
function filtered(){
 const matches=filterRecords(records,{kind:route,query,element,troop,owned:onlyOwned,progress:state.progress})
  .filter(r=>(route!=='characters'||matchesCharacter(r,state.progress[r.id],characterFilters))&&(!onlyFavorite||state.favorites.includes(r.id)));
 return route==='characters'?sortCharactersByRelease(matches,characterSort):matches;
}
function renderResults(){const list=filtered();const totalPages=Math.max(1,Math.ceil(list.length/12));page=Math.min(page,totalPages);const subset=list.slice((page-1)*12,page*12);
 $('#results').innerHTML=`<div class="resultbar"><span><b>${list.length}</b> 件 ${query||element||troop||onlyOwned||onlyFavorite?'<button class="quiet small" data-action="clear">条件をクリア</button>':''}</span><div class="toggle"><button aria-label="カード表示" aria-pressed="${view==='cards'}" class="${view==='cards'?'selected':''}" data-action="view" data-view="cards">${icon('grid')}</button><button aria-label="一覧表示" aria-pressed="${view==='table'}" class="${view==='table'?'selected':''}" data-action="view" data-view="table">${icon('list')}</button></div></div>${!list.length?`<section class="panel">${empty('一致するデータがありません','検索する言葉や絞り込み条件を変えてください。')}</section>`:view==='cards'?`<div class="card-grid ${route==='characters'?'ember-grid':''}">${subset.map(recordCard).join('')}</div>`:`<div class="table-wrap"><table><thead><tr><th>比較</th><th>名称</th><th>分類</th><th>効果</th><th>詳細</th></tr></thead><tbody>${subset.map(r=>`<tr><td><input type="checkbox" class="checkbox compare-check" data-id="${r.id}" aria-label="${esc(r.name)}を比較" ${selected.includes(r.id)?'checked':''}></td><td class="row-name">${esc(r.name)}</td><td>${r.kind==='characters'?gameIcon(r.element,esc)+' '+gameIcon(r.troop,esc):esc(r.slot)}</td><td>${esc(r.ability||r.effect)} ${esc(r.maximum||'')}</td><td><button class="small" data-action="detail" data-id="${r.id}">詳細</button></td></tr>`).join('')}</tbody></table></div>`}<div class="pager"><button class="small" data-action="page" data-delta="-1" ${page===1?'disabled':''}>← 前へ</button><span>${page} / ${totalPages}</span><button class="small" data-action="page" data-delta="1" ${page===totalPages?'disabled':''}>次へ →</button></div><div id="compare-tray"></div>`;renderTray();
}
function recordCard(r){if(r.kind==='characters')return domain.card(r,{favorite:state.favorites.includes(r.id),compared:selected.includes(r.id)});const isOwned=!!state.progress[r.id]?.owned;return `<article class="record-card"><div class="card-body"><div class="record-top">${r.kind==='characters'?domain.portrait(r):''}<div><span class="stars">${r.rarity?esc(r.rarity):(r.kind==='equipment'?'EQUIPMENT':'CORE ABILITY')}</span><h3>${esc(r.name)}</h3></div><span class="element-art element-${esc(r.element||'')}">${r.element?gameIcon(r.element,esc):icon('equipment')}</span></div><div class="record-tags">${r.kind==='characters'?gameIcon(r.troop,esc)+gameIcon(r.element,esc):`<span class="badge">${esc(r.slot)}</span>`}${isOwned?'<span class="badge green">所持</span>':''}</div><div class="ability-box"><small>${r.kind==='equipment'?'素材倍化効果':'コアアビリティ'}</small><strong>${esc(r.ability||r.effect||'未登録')}${r.maximum?'　'+esc(r.maximum):''}</strong></div></div><div class="card-footer"><label class="check hint"><input type="checkbox" class="checkbox compare-check" data-id="${r.id}" aria-label="${esc(r.name)}を比較" ${selected.includes(r.id)?'checked':''}>比較</label><div class="actions"><button class="quiet small ${state.favorites.includes(r.id)?'favorite':''}" data-action="favorite" data-id="${r.id}" aria-label="${esc(r.name)}をお気に入り${state.favorites.includes(r.id)?'から解除':'に追加'}" aria-pressed="${state.favorites.includes(r.id)}">${state.favorites.includes(r.id)?'★':'☆'}</button><button class="small" data-action="detail" data-id="${r.id}">詳細を見る →</button></div></div></article>`;}
function renderTray(){const el=$('#compare-tray');if(!el)return;el.innerHTML=selected.length?`<div class="compare-bar"><span>${selected.length} / 3 件を比較に追加</span><div class="actions"><button class="quiet small" data-action="compare-clear">クリア</button><button class="small" data-action="compare" ${selected.length<2?'disabled':''}>並べて比較する →</button></div></div>`:'';}
const fields={characters:{rarity:'レア度',troop:'兵種',element:'属性',charge:'チャージスキル',active:'アクティブスキル',trigger1:'トリガー1',trigger2:'トリガー2',trigger3:'トリガー3',ability:'コアアビリティ',maximum:'コアアビ最大値',release:'入手・収録メモ',note:'補足'},equipment:{slot:'装備部位',note:'補足'},abilities:{character:'エンバース名',rarity:'レア度',troop:'兵種',element:'属性',ability:'アビリティ効果',maximum:'最大値'}};
function modal(title,body,wide=false,{preserveScroll=false}={}){const d=$('#dialog'),keep=preserveScroll&&d.open,top=keep?d.scrollTop:0,pageTop=window.scrollY,focusName=keep&&d.contains(document.activeElement)?document.activeElement.getAttribute('name'):null;if(d.open&&!keep)d.close();d.classList.toggle('wide-dialog',wide);d.innerHTML=`<div class="dialog-head"><h2>${title}</h2><button data-action="close" aria-label="閉じる">${icon('close')}</button></div>${body}`;if(!keep)d.showModal();if(focusName)[...d.querySelectorAll('[name]')].find(el=>el.getAttribute('name')===focusName)?.focus({preventScroll:true});d.scrollTop=top;if(keep)window.scrollTo({top:pageTop,behavior:'instant'});}
function details(id,grade=1,characterTab){const r=records.find(r=>r.id===id);if(!r)return;if(r.kind==='equipment'){modal('装備',equipmentDetail(r,esc,inventory.summary,grade),true);return;}if(r.kind==='characters'){modal('エンバース',domain.detail(r,characterTab),true);return;}modal(KINDS[r.kind]+'の詳細',`<div class="detail-head"><span class="element-art element-${esc(r.element||'')}">${r.element?gameIcon(r.element,esc):icon(r.kind)}</span><div><span class="stars">${esc(r.rarity||(r.kind==='equipment'?'EQUIPMENT':'CORE ABILITY'))}</span><h2>${esc(r.name)}</h2></div></div>${domain.detail(r)}<dl class="detail-grid">${Object.entries(fields[r.kind]).map(([k,label])=>`<dt>${label}</dt><dd>${['troop','element'].includes(k)?gameIcon(r[k],esc):esc(r[k]??'')||'未登録'}</dd>`).join('')}</dl>${r.training?`<div class="notice"><b>元シートの育成メモ</b><p>優先順：${esc(r.training.order)}</p>${esc(r.training.note)}<p class="hint">提供者の攻略メモです。現在の環境での推奨を保証するものではありません。</p></div>`:''}<p class="hint">${r.source?`出典：${esc(r.source.sheet)}・${r.source.row}${r.source.sheet==='プレイ動画'?'秒':'行目'}`:'この端末で追加したデータ'}${state.overrides[r.id]?' ／ ローカル編集あり':''}</p><div class="form-actions"><button data-action="record-edit" data-id="${id}">${icon('edit')} データを編集</button>${r.kind==='characters'||r.kind==='equipment'?`<button class="primary" data-action="progress-edit" data-id="${id}">${icon('progress')} 所持・育成を記録</button>`:''}</div>`);}
function compare(){const rs=selected.map(id=>records.find(r=>r.id===id)).filter(Boolean);const kind=rs[0]?.kind;if(!kind)return;modal('データを並べて比較',`<div class="table-wrap"><table><thead><tr><th>項目</th>${rs.map(r=>`<th>${esc(r.name)}</th>`).join('')}</tr></thead><tbody>${Object.entries(fields[kind]).map(([k,l])=>`<tr><th>${l}</th>${rs.map(r=>`<td>${esc(r[k]??'')||'未登録'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="hint">収録済みの共通データを表示しています。スキルの発動条件・対象も確認してください。</p>`,true);}
function progressPage(){return partyUI.page();}
function progressForm(id){if(records.find(r=>r.id===id)?.kind==='equipment'){inventory.edit(id);return;}const r=records.find(r=>r.id===id),p=state.progress[id]||{owned:false,level:0,target:0,note:''},eq=r.kind==='equipment';modal('所持・育成を記録',`<h3>${esc(r.name)}</h3><form id="progress-form" data-id="${id}"><div class="form-grid"><label class="field full check"><span><input name="owned" type="checkbox" class="checkbox" ${p.owned?'checked':''}> 所持している</span></label>${eq?`<label class="field">現在グレード<input name="level" type="number" min="0" max="6" step="1" value="${p.level}" required></label><label class="field">目標グレード<input name="target" type="number" min="0" max="6" step="1" value="${p.target}" required></label>`:`<label class="field">エンバースLv（0＝未登録）<input name="level" type="number" min="0" max="100" step="1" value="${p.level}" required></label><input type="hidden" name="target" value="${p.target}">${domain.progressFields(r,p)}`}<label class="field full">自分用メモ<textarea name="note" maxlength="1000">${esc(p.note||'')}</textarea><small>メモは同盟向け共有に含みません。</small></label></div><div class="form-actions"><button type="button" data-action="close">キャンセル</button><button class="primary">記録を保存</button></div></form>`,!eq);}
function profileForm(){modal('プレイヤー情報',`<form id="profile-form"><div class="form-grid"><label class="field full">プレイヤー名<input name="name" value="${esc(state.profile.name)}" maxlength="60" required></label><label class="field full">同盟名<input name="alliance" value="${esc(state.profile.alliance)}" maxlength="60" placeholder="同盟名を入力"></label></div><p class="hint">育成状況を書き出すと、プレイヤー名・同盟名も含まれます。</p><div class="form-actions"><button type="button" data-action="close">キャンセル</button><button class="primary">保存</button></div></form>`);}
function alliancePage(){return header('同盟ルーム','仲間の育成状況を持ち寄って、次の編成を考える。',`<button data-action="import-share">${icon('upload')} 仲間の記録を取り込む</button><button class="primary" data-action="export-share">${icon('download')} 自分の記録を書き出す</button>`,'ALLIANCE ROOM')+`<div class="actions"><button data-domain="accounts">個別プレイヤー設定・切り替え</button></div><div class="notice"><b>ファイル共有モード</b>　この版は自動同期しません。記録ファイルを同盟員と受け渡し、新しい記録を取り込んで更新します。</div><div class="split"><section class="panel"><div class="panel-head"><h2>${esc(state.profile.alliance||'あなたの同盟')}</h2><button class="small quiet" data-action="profile">名前を設定</button></div><div class="member"><span class="avatar">${esc(state.profile.name[0])}</span><div class="grow"><b>${esc(state.profile.name)}</b><p>自分の記録 ／ この端末</p></div><span class="badge green">あなた</span></div>${state.members.map(m=>`<div class="member"><span class="avatar">${esc(m.profile.name[0])}</span><div class="grow"><b>${esc(m.profile.name)}</b><p>${esc(m.profile.alliance||'同盟名未設定')}<br>書き出し：${new Date(m.exportedAt).toLocaleString('ja-JP')}</p></div><div class="actions"><button class="small" data-action="member-detail" data-id="${m.profile.id}">見る</button><button class="small quiet" data-action="member-remove" data-id="${m.profile.id}">解除</button></div></div>`).join('')||'<p class="hint">仲間の記録はまだありません。</p>'}</section><section class="panel side-feature"><div class="eyebrow">SHARE YOUR PROGRESS</div><h2>共有するのは、育成に必要な情報だけ。</h2><p>プレイヤー名、同盟名、エンバース・武具・メモリの所持状況、スキル・研究・施設を共有できます。保存編成は確認画面で選んだ場合だけ含めます。自分用メモ・メモリの呼び名・お気に入りは共有されません。</p><button data-action="export-share">${icon('download')} 共有内容を確認する</button></section></div>${allianceOverview([currentShare(true),...state.members],esc)}<section class="panel"><div class="panel-head"><h2>エンバースの育成を比較</h2><span class="hint">未登録は「—」で表示</span></div>${state.members.length?allianceTable():empty('仲間の記録を取り込んでみよう','受け取った育成状況ファイルを取り込むと、自分と仲間の所持キャラ・スキルを一覧で比較できます。',`<button data-action="import-share">${icon('upload')} 記録を取り込む</button>`)}</section>`;}
function allianceTable(){const mine=buildShare(state.profile,state.progress,records,state.research||{},state.buildingProgress||{});const people=[mine,...state.members];const ids=[...new Set(people.flatMap(p=>p.items.filter(i=>i.kind==='characters'&&i.owned).map(i=>i.id)))];return ids.length?`<div class="table-wrap"><table><thead><tr><th>エンバース</th>${people.map(p=>`<th>${esc(p.profile.name)}</th>`).join('')}</tr></thead><tbody>${ids.map(id=>`<tr><td class="row-name">${esc(records.find(r=>r.id===id)?.name||people.flatMap(p=>p.items).find(i=>i.id===id)?.name)}</td>${people.map(p=>{const i=p.items.find(i=>i.id===id);return `<td>${i?.owned?`<span class="badge green">所持</span><br>${domain.summary(i)}`:i?'未所持':'—'}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="hint">所持登録されたエンバースがありません。</p>';}
function download(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function currentShare(includeParties=false){return buildShare(state.profile,state.progress,records,state.research||{},state.buildingProgress||{},{memoryInventory:state.memoryInventory||{},...(includeParties?{savedParties:state.savedParties||[]}:{})});}
function sharePreview(){const payload=currentShare();modal('共有する内容の確認',`<p><b>${esc(state.profile.name)}</b> ／ ${esc(state.profile.alliance||'同盟名なし')}</p><p>所持状況・スキル・目標 ${payload.items.length} 件、研究 ${Object.keys(payload.research||{}).length} 件、施設 ${Object.values(payload.buildingProgress||{}).flat().filter(n=>n>0).length} 棟、メモリ ${Object.values(payload.memoryInventory||{}).reduce((n,a)=>n+a.length,0)}個を書き出します。</p><label class="check"><input type="checkbox" id="share-parties">保存編成 ${state.savedParties?.length||0}件も共有する（編成名・条件・保存時の数値を含む）</label><div class="notice">自分用メモ、メモリの呼び名、お気に入り、編集した攻略データは含まれません。記録はファイルの書き出し時点の内容です。</div><div class="form-actions"><button data-action="close">戻る</button><button class="primary" data-action="download-share">${icon('download')} ファイルを書き出す</button></div>`);}
function memberDetail(id){const m=state.members.find(m=>m.profile.id===id);if(!m)return;modal(esc(m.profile.name)+'の育成記録',`<p class="hint">${new Date(m.exportedAt).toLocaleString('ja-JP')} 時点 ／ 研究 ${Object.keys(m.research||{}).length} 件</p>${m.research?`<details><summary>研究の進捗を見る</summary>${Object.entries(m.research).map(([id,lv])=>`<p>${esc(mechanics.research.find(n=>n.id===id)?.name||id)}：Lv.${lv}</p>`).join('')}</details>`:''}<div class="table-wrap"><table><thead><tr><th>名称</th><th>所持</th><th>現在</th><th>目標</th></tr></thead><tbody>${m.items.map(i=>`<tr><td>${esc(i.name)}</td><td>${i.kind==='equipment'?equipmentCopies(i).length+'個':i.owned?'所持':'未所持'}</td><td>${i.kind==='characters'?domain.summary(i):(i.instances?i.instances.map((x,n)=>`${n+1}個目 G${x.grade||'—'}：${x.subAbilities.filter(Boolean).map(a=>esc(a.name)+' '+a.value+'%').join(' / ')||'サブ未登録'}`).join('<br>'):(i.level||'—'))}</td><td>${i.kind==='characters'?(i.targetSkills?Object.entries(SKILLS).map(([k,v])=>v.label+':'+(i.targetSkills[k]||'—')).join(' / '):'未登録'):(i.target||'—')}</td></tr>`).join('')}</tbody></table></div>${memberExtras(m,records,memoryData.records,buildingData.buildings,esc)}`,true);}
async function pickJson(callback){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;document.body.append(input);input.oncancel=()=>input.remove();input.onchange=async()=>{try{const f=input.files[0];if(!f)return;if(f.size>8e6)throw Error('ファイルは8MB以下にしてください。');await callback(JSON.parse(await f.text()));}catch(e){toast(e.message||'ファイルを読み込めませんでした。');}finally{input.remove();}};input.click();}
let pending=null;
function importShare(){pickJson(v=>{const p=validateShare(v);if(p.profile.id===state.profile.id)throw Error('自分の記録です。端末移行は「記録とバックアップ」の復元を使用してください。');const existing=state.members.find(m=>m.profile.id===p.profile.id);if(existing&&Date.parse(existing.exportedAt)>=Date.parse(p.exportedAt))throw Error('同じ日時または古い記録です。新しいファイルを取り込んでください。');pending=p;modal('仲間の記録を取り込む',`<p><b>${esc(p.profile.name)}</b> ／ ${esc(p.profile.alliance||'同盟名なし')}</p><p>${p.items.length} 件・${new Date(p.exportedAt).toLocaleString('ja-JP')} 時点</p><div class="notice">${existing?'このプレイヤーの以前の共有記録を置き換えます。':'同盟ルームに、このプレイヤーの記録を追加します。'} 自分の育成記録は変更しません。</div><div class="form-actions"><button data-action="close">キャンセル</button><button class="primary" data-action="confirm-share">取り込む</button></div>`);});}
function dataPage(){return personalDataPage({state,esc,origin:location.origin,cloud:!!cloudStore});}
function admin(){return adminPage({records,nodes:mechanics.research,memories:memoryData.records,esc});}
function recordForm(id){const r=records.find(r=>r.id===id);const kind=r?.kind||(route.startsWith('equipment-')?'equipment':route in KINDS?route:'characters');let body=`<form id="record-form" data-id="${r?.id||''}"><div class="form-grid"><label class="field">種類<select name="kind" id="record-kind" ${r?'disabled':''}>${Object.entries(KINDS).map(([k,v])=>`<option value="${k}" ${k===kind?'selected':''}>${v}</option>`).join('')}</select></label><label class="field">名称<input name="name" maxlength="100" value="${esc(r?.name||'')}" required></label><div id="record-fields" class="form-grid wide">${recordFields(kind,r)}</div></div><p class="hint">元Excelは変更しません。更新はこのブラウザーに保存します。</p><div class="form-actions"><button type="button" data-action="close">キャンセル</button><button class="primary">${r?'更新を保存':'データを追加'}</button></div></form>`;modal(r?'攻略データを編集':'攻略データを追加',body);}
function recordFields(kind,r={}){r=r||{};return Object.entries(fields[kind]).map(([k,label])=>{const items=k==='element'?['水','火','雷','風','土','光','闇']:k==='troop'?['歩兵','騎兵','弓兵','統率']:k==='rarity'?['☆5','☆4','☆3']:k==='slot'?['武器','頭部','身体','脚部','装飾']:null;return `<label class="field ${['note','effect'].includes(k)?'full':''}">${label}${items?`<select name="${k}">${options(items,r[k]||'','未登録')}</select>`:`<input name="${k}" maxlength="4000" value="${esc(r[k]||'')}">`}</label>`;}).join('');}
function importCatalog(){pickJson(v=>{if(v?.type!=='ember-atlas-catalog'||v.version!==1||!Array.isArray(v.records)||v.records.length>5000)throw Error('攻略データJSONの形式が違います。');const rs=v.records.map(validateRecord);const ids=new Set();for(const r of rs){if(!r.id)r.id='custom-'+uid();if(ids.has(r.id))throw Error('同じIDが複数含まれています。');ids.add(r.id);const old=records.find(x=>x.id===r.id);if(old&&old.kind!==r.kind)throw Error('同じIDで種類を変更することはできません。');}pending=rs;const updated=rs.filter(r=>records.some(x=>x.id===r.id)).length;modal('攻略データの取り込み確認',`<p>追加 <b>${rs.length-updated}</b> 件 ／ 更新 <b>${updated}</b> 件</p><div class="change-preview">${rs.slice(0,30).map(r=>`<p>${esc(KINDS[r.kind])}：${esc(r.name)}</p>`).join('')}</div><p class="hint">更新は同じIDのデータに反映されます。育成記録は保持されます。</p><div class="form-actions"><button data-action="close">キャンセル</button><button class="primary" data-action="confirm-catalog">取り込む</button></div>`);});}
function upsert(r){const base=catalog.records.some(x=>x.id===r.id),custom=state.custom.findIndex(x=>x.id===r.id);if(base)state.overrides[r.id]=r;else if(custom>=0)state.custom[custom]=r;else state.custom.push(r);}
function sourcesPage(){
 $('#content').innerHTML=header('元シートを調べる','研究・建設・報酬・攻略メモを、Excelのセル位置付きで参照。','','SOURCE LIBRARY')+`<div class="notice">保存されている値の参照です。Excelの図・結合セルの見た目や、入力に応じた再計算は再現していません。</div><div class="source-controls"><label class="field">シート<select id="sheet-select">${catalog.manifest.sheets.map(s=>`<option ${s.name===activeSheet?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label class="field">シート内を検索<input id="sheet-search" placeholder="名称・効果・項目名を検索" value="${esc(sheetQuery)}"></label></div><div id="sheet-results"></div>`;renderSheet();}
function renderSheet(){const rows=sheetData[activeSheet].filter(r=>normalize(Object.values(r.cells).join(' ')).includes(normalize(sheetQuery)));const pages=Math.max(1,Math.ceil(rows.length/15));sheetPage=Math.min(sheetPage,pages);$('#sheet-results').innerHTML=`<div class="resultbar"><span>${rows.length} 行</span><span>${esc(activeSheet)}</span></div>${rows.slice((sheetPage-1)*15,sheetPage*15).map(r=>`<section class="sheet-row"><h3 class="hint">${r.row} 行目</h3><div class="cell-grid">${Object.entries(r.cells).map(([c,v])=>`<div class="cell ${String(v).startsWith('#')?'error':''}"><b>${c}${r.row}</b>${esc(v)}</div>`).join('')}</div></section>`).join('')||empty('一致する行がありません','検索する言葉を変えてください。')}<div class="pager"><button data-action="sheet-page" data-delta="-1" ${sheetPage===1?'disabled':''}>← 前へ</button><span>${sheetPage} / ${pages}</span><button data-action="sheet-page" data-delta="1" ${sheetPage===pages?'disabled':''}>次へ →</button></div>`;}
function restore(){pickJson(async v=>{if(v?.type!=='ember-atlas-backup'||v.version!==1||!v.state)throw Error('バックアップファイルの形式が違います。');
 await buildingPageData.load();const s=v.state;
 validateShare({type:'ember-atlas-progress',version:1,profile:s.profile,items:[],exportedAt:v.exportedAt});
 if(!Array.isArray(s.custom)||!Array.isArray(s.members)||!Array.isArray(s.favorites)||!s.overrides||!s.progress||s.custom.length>5000||s.members.length>100)throw Error('バックアップの内容が不正です。');
 const custom=s.custom.map(validateRecord),overrides={};for(const [id,r] of Object.entries(s.overrides)){if(id!==r.id||!catalog.records.some(x=>x.id===id&&x.kind===r.kind))throw Error('編集データIDが一致しません。');overrides[id]=validateRecord(r);}
 const all=[...catalog.records.map(r=>({...r,...mechanics.additions[r.id],...overrides[r.id]})),...custom],allIds=new Set(all.map(r=>r.id));if(allIds.size!==all.length||custom.some(r=>!r.id))throw Error('データIDが重複または不足しています。');
 const progress={};for(const [id,p] of Object.entries(s.progress)){const rec=all.find(r=>r.id===id);if(!rec||!p||typeof p.owned!=='boolean'||!Number.isInteger(p.level)||!Number.isInteger(p.target)||p.level<0||p.target<0||p.level>(rec.kind==='equipment'?6:100)||p.target>(rec.kind==='equipment'?6:100)||typeof p.note!=='string'||p.note.length>1000)throw Error('育成記録が不正です。');progress[id]={...(p.instances!==undefined?{instances:validateCopies(p.instances,rec)}:{}),...(p.skills?{skills:skillLevels(p.skills)}:{}),...(p.targetSkills?{targetSkills:skillLevels(p.targetSkills)}:{}),owned:p.owned,level:p.level,target:p.target,note:p.note,updatedAt:String(p.updatedAt||'')};}
 if(s.favorites.some(id=>!allIds.has(id)))throw Error('お気に入りに未登録のIDがあります。');const members=s.members.map(validateShare);if(new Set(members.map(m=>m.profile.id)).size!==members.length)throw Error('同盟員の記録が重複しています。');const accounts=validateAccounts(s.accounts||[],all,s.profile.id);pending={version:1,subAbilityCandidates:validateCandidateCatalog(s.subAbilityCandidates||{},[...all,...memoryData.records]),consumableStock:validateConsumableStock(s.consumableStock||{}),activeResearch:validateResearchActivity(s.activeResearch,mechanics.research),savedParties:validateParties(s.savedParties||[]),memoryInventory:validateMemoryInventory(s.memoryInventory||{},memoryData.records),profile:s.profile,custom,overrides,progress:normalizeEquipmentProgress(progress,all),favorites:s.favorites,members,research:validateResearch(s.research||{}),patterns:validatePatterns(s.patterns||[]),foundations:validateFoundation(s.foundations||[]),equipmentPatterns:validateEquipmentPatterns(s.equipmentPatterns||[]),buildingProgress:validateBuildingProgress(s.buildingProgress||{}),buildingEffects:validateBuildingEffects(s.buildingEffects||{}),buildingRules:validateBuildingRules(s.buildingRules||{},buildingData.buildings),abilityUser:validateAbilityUser(s.abilityUser||{}),researchSpecs:validateResearchSpecs(s.researchSpecs||{},mechanics.research),researchPlan:s.researchPlan?validatePlan(s.researchPlan,mechanics.research):null,accounts};modal('バックアップを復元',`<p>${esc(s.profile.name)}の記録を復元します。</p><div class="notice">現在の端末の記録を置き換えます。復元前の状態も自動でバックアップファイルに書き出します。</div><div class="form-actions"><button data-action="close">キャンセル</button><button class="primary" data-action="confirm-restore">現在の記録を保存して復元</button></div>`);});}
const buildingPageData=lazyPageData(async()=>{
 const data=await fetchAppData('buildings');
 data.buildings=expandAltarBuildings(data.buildings);
 applyGameBuildings(data,gameMasters,gameImages);
 buildingData=data;
});
const simulationPageData=lazyPageData(async()=>{simulationData=await fetchAppData('game-simulation');});
const sheetPageData=lazyPageData(async()=>{sheetData=await fetchAppData('sheets');});
const emberSourcePageData=lazyPageData(async()=>{
 const {loadKamigame,createKamigameUI}=await import('./kamigame-ui.js');
 const data=await loadKamigame();
 if(data.error)throw Error(data.error);
 sourceUI=createKamigameUI({esc,modal,toast,save,data,state:()=>state});
});
const dataForRoute=new Map([
 ['construction',[buildingPageData]],
 ['gather',[buildingPageData,simulationPageData]],
 ['loot',[buildingPageData,simulationPageData]],
 ['attack',[buildingPageData,simulationPageData]],
 ['sources',[sheetPageData]],
 ['ember-sources',[emberSourcePageData]]
]);

function hasPageData(content){
 const required=dataForRoute.get(route)?.filter(entry=>!entry.ready)||[];
 if(!required.length)return true;

 const requested=route;
 content.innerHTML='<p class="loading" role="status">'+esc(labels[route])+'のデータを読み込んでいます…</p>';
 Promise.all(required.map(entry=>entry.load())).then(()=>{
  if(content.isConnected&&route===requested)renderPage();
 }).catch(error=>{
  console.error('Page data failed',requested,error);
  if(content.isConnected&&route===requested){
   content.innerHTML='<section class="panel"><p role="alert">このページのデータを読み込めませんでした。</p>'+
    '<button type="button" data-action="retry-page-data">読み込みを再試行</button></section>';
  }
 });
 return false;
}

function renderPage(){
 route=workspaceRoute(route,isAdminWorkspace);
 const content=$('#content');
 if(!hasPageData(content))return;
 if(accessSession.guest&&route==='alliance'){
  content.innerHTML='<section class="panel"><h1>同盟ルームはログイン後に利用できます</h1><p>閲覧モードでは攻略データと計算機能をご利用ください。</p><a href="./cloud-login.html">ログインへ</a></section>';
  return;
 }
 if(route==='alliance'&&cloudRoom){content.innerHTML=cloudRoom.page();return;}
 if(route==='guide'){content.innerHTML=tutorial.page();return;}
 if(route==='admin'){content.innerHTML=admin();return;}
 $('.main').dataset.scene=['home','equipment-archive','alliance','data'].includes(route)?'arca':route==='characters'?'ensemble':route==='raids'?'confrontation':['construction','baseAbilities','gather'].includes(route)?'city':['foundation','progress'].includes(route)?'embers':'battlefield';
 switch(route){
  case 'memories':content.innerHTML=memoryUI.page();break;
  case 'consumables':content.innerHTML=consumableUI.page();break;
  case 'gather':content.innerHTML=gatherUI.page();break;
  case 'loot':content.innerHTML=lootUI.page();break;
  case 'attack':content.innerHTML=attackUI.page();break;
  case 'ember-sources':content.innerHTML=sourceUI.page();break;
  case 'raids':content.innerHTML=raidPage(records,esc);break;
  case 'equipment-archive':renderEquipmentArchive(content);break;
  case 'baseAbilities':content.innerHTML=abilityUI.page();break;
  case 'construction':content.innerHTML=construction.page();break;
  case 'foundation':content.innerHTML=foundation.page();break;
  case 'abilities':content.innerHTML=domain.corePage();break;
  case 'research':content.innerHTML=researchUI.page();break;
  case 'sources':sourcesPage();break;
  case 'progress':content.innerHTML=progressPage();break;
  case 'alliance':content.innerHTML=alliancePage();break;
  case 'data':content.innerHTML=dataPage();break;
  case 'characters':content.innerHTML=library();renderResults();break;
  default:
   if(route==='equipment'||route.startsWith('equipment-'))content.innerHTML=equipment.page(route);
   else renderHome(content);
 }
}

document.addEventListener('click',e=>{const menu=e.target.closest('[data-menu-toggle]');if(menu){const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'閉じる':'メニュー';$('.sidebar').classList.toggle('menu-open',open);return;}const button=e.target.closest('[data-nav-toggle]');if(!button)return;const key=button.dataset.navToggle,open=button.getAttribute('aria-expanded')!=='true';navigationOpen[key]=open;button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',labels[key]+'の下位メニューを'+(open?'折り畳む':'展開する'));document.getElementById(button.getAttribute('aria-controls')).hidden=!open;try{localStorage.setItem(navigationKey,JSON.stringify(navigationOpen));}catch{toast('開閉状態はこの画面でのみ保持されます。');}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-character-filter]');if(!b)return;const key=b.dataset.characterFilter,value=b.dataset.value;if(key==='element')element=value;else if(key==='troop')troop=value;else if(key.startsWith('skill-'))characterFilters.skills[key.slice(6)]=value;else characterFilters[key]=value;page=1;const group=b.closest('fieldset');group.querySelectorAll('button').forEach(x=>{const active=x===b;x.setAttribute('aria-pressed',String(active));x.classList.toggle('selected',active);});renderResults();});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const id=b.dataset.id;try{switch(b.dataset.action){
 case 'retry-page-data':renderPage();break;
 case 'utility-open':$('#dialog').close();break;case 'raid-index':$('#dialog').close();break;case 'navigate':navigate(b.dataset.route);break;case 'close':$('#dialog').close();break;case 'profile':profileForm();break;
 case 'geryon-raid-guide':modal('ゲーリュオーンの攻略メモ',geryonGuide(),true);break;
 case 'official-roadmap':modal(OFFICIAL_ROADMAP.title,roadmapDialog(esc),true);break;
 case 'roadmap-image-open':openRoadmapLightbox(b);break;
 case 'roadmap-image-close':b.closest('dialog')?.close();break;
 case 'roadmap-view':setRoadmapView(b.closest('.roadmap-viewer'),b.dataset.view);break;
 case 'detail':details(id,Number(b.dataset.grade)||1,b.dataset.characterTab);break;case 'progress-edit':progressForm(id);break;case 'record-add':recordForm();break;case 'record-edit':recordForm(id);break;
 case 'reset-source-values':{
  const r=records.find(x=>x.id===id);if(!r?.siteEvidence)break;
  if(state.overrides[id]?.skills!==undefined||state.overrides[id]?.coreEffects!==undefined){
   download('ember-before-source-reset.json',{type:'ember-atlas-backup',version:1,exportedAt:new Date().toISOString(),state});
   delete state.overrides[id].skills;delete state.overrides[id].coreEffects;
  }
  save();rebuild();renderPage();details(id);toast(r.name+'のスキル・コアの手動設定を解除しました');break;
 }
 case 'favorite':state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];save();renderResults();break;
 case 'clear':resetFilters();renderPage();break;case 'view':view=b.dataset.view;renderResults();break;case 'page':page+=Number(b.dataset.delta);renderResults();break;
 case 'compare':compare();break;case 'compare-clear':selected=[];renderResults();break;
 case 'member-remove':{const m=state.members.find(m=>m.profile.id===id);if(m)modal('同盟員の共有記録を解除',`<p>${esc(m.profile.name)}の取り込み記録を外します。受け取った共有ファイルから再登録できます。</p><button data-action="confirm-member-remove" data-id="${id}">この共有記録を解除</button>`);break;}case 'confirm-member-remove':state.members=state.members.filter(m=>m.profile.id!==id);save();$('#dialog').close();shell();break;case 'export-share':sharePreview();break;case 'download-share':download('ember-progress-'+state.profile.name.replace(/[\\/:*?"<>|]/g,'_')+'.json',currentShare($('#share-parties')?.checked===true));$('#dialog').close();toast('共有ファイルを書き出しました');break;
 case 'import-share':importShare();break;case 'confirm-share':state.members=state.members.filter(m=>m.profile.id!==pending.profile.id);state.members.push(pending);save();$('#dialog').close();renderPage();toast('仲間の記録を取り込みました');break;
 case 'member-detail':memberDetail(id);break;case 'import-catalog':importCatalog();break;
 case 'confirm-catalog':pending.forEach(upsert);save();rebuild();$('#dialog').close();renderPage();toast('攻略データを更新しました');break;
 case 'export-catalog':download('ember-catalog.json',{type:'ember-atlas-catalog',version:1,records:records.map(validateRecord)});break;
 case 'export-base':download('ember-base-definitions.json',{version:1,subAbilityCandidates:validateCandidateCatalog({...candidateCatalog,...state.subAbilityCandidates}),records:records.map(r=>{const {training,note,...common}=r;return common;}),researchSpecs:state.researchSpecs||{},buildingEffects:state.buildingEffects||{},buildingRules:state.buildingRules||{},patterns:state.patterns||[],equipmentPatterns:state.equipmentPatterns||[],foundations:state.foundations||[]});break;
 case 'backup':download('ember-backup.json',{type:'ember-atlas-backup',version:1,exportedAt:new Date().toISOString(),state});break;
 case 'restore':restore();break;case 'confirm-restore':download('ember-before-restore.json',{type:'ember-atlas-backup',version:1,exportedAt:new Date().toISOString(),state});state=pending;save();rebuild();$('#dialog').close();shell();toast('バックアップを復元しました');break;
 case 'open-sheet':activeSheet=b.dataset.sheet;sheetQuery='';sheetPage=1;navigate('sources');break;
 case 'sheet-page':sheetPage+=Number(b.dataset.delta);renderSheet();break;
 }}catch(err){toast(err.message||'処理できませんでした。');}});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;page=1;renderResults();}if(e.target.id==='sheet-search'){sheetQuery=e.target.value;sheetPage=1;renderSheet();}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='roadmap-fit'){setRoadmapFit($('#roadmap-image'),t.value);return;}if(t.id==='character-sort'){characterSort=t.value;page=1;renderResults();}if(t.id==='element'){element=t.value;page=1;renderResults();}if(t.id==='troop'){troop=t.value;page=1;renderResults();}if(t.id==='only-owned'){onlyOwned=t.checked;page=1;renderResults();}if(t.id==='only-favorite'){onlyFavorite=t.checked;page=1;renderResults();}if(t.classList.contains('compare-check')){if(t.checked){if(selected.length>=3){t.checked=false;toast('比較できるのは3件までです。');return;}selected.push(t.dataset.id);}else selected=selected.filter(id=>id!==t.dataset.id);renderTray();}if(t.id==='sheet-select'){activeSheet=t.value;sheetPage=1;renderSheet();}if(t.id==='record-kind')$('#record-fields').innerHTML=recordFields(t.value);});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));try{
 if(f.id==='profile-form'){if(!d.name.trim())throw Error('プレイヤー名を入力してください。');state.profile={...state.profile,name:d.name.trim(),alliance:d.alliance.trim()};save();$('#dialog').close();shell();toast('プレイヤー情報を保存しました');}
 if(f.id==='progress-form'){const r=records.find(r=>r.id===f.dataset.id),max=r.kind==='equipment'?6:100;const level=Number(d.level),target=Number(d.target);if(!Number.isInteger(level)||!Number.isInteger(target)||level<0||target<0||level>max||target>max)throw Error('レベルの入力範囲を確認してください。');const extra=r.kind==='characters'?{skills:skillLevels(Object.fromEntries(Object.keys(SKILLS).map(k=>[k,Number(d['skill-'+k])]))),targetSkills:skillLevels(Object.fromEntries(Object.keys(SKILLS).map(k=>[k,Number(d['target-'+k])])))}:{};state.progress[r.id]={...state.progress[r.id],...extra,owned:d.owned==='on',level,target,note:d.note,updatedAt:new Date().toISOString()};save();renderPage();const savedLabel=f.querySelector('.ember-save span');if(savedLabel)savedLabel.textContent='保存しました。続けて編集できます';toast('育成記録を保存しました');}
 if(f.id==='record-form'){const old=records.find(r=>r.id===f.dataset.id);d.kind=old?.kind||d.kind;d.id=old?.id||'custom-'+uid();if(old?.kind==='characters'&&(d.ability!==old.ability||d.maximum!==old.maximum))d.coreEffects=coreEffects({...d,coreEffects:undefined});const record=validateRecord({...old,...d});if(records.some(r=>r.id!==record.id&&r.kind===record.kind&&normalize(r.name)===normalize(record.name)))throw Error('同じ種類・名称のデータがあります。既存データを編集してください。');upsert(record);save();rebuild();$('#dialog').close();renderPage();toast('攻略データを保存しました');}
 }catch(err){toast(err.message);}});
function readRoute(){
 const name=workspaceRoute(location.hash.slice(1)||(isAdminWorkspace?'admin':'home'),isAdminWorkspace);
 return Object.hasOwn(labels,name)?name:'home';
}
window.addEventListener('hashchange',()=>{if(!$('#content'))return;routeScroll.set(route,window.scrollY);$('#dialog').close();route=readRoute();resetFilters();shell(routeScroll.get(route)||0);});
window.addEventListener('storage',e=>{if(!cloudStore&&e.key===STORE_KEY&&e.newValue){try{state=JSON.parse(e.newValue);persistedState=structuredClone(state);if(catalog){rebuild();if(!$('#dialog').open)shell();}}catch{toast('別タブの変更を読み込めませんでした。');}}});
async function startApp(){
 let personalStateError;
 try{
  const [data]=await Promise.all([
   loadCommonData(),
   loadPersonalState().catch(error=>{personalStateError=error;throw error;})
  ]);
  catalog=data.catalog;
  builtinBase=data['builtin-base'];
  mechanics=data.mechanics;
  strategyEvidence=data['strategy-evidence'];
  gameMasters=data['game-masters'];
  gameHeroes=data['game-heroes'];
  memoryBase=data['game-memories'];
  candidateCatalog=validateCandidateCatalog(data['sub-candidates'].records);

  mechanics.research=mechanics.research.map(n=>({...n,name:abilityName(n.name)}));
  applyGameResearch(mechanics,gameMasters);
  strategyEvidence.specs={...strategyEvidence.specs,...gameMasters.researchSpecs};
  catalog.records.push(...gameHeroes.extraRecords,...(gameMasters.extraRecords||[]),...(mechanics.extraRecords||[]));

  state.memoryInventory??={};
  state.research??={};
  state.accounts??=[];
  state.patterns??=[];
  state.foundations??=[];
  state.equipmentPatterns??=[];
  state.buildingRules??={};
  state.abilityUser??={manual:{},extras:[]};
  state.researchSpecs??={};
  state.researchPlan??=null;
  const nyxId=Object.keys(gameHeroes.characters).find(id=>gameHeroes.characters[id].masterId===3);
  migrateNyxValues(state,nyxId,localStorage,save);
  rebuild();

  route=readRoute();
  shell();
  if(storageFailed)toast('保存データを読み込めませんでした。バックアップから復元できます。');
 }catch(error){
  console.error('App startup failed',error);
  $('#app').innerHTML='<p class="loading" role="alert"></p>';
  $('#app .loading').textContent=personalStateError
   ? personalStateError.message+' この画面を再読み込みしてください。'
   : 'データベースを読み込めませんでした。ページを再読み込みしてください。';
 }
}


function validateAccounts(accounts,all,activeId){if(!Array.isArray(accounts)||accounts.length>100)throw Error('プレイヤー情報が不正です。');const ids=new Set();return accounts.map(a=>{if(!a?.profile||a.profile.id===activeId)throw Error('プレイヤー情報が不正です。');if(ids.has(a.profile.id))throw Error('プレイヤーIDが重複しています。');ids.add(a.profile.id);validateShare({type:'ember-atlas-progress',version:1,profile:a.profile,items:[],exportedAt:new Date().toISOString()});const progress={};for(const [id,p] of Object.entries(a.progress||{})){const r=all.find(r=>r.id===id);if(!r||typeof p.note!=='string'||p.note.length>1000)throw Error('個別の育成記録が不正です。');validateShare({type:'ember-atlas-progress',version:1,profile:a.profile,exportedAt:new Date().toISOString(),items:[{id,name:r.name,kind:r.kind,...p}]});progress[id]={...(p.instances!==undefined?{instances:validateCopies(p.instances,r)}:{}),owned:p.owned,level:p.level,target:p.target,note:p.note,updatedAt:String(p.updatedAt||''),...(p.skills?{skills:skillLevels(p.skills)}:{}),...(p.targetSkills?{targetSkills:skillLevels(p.targetSkills)}:{})};}if(!Array.isArray(a.favorites)||a.favorites.some(id=>!all.some(r=>r.id===id)))throw Error('お気に入りが不正です。');return {consumableStock:validateConsumableStock(a.consumableStock||{}),activeResearch:validateResearchActivity(a.activeResearch,mechanics.research),savedParties:validateParties(a.savedParties||[]),memoryInventory:validateMemoryInventory(a.memoryInventory||{},memoryData.records),buildingProgress:validateBuildingProgress(a.buildingProgress||{}),profile:a.profile,progress:normalizeEquipmentProgress(progress,all),favorites:a.favorites,research:validateResearch(a.research||{}),abilityUser:validateAbilityUser(a.abilityUser||{}),researchPlan:a.researchPlan?validatePlan(a.researchPlan,mechanics.research):null};});}


let dialogOutsideDown=false;
const outsideDialog=e=>{const d=document.querySelector('#dialog'),r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};
document.querySelector('#dialog').addEventListener('pointerdown',e=>{dialogOutsideDown=outsideDialog(e);});
document.querySelector('#dialog').addEventListener('click',e=>{if(dialogOutsideDown&&outsideDialog(e))e.currentTarget.close();dialogOutsideDown=false;});
document.querySelector('#dialog').addEventListener('close',e=>{if(!e.currentTarget.open)e.currentTarget.querySelector('#roadmap-lightbox[open]')?.close();});

// Also expire markers on pages kept open across the fourteen-day boundary.
setInterval(()=>removeExpiredNewBadges(document),60_000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)removeExpiredNewBadges(document);});

await startApp();
