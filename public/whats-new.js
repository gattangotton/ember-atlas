import {releaseLabel} from './content-order.js?v=20261209';
// Keep the current release's discovery markers in one place.
export const NEW_ROUTES = new Set(['characters', 'raids', 'consumables', 'research', 'construction', 'memories', 'equipment', 'loot', 'gather', 'attack']);
export const NEW_DURATION_MS=14*24*60*60*1000;
export const RELEASE_DATE='2026-10-17';
export const PLANNER_DATE='2026-10-28';
export const CONTENT_CAPTURED_ON='2026-12-30';
export const WISDOM_RELEASE_DATE='2026-12-11';
const releaseTime=date=>Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(date)?date+'T00:00:00+09:00':date);
export function isNew(updatedAt,now=Date.now()) {
 const start=releaseTime(updatedAt);
 return Number.isFinite(start)&&now>=start&&now<start+NEW_DURATION_MS;
}
export function newBadge(updatedAt=RELEASE_DATE,now=Date.now()) {
 return isNew(updatedAt,now)?`<span class="feature-new" data-new-expires="${releaseTime(updatedAt)+NEW_DURATION_MS}" aria-label="新機能"><span>NEW</span><i aria-hidden="true">✦</i></span>`:'';
}
export const ROUTE_UPDATES=Object.fromEntries([...NEW_ROUTES].map(route=>[route,['loot','attack'].includes(route)?PLANNER_DATE:RELEASE_DATE]));
export const routeNewBadge=(route,now=Date.now())=>ROUTE_UPDATES[route]?newBadge(ROUTE_UPDATES[route],now):'';
export const NEW_CONTENT_IDS=new Set(['characters-game-82','equipment-pc-20016','memory-78','memory-79','memory-10032']);
export const CONTENT_UPDATES=Object.fromEntries([...NEW_CONTENT_IDS].map(id=>[id,RELEASE_DATE]));
export const contentNewBadge=(id,now=Date.now())=>CONTENT_UPDATES[id]?newBadge(CONTENT_UPDATES[id],now):'';
export function removeExpiredNewBadges(root,now=Date.now()){
 for(const badge of root.querySelectorAll('[data-new-expires]'))if(Number(badge.dataset.newExpires)<=now)badge.remove();
}
Object.assign(ROUTE_UPDATES,{characters:'2026-11-01',equipment:'2026-11-01',memories:'2026-11-01',raids:'2026-11-01',research:'2026-11-01'});
Object.assign(ROUTE_UPDATES,{attack:'2026-12-01',memories:'2026-12-01'});
for(const id of ['characters-game-83','memory-83','memory-84','memory-10033',...Array.from({length:5},(_,i)=>'equipment-pc-'+(40011+i)),...Array.from({length:5},(_,i)=>'equipment-pc-'+(291+i)),...Array.from({length:3},(_,i)=>'equipment-pc-'+(50701+i))])CONTENT_UPDATES[id]='2026-11-01';
for(const id of ['characters-game-84','memory-81','memory-82'])CONTENT_UPDATES[id]='2026-11-12';
for(let n=74;n<=80;n++)CONTENT_UPDATES['research-3-'+n]='2026-11-20';
for(const id of ['characters-game-85','memory-85','memory-86','memory-87','memory-89','equipment-pc-50801','equipment-pc-50802','equipment-pc-50803'])CONTENT_UPDATES[id]='2026-11-28';
for(const id of ['memory-87','memory-89'])CONTENT_UPDATES[id]='2026-12-01';
for(const route of ['characters','equipment','raids','memories','research'])ROUTE_UPDATES[route]=route==='research'?WISDOM_RELEASE_DATE:'2026-12-09';
Object.assign(ROUTE_UPDATES,{raids:'2026-12-27',equipment:CONTENT_CAPTURED_ON});
Object.assign(CONTENT_UPDATES,{
 'characters-game-86':'2026-12-10T15:00:00+09:00',
 'memory-88':'2026-12-12T15:00:00+09:00',
 'memory-86':'2026-12-14T15:00:00+09:00',
 'characters-game-87':'2026-12-31T15:00:00+09:00',
 'memory-93':'2026-12-31T00:00:00+09:00',
 'memory-90':'2027-01-02T15:00:00+09:00',
 'memory-92':'2027-01-06T15:00:00+09:00'
});
for(let id=20071;id<=20074;id++)CONTENT_UPDATES['equipment-pc-'+id]='2026-12-19T22:00:00+09:00';
for(let id=50901;id<=50903;id++)CONTENT_UPDATES['equipment-pc-'+id]='2026-12-31T15:00:00+09:00';
export function releaseHighlights({hero,memories,equipment,esc}) {
 const memoryNames=memories.map(memory=>esc(memory.name)).join('・');
 const heroCard=hero
  ? '<button type="button" class="release-hero-detail" data-action="detail" data-id="'+esc(hero.id)+'" data-character-tab="skills" aria-label="'+esc(hero.name)+'の詳細">'+
    (hero.portrait?'<img src="'+esc(hero.portrait)+'" alt="" width="44" height="44" loading="lazy">':'')+
    '<span><strong>'+esc(hero.name)+'</strong>'+
    '<small>'+esc([hero.releaseDate?releaseLabel(hero):'',hero.element,hero.troop].filter(Boolean).join(' · '))+'</small>'+
    '<span class="release-link-label">エンバースの詳細 →</span></span></button>'
  : '';
 return '<section class="release-highlights" aria-labelledby="latest-features">'+
  '<div class="release-highlights-heading"><div>'+newBadge(CONTENT_CAPTURED_ON)+'<h2 id="latest-features">更新情報</h2></div>'+
  '<time datetime="'+CONTENT_CAPTURED_ON+'">'+CONTENT_CAPTURED_ON.replaceAll('-','.')+' UPDATE</time></div>'+
  '<div class="release-highlight-grid">'+heroCard+
  '<a href="#raids"><img src="assets/game/monster-thumbnail-00050.png" alt="" width="44" height="44" loading="lazy"><div><h3>ゲーリュオーン攻略メモ</h3><p>攻撃順、予兆の避け方、灰煉兵の対処を追加。</p><span>レイド武具ページへ →</span></div></a>'+
  '<a href="#memories"><img src="assets/game/enhancer-thumbnail-00090.png" alt="" width="44" height="44" loading="lazy"><div><h3>メモリの追加・販売情報</h3>'+
  (memoryNames?'<p>'+memoryNames+'</p>':'')+'<span>メモリ図鑑へ →</span></div></a>'+
  '<a href="#research" data-lab="group" data-id="叡智"><img src="assets/game/research/00074.png" alt="" width="44" height="44" loading="lazy"><div><h3>新研究系統「叡智」</h3><p>51項目の効果・資源・基本時間・前提条件を収録。研究所Lv23から。</p><span>研究ツリーへ →</span></div></a>'+
  '</div><details class="release-notices"><summary>年末年始のゲーム内更新</summary>'+
  '<ul><li>12/18 12:00 ゲーリュオーンが協力レイドに登場。深淵ノーマル・深淵ハードに挑戦できます。メインストーリー第12章も解放。</li>'+
  '<li>12/21 12:00～12/27 23:59 ゲーリュオーンタイムアタック。自部隊とNPC3部隊で挑戦。</li>'+
  '<li>12/22 v3.1.0。ゲーリュオーンタイムアタックの戦力分析表示を修正。</li>'+
  '<li>12/26 5:00～1/1 4:59 「新年カウントダウン」1日1回無料召喚。</li>'+
  '<li>追加予定（ゲーム設定） 12/31 0:00「かがみもちレリック」、同日15:00 ブリュンヒルド[賀正]の召喚とスペシャルクエスト「新たな歳の黎明」。</li>'+
  '<li>12/31 15:00追加予定の武具「迎春破魔弓」「千客万来熊手」「開運ネックレス」の性能と製作・強化素材を先行掲載。</li>'+
  '<li>1/1 12:00～1/4 23:59 「新年のレイドチャレンジ」開催予定。G1～G4のレイドボス素材BOX v5を獲得できます。</li></ul></details>'+equipment+'</section>';
}

export function consumableGuide() {
 return `<section class="panel consumable-guide" id="guide-consumables"><div class="release-highlights-heading"><h2>${newBadge()} 資源・加速アイテムの使い方</h2><a class="button-link" href="#consumables">ツールを開く →</a></div><ol><li><b>アイテムの所持数を入力</b><p>資源・加速を切り替え、上の種類カードを選びます。「入力するアイテムを選ぶ」を開き、必要なものにチェックすると個数欄が表示されます。所持数がある項目は自動で表示し、0にすると表示を解除できます。選択と個数は自動保存。資源はM（100万）、加速は日・時間で集計します。「手持ち」はアイテムを除いた現在の資源量です。</p></li><li><b>目標と不足を確認</b><p>「目標と手持ち資源」を展開して必要資源をM単位で設定。加速の目標は日・時間・分・秒で入力します。加速の個数欄の下に、合計の日・時間・分を表示します。逆算は1個あたりの時間を選ぶと、目標全体と不足分の必要個数が分かります。「全種類の比較表」を展開すると一覧も見られます。汎用加速は各用途の比較へ含められますが、在庫は共通です。</p></li><li><b>G3・G4 BOXの使い道を試算</b><p>「選べる資源獲得BOX」を展開して所持箱数を入力し「不足へ自動割り当て」を押します。提案は手動で変更でき、合計が所持数を超える割り当ては保存されません。G3は食料・木材・金属のいずれか0.5M、またはエーテル0.25M。G4はそれぞれ1M、または0.5Mです。</p><p>未割り当ての箱は資源量に加算せず、割り当ては「BOX予定」として不足へ反映します。ゲームで開封したら、箱の所持数と割り当てを減らし、獲得した資源アイテムへ記録を移してください。</p></li><li><b>研究・建設の見積もりを取り込む</b><p>研究ツリー・施設建設で条件を設定し、計算結果の「所持アイテムと比較」を押します。資源と時間の目標が置き換わり、所持数は保持されます。条件変更後は再取り込みし、BOXも必要に応じて再割り当てしてください。</p></li></ol><p class="tutorial-tip">計算では在庫を消費しません。記録はプレイヤー別にこのブラウザーへ保存され、バックアップにも含まれます。</p></section>`;
}
