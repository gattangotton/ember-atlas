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
 const image = `<img src="${esc(r.image)}" width="${r.width}" height="${r.height}" alt="${esc(r.title)}" decoding="async">`;
 return `<div class="roadmap-viewer">
  <div class="roadmap-toolbar">
   <p><time datetime="${r.publishedAt}">2026年12月1日公開</time><span> · ${esc(r.source)}</span></p>
   <div class="roadmap-controls" role="group" aria-label="ロードマップの表示">
    <button type="button" data-action="roadmap-view" data-view="image" aria-pressed="true">画像</button>
    <button type="button" data-action="roadmap-view" data-view="text" aria-pressed="false">予定の一覧</button>
   </div>
   <label class="roadmap-fit">画像サイズ<select id="roadmap-fit" aria-controls="roadmap-image">
    <option value="full">全体を表示</option><option value="height">高さに合わせて拡大</option>
   </select></label>
  </div>
  <div class="roadmap-image" id="roadmap-image" data-roadmap-panel="image" data-fit="full" style="--roadmap-aspect:${r.width} / ${r.height}" role="region" aria-label="ロードマップ画像。拡大時は左右に移動できます。" tabindex="0">
   <button type="button" class="roadmap-image-trigger" data-action="roadmap-image-open" aria-haspopup="dialog" aria-controls="roadmap-lightbox" aria-label="ロードマップ画像を画面いっぱいに表示">${image}</button>
  </div>
  <div data-roadmap-panel="text" hidden><p>期間限定イベントや利便性を高めるアップデートも随時実施予定です。</p><div class="roadmap-periods">${periods.map(([period,items])=>`<section><h3>${period}</h3><ul>${items.map(item=>`<li>${item}</li>`).join('')}</ul></section>`).join('')}</div></div>
  <p class="hint">開催時期・内容は変更される場合があります。</p>
  <dialog id="roadmap-lightbox" aria-label="ロードマップ画像の拡大表示">
   <button type="button" class="roadmap-lightbox-image" data-action="roadmap-image-close" aria-label="ロードマップの拡大表示を閉じる" autofocus>${image}</button>
  </dialog>
 </div>`;
}

export function openRoadmapLightbox(trigger) {
 const lightbox = trigger.closest('.roadmap-viewer')?.querySelector('#roadmap-lightbox');
 if (!lightbox || lightbox.open) return;
 trigger.focus({preventScroll:true});
 lightbox.showModal();
 lightbox.scrollLeft = 0;
}

export function setRoadmapView(viewer, selected) {
 if (!viewer) return;
 for (const button of viewer.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed',String(button.dataset.view === selected));
 for (const panel of viewer.querySelectorAll('[data-roadmap-panel]')) panel.hidden = panel.dataset.roadmapPanel !== selected;
 viewer.querySelector('.roadmap-fit').hidden = selected !== 'image';
}

export function setRoadmapFit(viewport, fit) {
 if (!viewport || !['full','height'].includes(fit)) return;
 viewport.dataset.fit = fit;
 viewport.scrollLeft = 0;
}
