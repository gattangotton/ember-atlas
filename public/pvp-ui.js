import {evaluatePvp, pvpContext, pvpItemChoices, pvpMemoryOptions, rankPvpItems, rankPvpSeconds} from './pvp-model.js?v=20261227';
import {PVP_ELEMENTS, PVP_TROOPS, pvpEffectWeight} from './pvp-effects.js';
import {equipmentArt} from './game-art.js';
import {GAME_ICONS} from './game-icons.js';
import {gameImages} from './game-image-paths.js';
import {japanDate, sortCharactersByRelease} from './content-order.js?v=20261209';
import {LOOT_SLOTS} from './loot-model.js';
import {effectWeight, memorySlotCount, SOURCE_LABELS, TRIGGER_KEYS, triggerCondition} from './loadout-model.js?v=20261227';
import {effectKey} from './equipment-model.js';
import {normalizeMemorySelection} from './memory-selection.js';
import {chargeSummary} from './charge-ui.js';

const format = new Intl.NumberFormat('ja-JP', {maximumFractionDigits: 2});
const number = n => format.format(n);
const percent = n => (n > 0 ? '+' : '') + number(n) + '%';
const skillKeys = ['charge', ...TRIGGER_KEYS];
const skillLabels = ['チャージ', 'トリガー1', 'トリガー2', 'トリガー3'];
const sourceOptions = [['catalog', '図鑑（メイン）'], ['owned', '所持品（登録サブ込み）']];
const enumOptions = values => values.map(x => [x,x]);
const defaultBase = {mode: 'auto', research: true, core: true, building: true, extra: true};

export function createPvpUI({$, esc, records, state, data, evidence, memories, simulation, saveParty, toast}) {
 const initial = () => ({
  leader: '', second: '', gear: {}, memories: ['', '', ''], heroSettings: {}, drops: {},
  element: '', heroTroop: '', rarity: '', ownedHeroes: false, leaderSort: 'newest', secondSort: 'score',
  gearSource: 'catalog', memorySource: 'catalog', grade: 6, memoryCount: memorySlotCount(state(), simulation()),
  troop: 'auto', enemyTroop: '', enemyElement: '', attackType: 'normal', chargeEffects: 'off', includeBase: true,
  gearSlot: LOOT_SLOTS[0], memorySlot: 0, showGear: false, showMemory: false,
 });
 let draft;
 const railOffsets = new Map();
 const detailState = new Map();
 function reset() {
  draft = initial();
  railOffsets.clear();
  detailState.clear();
 }

 function select(key, label, options, value = draft[key]) {
  return `<label class="field">${label}<select data-pvp-select="${esc(key)}">${options.map(([id, name]) => `<option value="${esc(id)}"${String(id) === String(value) ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`;
 }
 function action(key, label, value = '', attrs = '') {
  return `<button type="button" data-pvp-action="${key}" data-value="${esc(value)}" ${attrs}>${label}</button>`;
 }
 function disclosure(key, title, content) {
  return `<details data-pvp-details="${key}"${detailState.get(key) ? ' open' : ''}><summary>${title}</summary>${content}</details>`;
 }
 function checkbox(key, label, checked) {
  return `<label class="check"><input type="checkbox" data-pvp-select="${key}"${checked ? ' checked' : ''}>${label}</label>`;
 }
 function heroEntry(record) {
  return {record, ...draft.heroSettings[record.id]};
 }
 function dropChoices(ctx) {
  const groups = new Map();
  for (const d of simulation().drops || []) {
   if (!effectWeight(d.ability, ctx) && !pvpEffectWeight(effectKey(d.ability), ctx, '与ダメージ')) continue;
   if (!groups.has(d.ability)) groups.set(d.ability, []);
   groups.get(d.ability).push(d);
  }
  return [...groups.values()];
 }
 function prepare() {
  const catalogue = records();
  const progress = state();
  const allHeroes = catalogue.filter(r => r.kind === 'characters');
  const leader = allHeroes.find(r => r.id === draft.leader);
  const second = allHeroes.find(r => r.id === draft.second && r.id !== leader?.id);
  const pool = draft.ownedHeroes ? allHeroes.filter(r => progress.progress?.[r.id]?.owned) : allHeroes;
  const items = leader ? pvpItemChoices(catalogue, memories().records || [], progress, draft) : {gear: [], memories: []};
  const context = pvpContext(leader, draft);
  const equippedGear = Object.fromEntries(LOOT_SLOTS.map(slot => [slot, items.gear.find(x => x.record.slot === slot && x.key === draft.gear[slot])]));
  const memoryKeys = normalizeMemorySelection(draft.memories.slice(0,draft.memoryCount), items.memories);
  const equippedMemories = memoryKeys.map(key => items.memories.find(x => x.key === key));
  const drops = dropChoices(context);
  const args = {
   context, state: progress, heroes: [leader && heroEntry(leader), second && heroEntry(second)],
   gear: Object.values(equippedGear).filter(Boolean), memories: equippedMemories.filter(Boolean),
   drops: drops.map(list => list.find(d => d.id === draft.drops[list[0].abilityId])).filter(Boolean),
   records: catalogue, nodes: data().research, evidence: evidence(), base: draft.includeBase ? defaultBase : {mode: 'none'},
  };
  return {leader, second, pool, allHeroes, items, equippedGear, equippedMemories, args, drops};
 }
 function eyelet(value, position) {
  const icon = gameImages.icons[GAME_ICONS[value]];
  return icon ? `<img class="pvp-corner ${position}" src="${esc(icon)}" alt="${esc(value)}" width="24" height="24" loading="lazy">` : '';
 }
 function heroCard(record, role, evaluation) {
  const active = draft[role] === record.id;
  const values = evaluation ? `<span class="pvp-card-score"><b>${percent(evaluation.bonus.total)}</b><small>評価 ${number(evaluation.score)}</small></span>` : '';
  return action(role, `<span class="pvp-portrait">${record.portrait ? `<img class="pvp-face" src="${esc(record.portrait)}" alt="" width="74" height="74" loading="lazy" decoding="async">` : ''}${eyelet(record.element,'left')}${eyelet(record.troop,'right')}</span><strong>${esc(record.name)}</strong>${record.rarity ? `<small>${esc(record.rarity)}</small>` : ''}${values}`,
   record.id, `class="pvp-hero-card" aria-pressed="${active}"`);
 }
 function rail(kind, cards, empty) {
  if (!cards.length) return `<p class="sim-empty">${empty}</p>`;
  const controls = (direction, symbol, label) => action('scroll', symbol, direction, `class="pvp-scroll" aria-label="${label}" aria-controls="pvp-rail-${kind}" data-rail="${kind}"`);
  return `<div class="pvp-carousel">${controls(-1,'‹','前の候補')}<div class="pvp-rail" id="pvp-rail-${kind}" data-pvp-rail="${kind}" role="group" aria-label="${kind === 'leader' ? 'リーダー' : 'セカンド'}候補">${cards.join('')}</div>${controls(1,'›','次の候補')}</div>`;
 }
 function leaderPanel({leader,pool,allHeroes}) {
  const filtered = pool.filter(r => (!draft.element || r.element === draft.element) &&
   (!draft.heroTroop || r.troop === draft.heroTroop) && (!draft.rarity || r.rarity === draft.rarity));
  const ordered = draft.leaderSort === 'name' ? filtered.sort((a,b) => a.name.localeCompare(b.name,'ja')) : sortCharactersByRelease(filtered,draft.leaderSort);
  const rarities = [...new Set(allHeroes.map(r => r.rarity).filter(Boolean))].sort().reverse();
  return `<section class="panel pvp-stage"><header><h2>リーダー</h2>${leader ? `<b>${esc(leader.name)}</b>` : ''}</header>
   <div class="pvp-fields">
    ${select('element','属性',[['','すべて'],...enumOptions(PVP_ELEMENTS)])}
    ${select('heroTroop','得意兵種',[['','すべて'],...enumOptions([...PVP_TROOPS,'統率'])])}
    ${select('rarity','レアリティ',[['','すべて'],...enumOptions(rarities)])}
    ${select('leaderSort','並び順',[['newest','実装が新しい順'],['oldest','実装が古い順'],['name','名前順']])}
    ${checkbox('ownedHeroes','所持エンバースのみ',draft.ownedHeroes)}
   </div>${rail('leader',ordered.map(r => heroCard(r,'leader')),'条件に合うエンバースがありません。')}</section>`;
 }
 function secondPanel({leader,second,pool,args}) {
  const ranked = rankPvpSeconds(pool.map(heroEntry),args,draft.secondSort);
  const row = ranked.find(h => h.record.id === second?.id);
  const bonus = row?.bonus;
  return `<section class="panel pvp-stage"><header><h2>セカンド</h2>${second ? `<b>${esc(second.name)} ${bonus ? percent(bonus.total) : ''}</b>${action('clear-second','解除','','class="quiet small"')}` : ''}</header>
   ${leader ? `<div class="pvp-fields">${select('secondSort','並び順',[['score','適性スコア順'],['bonus','編成ボーナス順']])}</div>
   ${rail('second',ranked.map(h => heroCard(h.record,'second',h)),'条件に合うセカンド候補がありません。')}
   ${bonus ? `<p class="pvp-match-detail">編成補正 <b>${percent(bonus.total)}</b><span>兵種 ${number(bonus.parts.troop)} · 属性 ${number(bonus.parts.element)} · 出身 ${number(bonus.parts.birthplace)} · ${bonus.level ? 'Lv '+number(bonus.parts.level) : 'Lv未登録'}</span></p>` : ''}` : '<p class="hint">リーダーを選ぶと候補が表示されます。</p>'}
   </section>`;
 }
 function skillsPanel(hero) {
  const p = state().progress?.[hero.id], saved = draft.heroSettings[hero.id];
  const controls = skillKeys.map((key,i) => {
   const skill = hero.skills?.[key];
   if (!skill) return '';
   const size = Math.min(7,Math.max(1,...(skill.effects || []).map(e => e.values?.length || 0)));
   const level = saved?.levels?.[key] ?? p?.skills?.[key] ?? 0;
   const levelOptions = [['0','未登録・未解放'], ...Array.from({length:size},(_,n) => [n+1,'Lv.'+(n+1)])];
   const condition = key === 'charge' ? '' : triggerCondition(hero,key);
   const conditionField = condition === 'loss' ? select('stacks:'+hero.id, '兵士減少の発動回数', Array.from({length:7},(_,n) => [n,n+'回']),saved?.stacks || 0)
    : condition ? checkbox('active:'+hero.id+':'+key, condition==='untargeted'?'自分を狙う敵と戦闘中ではない':'発動中', saved?.enabled?.[key]) : '';
   return `<div>${select('skill:'+hero.id+':'+key,esc(skillLabels[i]+' · '+skill.name),levelOptions,level)}${conditionField}</div>`;
  });
  return `<fieldset><legend>${esc(hero.name)}</legend><div class="pvp-fields">${controls.join('')}</div></fieldset>`;
 }
 function conditionsPanel({leader,second,args,drops}) {
  const c = args.context;
  const troopLabel = PVP_TROOPS.includes(leader.troop) ? leader.troop : '歩兵';
  return `<div class="panel pvp-stage pvp-setup">${disclosure('settings','対戦条件・スキル',`
   <div class="pvp-fields">
    ${select('troop','自軍の単兵種',[['auto','自動（'+troopLabel+'）'],...enumOptions(PVP_TROOPS)])}
    ${select('enemyTroop','相手の単兵種',[['','指定なし'],...enumOptions(PVP_TROOPS)])}
    ${select('enemyElement','相手の属性',[['','指定なし'],...enumOptions(PVP_ELEMENTS)])}
    ${select('attackType','攻撃の種類',[['normal','通常攻撃'],['counter','反撃'],['charge','チャージ'],['all','共通補正']])}
    ${select('chargeEffects','チャージの一時効果',[['off','考慮しない'],['active','発動中を比較']])}
    ${checkbox('includeBase','研究・施設などの拠点効果を含める',draft.includeBase)}
   </div><p class="hint">フィールドで出撃中の対部隊戦を、単兵種編成で比較します。</p>
   ${drops.length ? `<div class="pvp-fields">${drops.map(list => select('drop:'+list[0].abilityId,esc(list[0].ability+'の雫'),[['','なし'],...list.map(d => [d.id,d.name+' '+percent(d.value)])],draft.drops[list[0].abilityId] || '')).join('')}</div>` : ''}
   ${[leader,second].filter(Boolean).map(skillsPanel).join('')}
   <p class="hint">現在の兵種は${c.troop}です。スキルLvの変更はこの編成だけに適用します。</p>`)}
  </div>`;
 }
 function itemArt(item, type) {
  if (!item) return '';
  if (type === 'gear') return equipmentArt(item.record,item.grade || 1,esc);
  return item.record.image ? `<img src="${esc(item.record.image)}" width="46" height="46" loading="lazy" decoding="async" alt="">` : '';
 }
 function itemValues(result) {
  return `<span>攻撃力 <b>${percent(result.total)}</b></span><span>与ダメージ <b>${percent(result.damageBonus)}</b></span>`;
 }
 function entry(e) {
  return `<li><span>${esc(e.name)}</span><b>${e.value == null ? '未確認' : percent(e.value)}</b></li>`;
 }
 function selectedItem(item, type) {
  if (!item) return '';
  const {main,actual} = item;
  const sub = [...actual.entries,...actual.damageEntries].filter(e => e.label.endsWith(' / サブ'));
  const mains = [...main.entries,...main.damageEntries];
  return `<div class="pvp-equipped"><div>${itemArt(item,type)}<b>${esc(item.label)}</b><span class="pvp-item-values">${itemValues(actual)}</span>${action('clear-'+type,'解除','','class="quiet small"')}</div>
   ${disclosure('equipped-'+type,'メイン・登録サブの内訳',`<div class="pvp-item-breakdown"><div><h3>メイン</h3><ul>${mains.map(entry).join('') || '<li>選択条件で有効な効果なし</li>'}</ul></div><div><h3>登録サブ</h3><ul>${sub.map(entry).join('') || '<li>選択条件で有効な登録なし</li>'}</ul></div></div>
   ${actual.unknown ? `<p class="hint">未確認 ${actual.unknown}件</p>` : ''}`)}
  </div>`;
 }
 function itemList(ranked, type, key) {
  const item = ranked.find(x => x.key === key);
  const showAll = type === 'gear' ? draft.showGear : draft.showMemory;
  const source = type === 'gear' ? draft.gearSource : draft.memorySource;
  const today = japanDate();
  if (!ranked.length) return `<p class="sim-empty">${source === 'owned' ? 'この枠で選べる所持品がありません。' : '選べる候補がありません。'}</p>`;
  return selectedItem(item,type)+`<div class="pvp-items" aria-label="適性が高い順の候補">${ranked.slice(0,showAll ? undefined : 6).map(r => {
   const date = r.record.releaseDate;
   const meta = [type === 'gear' ? (r.grade ? 'G'+r.grade : 'G未確認') : '☆'+r.record.rarity,date && date > today ? date+' 追加予定' : '',r.actual.unknown ? '未確認あり' : ''].filter(Boolean).join(' · ');
   return action(type,`<span class="pvp-item-art">${itemArt(r,type)}</span><span class="pvp-item-title"><b>${esc(r.label)}</b><small>${esc(meta)}</small></span><span class="pvp-item-values">${itemValues(r.actual)}</span>`,r.key,`class="pvp-item" aria-pressed="${r.key === key}"`);
  }).join('')}</div>`+(ranked.length > 6 ? action('more-'+type,showAll ? '上位6件に戻す' : `すべての候補を見る（${ranked.length}件）`,'',`class="quiet small pvp-more" aria-expanded="${showAll}"`) : '');
 }
 function gearPanel({items,equippedGear,args}) {
  const {gearSlot:slot} = draft;
  const fixed = {...args, gear: args.gear.filter(g => g.record.slot !== slot)};
  const ranked = rankPvpItems(items.gear.filter(g => g.record.slot === slot),'gear',fixed);
  return `<section class="panel pvp-stage"><header><h2>武具</h2><a href="#equipment">所持品を登録 →</a></header>
   <div class="pvp-fields">${select('gearSource','候補データ',sourceOptions)}${draft.gearSource === 'catalog' ? select('grade','試算グレード',Array.from({length:6},(_,i) => [i+1,'G'+(i+1)])) : ''}</div>
   <div class="pvp-slot-list" role="group" aria-label="武具の部位">${LOOT_SLOTS.map(s => action('gear-slot',`<b>${esc(s)}</b><small>${esc(equippedGear[s]?.label || '未選択')}</small>`,s,`aria-pressed="${slot === s}"`)).join('')}</div>
   ${itemList(ranked,'gear',equippedGear[slot]?.key)}</section>`;
 }
 function memoryPanel({items,equippedMemories,args}) {
  const {memoryCount:count,memorySlot:slot} = draft;
  const fixed = {...args, memories: equippedMemories.filter((m,i) => m && i !== slot)};
  const ranked = rankPvpItems(pvpMemoryOptions(items.memories,draft.memories,slot,count),'memories',fixed);
  return `<section class="panel pvp-stage"><header><h2>メモリ</h2><a href="#memories">所持品を登録 →</a></header>
   <div class="pvp-fields">${select('memorySource','候補データ',sourceOptions)}<div class="pvp-count"><span>装備枠</span><div role="group" aria-label="メモリの装備枠数">${[2,3].map(n => action('memory-count',n+'枠',n,`aria-pressed="${count === n}"`)).join('')}</div></div></div>
   <div class="pvp-slot-list" role="group" aria-label="メモリの装備位置">${equippedMemories.map((m,i) => action('memory-slot',`<b>メモリ ${i+1}</b><small>${esc(m?.label || '未選択')}</small>`,i,`aria-pressed="${slot === i}"`)).join('')}</div>
   <p class="hint">同じ名前は1個まで。${count === 3 && memorySlotCount(state(),simulation()) < 3 ? ' 3枠目の解放後を試算しています。' : ''}</p>
   ${itemList(ranked,'memory',equippedMemories[slot]?.key)}</section>`;
 }
 function resultPanel({leader,args}) {
  if (!leader) return '';
  const {result,bonus,damage,factors,score,unknown} = evaluatePvp(args);
  const groups = Object.entries(SOURCE_LABELS).flatMap(([key,label]) => {
   const entries = [...result.entries,...result.damageEntries].filter(e => e.source === key);
   return entries.length ? [`<div><h3>${esc(label)}</h3><ul>${entries.map(entry).join('')}</ul></div>`] : [];
  });
  return `<aside class="pvp-result"><section class="panel pvp-stage"><header><h2 id="pvp-result-title" tabindex="-1">対人編成の試算</h2></header>
   <div class="pvp-score"><span>攻撃の適性スコア</span><strong>${number(score)}</strong></div>
   <dl class="pvp-metrics"><div><dt>攻撃力補正</dt><dd>${percent(result.total)}</dd></div><div><dt>与ダメージ補正</dt><dd>${percent(damage)}</dd></div><div><dt>編成ボーナス</dt><dd>${percent(bonus.total)}</dd></div><div><dt>得意兵種効率</dt><dd>${number(factors.efficiency * 100)}%</dd></div><div><dt>属性相性</dt><dd>×${number(factors.elementAffinity)}</dd></div><div><dt>兵種相性</dt><dd>×${number(factors.troopAffinity)}</dd></div></dl>
   ${unknown ? `<p class="hint">Lv・能力値の未確認 ${unknown}件。判明分で比較しています。</p>` : ''}
   <div class="actions">${action('save','編成を保存','','class="primary"')}<a href="#progress">編成ライブラリ →</a></div>
   ${disclosure('result','効果の内訳・計算方法',`<div class="pvp-result-details">${groups.join('')}</div>
     <p class="hint">スコアは攻撃力補正・与ダメージ補正・編成ボーナス・得意兵種効率・通常攻撃／反撃の相性を掛け合わせた比較値です。敵の防御・兵士数・チャージ威力や回転率は採点対象外です。</p>
     <p class="hint">出典 PC版 DeckBonus・FieldSetting・SoldierOperationEfficiency・Ability、ゲーム内ヘルプ「部隊編成」「属性」「アビリティ」。</p>`)}
   </section>${chargeSummary(result.charge,esc)}</aside>`;
 }
 function page(navigation) {
  draft ??= initial();
  const model = prepare();
  return `<div data-pvp><div class="page-heading"><div><h1>種族別攻撃力シミュレーター</h1><p class="subtitle">リーダーの属性・得意兵種に合わせて、対人部隊を組みます。</p></div></div>
   <div class="pvp-mode-bar">${navigation}${model.leader ? action('result','試算結果へ ↓','','class="quiet small pvp-result-jump"') : ''}</div>
   <div class="pvp-layout"><div class="pvp-build">${leaderPanel(model)}${secondPanel(model)}${model.leader ? conditionsPanel(model)+gearPanel(model)+memoryPanel(model) : ''}</div>${resultPanel(model)}</div></div>`;
 }
 function update(root, control) {
  const descriptor = ox => [ox.dataset.pvpAction,ox.dataset.pvpSelect,ox.dataset.value].join('|');
  const active = descriptor(control);
  const scroll = window.scrollY;
  for (const rail of root.querySelectorAll('[data-pvp-rail]')) railOffsets.set(rail.dataset.pvpRail,rail.scrollLeft);
  for (const details of root.querySelectorAll('[data-pvp-details]')) detailState.set(details.dataset.pvpDetails,details.open);
  const nav = root.querySelector('.attack-mode').outerHTML;
  // The selected cards keep their place when the short lists and scores update.
  root.outerHTML = page(nav);
  const next = $('[data-pvp]');
  for (const rail of next.querySelectorAll('[data-pvp-rail]')) rail.scrollLeft = railOffsets.get(rail.dataset.pvpRail) || 0;
  [...next.querySelectorAll('[data-pvp-action],[data-pvp-select]')].find(el => descriptor(el) === active)?.focus({preventScroll:true});
  window.scrollTo({top:scroll,behavior:'instant'});
 }
 function save() {
  const {leader,second,args,equippedGear,equippedMemories} = prepare();
  if (!leader) return;
  const settings = {
   battle: 'pvp', race: '悪魔', grade: draft.grade, boss: '', tab: 'hero', troop: args.context.troop,
   attackType: draft.attackType, chargeEffects: draft.chargeEffects, enemyElement: draft.enemyElement || 'auto',
   owned: draft.gearSource === 'owned' && draft.memorySource === 'owned',
   heroes: [leader.id,second?.id || '',''], heroSettings: draft.heroSettings,
   gear: Object.fromEntries(Object.entries(equippedGear).filter(([,g]) => g).map(([k,g]) => [k,g.key])),
   memories: Array.from({length:3},(_,i) => equippedMemories[i]?.key || ''), thirdMemory: draft.memoryCount === 3,
   drops: Object.fromEntries(args.drops.map(d => [d.abilityId,d.id])),
   base: args.base, pvp: {
    gearSource: draft.gearSource, memorySource: draft.memorySource,
    enemyTroop: draft.enemyTroop, autoTroop: draft.troop === 'auto',
   },
  };
  const result = evaluatePvp(args);
  saveParty('attack',settings,{total:result.score,unknown:result.unknown});
 }
 function load(settings) {
  reset();
  const {pvp} = settings;
  Object.assign(draft,{
   leader: settings.heroes[0], second: settings.heroes[1], gear: settings.gear, memories: settings.memories,
   heroSettings: settings.heroSettings, drops: settings.drops, grade: settings.grade,
   memoryCount: settings.thirdMemory ? 3 : 2, gearSource: pvp.gearSource, memorySource: pvp.memorySource,
   troop: pvp.autoTroop ? 'auto' : settings.troop, enemyTroop: pvp.enemyTroop,
   enemyElement: settings.enemyElement === 'auto' ? '' : settings.enemyElement,
   attackType: settings.attackType, chargeEffects: settings.chargeEffects, includeBase: settings.base.mode !== 'none',
  });
 }
 document.addEventListener('click',e => {
  const b = e.target.closest('[data-pvp-action]'), root = b?.closest('[data-pvp]');
  if (!root) return;
  const {pvpAction:key,value} = b.dataset;
  if (key === 'save') {
   try { save(); } catch (err) { toast(err.message); }
   return;
  }
  if (key === 'result') {
   const title = $('#pvp-result-title');
   title?.focus({preventScroll:true});
   title?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
   return;
  }
  if (key === 'scroll') {
   const rail = document.getElementById(b.getAttribute('aria-controls'));
   rail.scrollBy({left:Number(value)*Math.max(110,rail.clientWidth*.8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
   return;
  }
  if (key === 'leader') {
   if (draft.second === value) draft.second = draft.leader;
   draft.leader = value;
   root.querySelector('[data-pvp-rail="second"]')?.scrollTo(0,0);
  } else if (key === 'second') draft.second = value;
  else if (key === 'clear-second') draft.second = '';
  else if (key === 'gear') draft.gear[draft.gearSlot] = value;
  else if (key === 'clear-gear') delete draft.gear[draft.gearSlot];
  else if (key === 'memory') {
   const {items} = prepare();
   const allowed = pvpMemoryOptions(items.memories,draft.memories,draft.memorySlot,draft.memoryCount);
   if (allowed.some(m => m.key === value)) draft.memories[draft.memorySlot] = value;
  } else if (key === 'clear-memory') draft.memories[draft.memorySlot] = '';
  else if (key === 'gear-slot') { draft.gearSlot = value; draft.showGear = false; }
  else if (key === 'memory-slot') { draft.memorySlot = Number(value); draft.showMemory = false; }
  else if (key === 'memory-count') {
   draft.memoryCount = Number(value);
   draft.memorySlot = Math.min(draft.memorySlot,draft.memoryCount-1);
  } else if (key === 'more-gear') draft.showGear = !draft.showGear;
  else if (key === 'more-memory') draft.showMemory = !draft.showMemory;
  update(root,b);
 });
 document.addEventListener('change',e => {
  const t = e.target, key = t.dataset.pvpSelect, root = key && t.closest('[data-pvp]');
  if (!root) return;
  const [kind,id,k] = key.split(':');
  if (kind === 'drop') draft.drops[id] = t.value;
  else if (['skill','active','stacks'].includes(kind)) {
   const s = draft.heroSettings[id] ??= {levels:{},enabled:{},stacks:0};
   if (kind === 'stacks') s.stacks = Number(t.value);
   if (kind === 'skill') s.levels[k] = Number(t.value);
   if (kind === 'active') s.enabled[k] = t.checked;
  } else {
   draft[key] = t.type === 'checkbox' ? t.checked : key === 'grade' ? Number(t.value) : t.value;
   if (key === 'gearSource') { draft.gear = {}; draft.showGear = false; }
   if (key === 'memorySource') { draft.memories = ['', '', '']; draft.showMemory = false; }
   if (['element','heroTroop','rarity','ownedHeroes','leaderSort'].includes(key)) root.querySelector('[data-pvp-rail="leader"]')?.scrollTo(0,0);
   if (['ownedHeroes','secondSort','attackType','enemyElement','enemyTroop','troop','chargeEffects'].includes(key)) root.querySelector('[data-pvp-rail="second"]')?.scrollTo(0,0);
  }
  update(root,t);
 });
 return {page,reset,load};
}
