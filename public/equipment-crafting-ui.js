import {materialArt} from './material-art.js?v=20261230';
import {craftingData} from './equipment-crafting-data.js?v=20261230';
const materialIds={115:40001,116:40002,117:40003,118:40004,193:20131,194:20132,195:20133,196:20134,218:10071,220:10072,219:10073,217:10074,216:50163,221:50173,226:50183};
const sources={
 'new-year':[
  ['ブリュンヒルド[賀正]コイン','フィールド通常魔獣・集結魔獣の討伐','通常10枚／集結50枚。12/31 15:00～1/31 14:59（JST）。'],
  ['設計図・新たな歳の黎明','スペシャルクエストの専用ショップ','設計図1枚につきコイン1,000枚。12/31 15:00～2/7 14:59（JST）。']
 ],
 geryon:[
  ['爪・肩甲・翼・尾羽','深淵ゲーリュオーンの討伐報酬','ノーマル／ハード。難易度ごとの内訳はゲーム内の「AP報酬確認」へ。'],
  ['選べるレイドボス素材BOX v5','「衝突！超弩級！！」の討伐ミッション','達成報酬から、対象となるボス・等級の素材を選択。'],
  ['選べるG1～G4レイドボス素材BOX v5','レイドイベントの討伐ミッション','「衝突！超弩級！！」など、開催中のイベント内で達成条件を確認。'],
  ['選べるゲーリュオーン素材BOX','「罪過と欺罰の使者 オーブパック 覇」','有料パックに12箱。販売は2026/12/25 14:59に終了。1箱で爪8／肩甲4／翼2／尾羽1から選択。']
 ],
 sea:[['選べる海中王国素材BOX','ワールドアリーナショップ','2,000pt／箱・月5箱'],['選べる海中王国素材BOX','ロイヤルコインショップ','2,000枚／箱・月20箱'],['選べる海中王国素材BOX','エンバースメダル(虹)ショップ','200枚／箱・月10箱'],['選べる海中王国素材BOX','海中王国素材オーブパック','課金パック。内容・購入上限はゲーム内で確認'],['布・珊瑚・貝殻・宝珠','選べる海中王国素材BOXを開封','1箱につき布8／珊瑚4／貝殻2／宝珠1のいずれか']],
 behemoth:[['爪・尻尾・角・触角','ゾーンⅠ～Ⅲ・集結魔獣ベヒーモス討伐','2026/11/1～11/30 23:59 JST。ドロップ報酬'],['ベヒーモス素材BOX','入手先未確認','BOX自体の獲得経路は確認でき次第追加']],
 blueprint:[['FF13コラボコイン','スペシャルクエスト対象の魔獣討伐','基本：通常10枚／集結50枚。コア効果等で増加'],['設計図・運命を乗り越える剣閃','専用ショップでコインと交換','ショップ：2026/12/7 23:59 JSTまで']],
 christmas:[['ノート[聖夜]コイン','スペシャルクエスト対象の魔獣討伐','基本：通常10枚／集結50枚。コア効果等で増加'],['ノート[聖夜]コイン','「ノート[聖夜]からの討伐依頼」のポイント報酬','2026/12/13 0:00～23:59 JST'],['設計図・手のひらに溶ける銀花','専用ショップでコインと交換','2026/11/30 15:00～2027/1/7 14:59 JST']]
};
const choiceBoxArt={sea:[10129,'選べる海中王国素材BOX'],geryon:[10130,'選べるゲーリュオーン素材BOX']};
export function craftingMaterials(series,esc){
 const materials=series.materials.map(([image,name])=>`<div>${materialArt(image)}<span>${esc(name)}</span></div>`).join('');
 const art=choiceBoxArt[series.key];
 const box=art?`<div><img src="assets/game/consumable-thumbnail-${art[0]}.png" alt="" loading="lazy"><span>${esc(art[1])}</span></div>`:'';
 return `<div class="craft-materials">${materials}${box}</div>`;
}
export function craftingTables(series,esc){
 const mats=series.materials.map(([image,name])=>({image,name,id:materialIds[image]}));
 const head=mats.map(m=>`<th scope="col">${materialArt(m.image)}${esc(m.name)}</th>`).join('');
 const cells=g=>mats.map(m=>`<td>${g[m.id]?g[m.id].toLocaleString('ja-JP'):'—'}</td>`).join('');
 const boxCount=g=>mats.reduce((sum,m)=>sum+Math.ceil((g[m.id]||0)/({40001:8,40002:4,40003:2,40004:1}[m.id]||1)),0);
 return `<h3>素材・BOXの入手先</h3><div class="craft-table-wrap"><table class="craft-table"><thead><tr><th>素材・BOX</th><th>入手先</th><th>条件・期間</th></tr></thead><tbody>${sources[series.key].map(row=>`<tr>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><h3>武具1個をG6まで育てる新素材の合計</h3><p class="hint">未製作→G1の製作分と、G2～G6の強化分を合算。既存素材・エーテルは含みません。「—」は使用なし。</p><div class="craft-table-wrap"><table class="craft-table craft-costs"><thead><tr><th scope="col">武具</th>${head}${series.key==='sea'?'<th scope="col">選べるBOX換算</th>':''}</tr></thead><tbody>${series.ids.map(id=>{const r=craftingData[id];return `<tr><th scope="row">${esc(r.name)}</th>${cells(r.total)}${series.key==='sea'?`<td>${boxCount(r.total)}箱</td>`:''}</tr>`;}).join('')}</tbody></table></div>${series.key==='sea'?'<p class="hint">BOX換算は所持素材0個から、素材ごとに必要箱数を切り上げて合計。余った素材は他の武具に使えます。</p>':''}<details class="craft-grade-breakdown"><summary>G1～G6の段階別内訳を見る</summary>${series.ids.map(id=>{const r=craftingData[id];return `<h4>${esc(r.name)}</h4><div class="craft-table-wrap"><table class="craft-table craft-costs"><thead><tr><th>段階</th>${head}</tr></thead><tbody>${r.grades.map((g,i)=>`<tr><th scope="row">${i===0?'G1製作':`G${i}→G${i+1}`}</th>${cells(g)}</tr>`).join('')}</tbody></table></div>`;}).join('')}</details>`;
}
