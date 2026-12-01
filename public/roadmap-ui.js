export const OFFICIAL_ROADMAP = {
 title: '公式ロードマップ（2026年12月版）',
 image: 'assets/game/roadmap-2026-12.webp',
 width: 2160,
 height: 1200,
 publishedAt: '2026-12-01',
 source: 'ゲーム内お知らせ987（画像694）',
};

const periods = [
 ['12月〜今冬',[
  '新レイドボス「ゲーリュオーン」とタイムアタック',
  'クリスマス・お正月の特別イベント',
  '同盟アリーナ、チャットスタンプショップ',
  'ストーリー12章、復刻コラボ第1段',
  '第3回「廻天審理」と新ワールド向け特別版、第3回「レゾナンス・ブリッツ」',
 ]],
 ['来春',[
  '復刻コラボ第2段、第3回「奈落のコンクエストトーナメント」',
  'ストーリー13章、新規ストーリーレイドボス',
  '拠点防衛イベント、素材リサイクルショップ、バトルロイヤルイベント',
 ]],
 ['来夏以降',[
  '2カ月開催の大型新規コラボ（新エンバース・装備・コラボ魔獣）',
  'ストーリー14章',
  '2.5周年キャンペーン、ワールドアリーナGP',
  '新規コンテンツの開発',
 ]],
];

export function roadmapButton() {
 return '<button type="button" class="command-roadmap" data-action="official-roadmap"><span aria-hidden="true">▦</span> 公式ロードマップ · 12月版</button>';
}

export function roadmapDialog(esc) {
 const r = OFFICIAL_ROADMAP;
 return `<div class="roadmap-viewer">
  <div class="roadmap-toolbar">
   <p><time datetime="${r.publishedAt}">2026年12月1日公開</time><span> · ${esc(r.source)}</span></p>
   <div class="roadmap-controls" role="group" aria-label="ロードマップの表示">
    <button type="button" data-action="roadmap-view" data-view="image" aria-pressed="true">画像</button>
    <button type="button" data-action="roadmap-view" data-view="text" aria-pressed="false">予定の一覧</button>
   </div>
   <label class="roadmap-zoom">画像の拡大<select id="roadmap-zoom" aria-controls="roadmap-image">
    <option value="100">幅に合わせる</option><option value="150">横幅の150%</option>
    <option value="200">横幅の200%</option><option value="250">横幅の250%</option><option value="300">横幅の300%</option>
   </select></label>
  </div>
  <div class="roadmap-image" id="roadmap-image" data-roadmap-panel="image" role="region" aria-label="ロードマップ画像。拡大時はスクロールできます。" tabindex="0">
   <img src="${esc(r.image)}" width="${r.width}" height="${r.height}" alt="${esc(r.title)}。内容は「予定の一覧」で読めます。" decoding="async">
  </div>
  <div data-roadmap-panel="text" hidden><p>期間限定イベントや利便性を高めるアップデートも随時実施予定です。</p><div class="roadmap-periods">${periods.map(([period,items])=>`<section><h3>${period}</h3><ul>${items.map(item=>`<li>${item}</li>`).join('')}</ul></section>`).join('')}</div></div>
  <p class="hint">開催時期・内容は変更される場合があります。</p>
 </div>`;
}

export function setRoadmapView(viewer, selected) {
 if (!viewer) return;
 for (const button of viewer.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed',String(button.dataset.view === selected));
 for (const panel of viewer.querySelectorAll('[data-roadmap-panel]')) panel.hidden = panel.dataset.roadmapPanel !== selected;
 viewer.querySelector('.roadmap-zoom').hidden = selected !== 'image';
}

export function setRoadmapZoom(viewport, value) {
 if (!viewport) return;
 const zoom = Number(value);
 if (![100,150,200,250,300].includes(zoom)) return;
 const img = viewport.querySelector('img');
 const {clientWidth, clientHeight, scrollLeft, scrollTop} = viewport;
 const x = scrollLeft ? (scrollLeft + clientWidth/2)/img.clientWidth : 0;
 const y = scrollTop ? (scrollTop + clientHeight/2)/img.clientHeight : 0;
 viewport.style.setProperty('--roadmap-width',zoom+'%');
 viewport.scrollTo(Math.max(0,x*img.clientWidth-clientWidth/2),Math.max(0,y*img.clientHeight-clientHeight/2));
}
