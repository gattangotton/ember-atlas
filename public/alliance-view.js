import {equipmentCopies} from './equipment-inventory.js';
import {PARTY_MODES} from './party-model.js';
export function allianceOverview(people,esc){return `<section class="panel"><h2>共有状況を比較</h2><p class="hint">ファイルに含まれる記録の比較です。未共有は「—」。所持登録だけで戦力を判断する表示ではありません。</p><div class="table-wrap"><table><thead><tr><th>プレイヤー</th><th>エンバース</th><th>武具</th><th>メモリ</th><th>研究済み</th><th>保存編成</th></tr></thead><tbody>${people.map(p=>`<tr><th>${esc(p.profile.name)}</th><td>${p.items.filter(i=>i.kind==='characters'&&i.owned).length}人</td><td>${p.items.filter(i=>i.kind==='equipment').reduce((n,i)=>n+equipmentCopies(i).length,0)}個</td><td>${p.memoryInventory===undefined?'—':Object.values(p.memoryInventory).reduce((n,a)=>n+a.length,0)+'個'}</td><td>${p.research===undefined?'—':Object.values(p.research).filter(n=>n>0).length+'件'}</td><td>${p.savedParties===undefined?'—':p.savedParties.length+'件'}</td></tr>`).join('')}</tbody></table></div></section>`;}
export function memberExtras(member,records,memories,buildings,esc){
 const name=key=>records.find(r=>r.id===key.split(':')[0])?.name||memories.find(r=>r.id===key.split(':')[0])?.name||key.split(':')[0];
 function slotText(sub){
  if(sub.status==='empty')return '枠なし';
  if(sub.status==='unknown')return '未確認';
  const effect=e=>esc(e.name)+' '+(e.value===null?'未確認':e.value+esc(e.unit));
  return effect(sub)+(sub.subSubAbility?'（サブサブ：'+effect(sub.subSubAbility)+'）':'');
 }
 return `<details><summary>施設の進捗</summary>${Object.entries(member.buildingProgress||{}).map(([id,levels])=>`<p>${esc(buildings.find(b=>b.id===id)?.name||id)}：${levels.map(n=>'Lv.'+n).join(' / ')}</p>`).join('')||'<p>共有された施設記録がありません。</p>'}</details><details><summary>メモリの個体とサブ効果</summary>${Object.entries(member.memoryInventory||{}).flatMap(([id,copies])=>copies.map((c,i)=>`<p><b>${esc(name(id))} · ${i+1}個目</b><br>${c.subs.map(slotText).join(' ／ ')}</p>`)).join('')||'<p>共有されたメモリ記録がありません。</p>'}</details><h3>共有された保存編成</h3>${(member.savedParties||[]).map(p=>`<details class="panel"><summary>${esc(p.name)} · ${PARTY_MODES[p.mode]}</summary><p>${p.settings.heroes.filter(Boolean).map(name).map(esc).join(' ／ ')||'エンバース未選択'}</p><p>武具：${Object.values(p.settings.gear).filter(Boolean).map(name).map(esc).join(' ／ ')||'なし'}</p><p>メモリ：${p.settings.memories.filter(Boolean).map(name).map(esc).join(' ／ ')||'なし'}</p><p>${esc(p.mode==='gather'?p.settings.resource:p.settings.race)} · 保存時 +${p.result.total}%${p.result.unknown?'（未確認あり）':''}</p><p class="hint">保存時の参考値です。現在の同盟員の拠点・効果とは異なる場合があります。</p></details>`).join('')||'<p class="hint">保存編成は未共有です。</p>'}`;
}
