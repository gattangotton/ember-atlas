const attackSteps=[
 {name:'開幕の攻撃 ×2',action:'予兆を避けつつ散開',detail:'足元の予兆を外し、4部隊が別々の位置を取る。'},
 {name:'逃れえぬ天誅',action:'味方の予兆円と重ねない',detail:'隣の部隊の円にも入らない位置へ移動。円が重なると被弾が増える。'},
 {name:'トリプルバースト',action:'直線の予兆から横へ抜ける',detail:'正面と左右の直線範囲に注意。次の予兆を確認して攻撃に戻る。'},
 {name:'灰煉兵召喚',action:'狙われた部隊は味方から離れる',detail:'レジサイドパニッシュの詠唱が始まり、ボスを削り切れない場合は灰煉兵を倒して詠唱を延ばす。'}
];

export function geryonGuide(){
 return `<div class="geryon-guide">
  <p class="geryon-guide-meta">光属性・精霊 <span>協力レイド　深淵ノーマル／深淵ハード</span></p>
  <h3>攻撃順と対処</h3>
  <p class="hint">深淵ノーマルで報告された一巡の例</p>
  <ol class="geryon-guide-steps">
   ${attackSteps.map((step,index)=>`<li${index===1?' class="geryon-guide-key"':''}>
    <h4><span>${index+1}</span> ${step.name}</h4>
    <strong>${step.action}</strong><p>${step.detail}</p>
   </li>`).join('')}
  </ol>
  <div class="geryon-guide-teams">
   <p><strong>短期討伐</strong> 対精霊攻撃を重視。白幽姫[夜宴]はトリガー2 Lv7で＋189%、メモリ「祝宴の前に」は＋80%。</p>
   <p><strong>安定攻略</strong> 散開しても天誅で部隊が崩れる場合は、２Ｂやシグルドなどの回復役を入れる。</p>
  </div>
  <details class="geryon-guide-source">
   <summary>確認資料</summary>
   <p>攻撃範囲と灰煉兵による詠唱延長は、2026年12月27日取得のPC版設定で確認。発動秒数・HP条件・深淵ハードの行動順は未確認です。</p>
   <p><a href="https://nonome-evst.com/geryon/" target="_blank" rel="noopener noreferrer">深淵ノーマルのプレイ記録</a> ／ <a href="https://x.com/Emberstoria_PR/status/2133396771971948876" target="_blank" rel="noopener noreferrer">公式の登場告知</a></p>
  </details>
 </div>`;
}
