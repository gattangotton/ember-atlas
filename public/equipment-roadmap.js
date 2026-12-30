import {japanDate,releaseLabel} from './content-order.js?v=20261209';

const series=[
 {
  key:'new-year',
  title:'新たな歳の黎明の武具',
  releaseDate:'2026-12-31',
  ids:[50901,50902,50903],
  eventEndsAt:'2027-01-31T15:00:00+09:00',
  date:'イベント：2027/1/31 14:59まで · 専用ショップ：2027/2/7 14:59まで（JST）',
  materials:[[226,'設計図・新たな歳の黎明']],
  note:'ブリュンヒルド[賀正]コインで設計図を交換し、鍛冶屋で製作・強化します。',
  source:'ゲーム内お知らせ1022「新たな歳の黎明」／ Equipment 50901～50903、Material 50183、ShopItem 72001'
 },
 {
  key:'geryon',
  title:'ゲーリュオーンのレイド武具',
  releaseDate:'2026-12-19',
  ids:[20071,20072,20073,20074],
  materials:[[193,'ゲーリュオーンの爪'],[194,'ゲーリュオーンの肩甲'],[195,'ゲーリュオーンの翼'],[196,'ゲーリュオーンの尾羽']],
  note:'各武具はG5でサブアビリティの2枠目、G6で3枠目が解放されます。',
  source:'PC版ゲーム設定 ／ Equipment 20071～20074、MaterialGuide 20131～20134、Consumable 16033～16038、Event 6007・6009・6011、ShopPack 14441 ／ ゲーム内お知らせ1006'
 },
 {
  key:'christmas',
  title:'聖夜イベント武具',
  releaseDate:'2026-11-30',
  ids:[50801,50802,50803],
  eventEndsAt:'2026-12-31T15:00:00+09:00',
  date:'イベント：2026/12/31 14:59まで · 専用ショップ：2027/1/7 14:59まで（JST）',
  materials:[[221,'設計図・手のひらに溶ける銀花']],
  note:'専用ショップで設計図を入手し、鍛冶屋で製作・強化します。',
  source:'ゲーム内お知らせ「手のひらに溶ける銀花」／Equipment 50801～50803'
 },
 {
  key:'behemoth',
  title:'FF13・ベヒーモス素材の武具',
  releaseDate:'2026-11-01',
  ids:[291,292,293,294,295],
  eventEndsAt:'2026-12-01T00:00:00+09:00',
  date:'討伐期間：2026/11/1～11/30 23:59 JST',
  materials:[[218,'ベヒーモスの爪'],[220,'ベヒーモスの尻尾'],[219,'ベヒーモスの角'],[217,'ベヒーモスの触角']],
  note:'討伐ではベヒーモスのメモリのかけらも獲得できます。コラボ期間中は固有素材のドロップ率が通常の集結魔獣より上昇します。',
  source:'ゲーム内お知らせ「ファイナルファンタジーXIIIとのコラボ開催！」（11/1）'
 },
 {
  key:'blueprint',
  title:'FF13・設計図を使うイベント武具',
  releaseDate:'2026-11-01',
  ids:[50701,50702,50703],
  eventEndsAt:'2026-12-01T00:00:00+09:00',
  date:'チャレンジ：11/30まで · 専用ショップ：12/7 23:59 JSTまで（2026年）',
  materials:[[216,'設計図・運命を乗り越える剣閃']],
  note:'オメガウェポンはUNIQUE装備。製作・所持できるのは1個までで、分解できません。コイン報酬はライトニングのコア効果などにより増加します。',
  source:'ゲーム内スペシャルクエストの遊び方「運命を乗り越える剣閃」／Announcement 32'
 },
 {
  key:'sea',
  title:'海中王国の特殊武具',
  releaseDate:'2026-10-30',
  ids:[40011,40012,40013,40014,40015],
  date:'常設',
  materials:[[115,'海中王国の布'],[116,'海中王国の珊瑚'],[117,'海中王国の貝殻'],[118,'海中王国の宝珠']],
  note:'選べる海中王国素材BOXは所持している通貨のショップで交換できます。各武具はG6でサブアビリティの3枠目が解放されます。',
  source:'ゲーム内お知らせ「新装備『海中王国装備』とレギュラーパックの追加およびショップ更新」／Consumable 15005'
 }
];

const releaseDay=group=>group.releaseDate||group.firstSeenOn;
const eventEnded=(group,now)=>Boolean(group.eventEndsAt&&now>=Date.parse(group.eventEndsAt));

function previousMonthDate(today) {
 const [year,month,day]=today.split('-').map(Number);
 const previousMonthEnd=new Date(Date.UTC(year,month-1,0));
 previousMonthEnd.setUTCDate(Math.min(day,previousMonthEnd.getUTCDate()));
 return previousMonthEnd.toISOString().slice(0,10);
}

export function equipmentUpdates(records,now=Date.now()) {
 const byId=new Map(records.filter(r=>r.kind==='equipment').map(r=>[r.id,r]));
 const configured=series.map(group=>({
  ...group,
  records:group.ids.map(id=>byId.get('equipment-pc-'+id)).filter(Boolean)
 })).filter(group=>group.records.length);
 const claimed=new Set(configured.flatMap(group=>group.records.map(r=>r.id)));
 const other=new Map();
 for(const record of byId.values()) {
  const date=record.releaseDate||record.firstSeenOn;
  if(!date||claimed.has(record.id))continue;
  const key=(record.releaseDate?'release-':'added-')+date;
  if(!other.has(key))other.set(key,{
   key,title:record.releaseDate?date+'の追加武具':date+'に収録した武具',
   releaseDate:record.releaseDate,firstSeenOn:record.firstSeenOn,records:[]
  });
  other.get(key).records.push(record);
 }
 const groups=[...configured,...other.values()].sort((a,b)=>releaseDay(b).localeCompare(releaseDay(a)));
 const recent=[],archive=[];
 if(!groups.length)return {recent,archive};
 const latestDate=releaseDay(groups[0]);
 const today=japanDate(now),cutoff=previousMonthDate(today);
 for(const group of groups) {
  const date=releaseDay(group);
  if(!eventEnded(group,now)&&(date===latestDate||(date>=cutoff&&date<=today)))recent.push(group);
  else if(date<=today)archive.push(group);
 }
 return {recent,archive};
}

function artwork(record,esc) {
 return record.portrait?'<img src="'+esc(record.portrait)+'" alt="" loading="lazy">':'<span class="craft-gear-placeholder" aria-hidden="true">◇</span>';
}

function equipmentSeriesRows(groups,esc,now) {
 const today=japanDate(now);
 return groups.map(group=>{
  const status=releaseLabel({...group,releaseAt:group.records[0]?.releaseAt},today,now);
  const metadata=[status,eventEnded(group,now)?'イベント終了':'',group.date].filter(Boolean).join(' · ');
  return '<details class="craft-series" data-craft-series="'+esc(group.key)+'"><summary>'+
   artwork(group.records[0],esc)+'<span><strong>'+esc(group.title)+'</strong><small>'+esc(metadata)+'</small></span>'+
   '<b>'+group.records.length+'種 <span aria-hidden="true">＋</span></b></summary>'+
   '<div class="craft-series-body"></div></details>';
 }).join('');
}

export function equipmentRoadmap(groups,esc,now=Date.now()) {
 return '<div class="equipment-roadmap"><div class="equipment-roadmap-heading"><h3>最新・直近1か月の追加武具</h3>'+
  '<a class="button-link" href="#equipment-archive">武具更新アーカイブへ <span aria-hidden="true">→</span></a></div>'+
  equipmentSeriesRows(groups,esc,now)+'</div>';
}

export function equipmentArchive(groups,esc,now=Date.now()) {
 if(!groups.length)return '<p class="panel">アーカイブに掲載された武具記事はありません。</p>';
 const byMonth=new Map();
 for(const group of groups) {
  const month=releaseDay(group).slice(0,7);
  if(!byMonth.has(month))byMonth.set(month,[]);
  byMonth.get(month).push(group);
 }
 return '<div class="equipment-archive">'+[...byMonth].map(([month,entries])=>{
  const [year,monthNumber]=month.split('-').map(Number);
  return '<section class="equipment-archive-month"><h2>'+esc(year+'年'+monthNumber+'月')+'</h2>'+
   equipmentSeriesRows(entries,esc,now)+'</section>';
 }).join('')+'</div>';
}

export function equipmentSeriesItems(group,esc) {
 return '<div class="craft-gear-list">'+group.records.map(record=>
  '<button type="button" data-action="detail" data-id="'+esc(record.id)+'">'+artwork(record,esc)+
  '<span><small>'+esc(record.slot)+'</small><b>'+esc(record.name)+'</b></span></button>'
 ).join('')+'</div>';
}

export function mountEquipmentRoadmap(root,groups,esc) {
 const byKey=new Map(groups.map(group=>[group.key,group]));
 for(const disclosure of root.querySelectorAll('[data-craft-series]')) {
  const group=byKey.get(disclosure.dataset.craftSeries);
  const body=disclosure.querySelector('.craft-series-body');
  let initialized=false,loading=false,loaded=false;
  disclosure.addEventListener('toggle',async()=>{
   if(!disclosure.open||loading||loaded)return;
   if(!initialized) {
    body.innerHTML=equipmentSeriesItems(group,esc);
    initialized=true;
   }
   if(!group.materials){loaded=true;return;}

   loading=true;
   const panel=document.createElement('div');
   panel.innerHTML='<p class="hint" role="status">素材データを読み込んでいます…</p>';
   body.append(panel);
   try {
    const {craftingTables,craftingMaterials}=await import('./equipment-crafting-ui.js?v=20261230');
    const note=group.note?'<p class="craft-note">'+esc(group.note)+'</p>':'';
    panel.innerHTML=craftingMaterials(group,esc)+craftingTables(group,esc)+note+
     '<details class="craft-source"><summary>確認資料</summary><p>'+esc(group.source)+'</p></details>';
    loaded=true;
   }catch{
    panel.innerHTML='<p class="hint" role="alert">素材データを読み込めませんでした。ページを再読み込みしてお試しください。</p>';
    loaded=true;
   }finally{loading=false;}
  });
 }
}
