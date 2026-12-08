import {gameImages} from './game-image-paths.js?v=20261209';
// Equipment correspondence: supplied Excel, レイド装備. Null means no released slot
// in the checked source set, not a missing database record. Checked 2026-09-28.
export const RAID_SLOTS=['武器','頭部','身体','脚部','装飾'];
const boss=(id,name,race,gear,source,imageSource,extra={})=>({id,name,race,gear,source,imageSource,image:gameImages.raids[id]||`assets/raids/${id}.${['malacoda','chiliat'].includes(id)?'jpg':'png'}`,...extra});
export const RAID_BOSSES=[
 boss('malacoda','マラコーダ','悪魔',['equipment-cb4f57d39f3640','equipment-2886b7dc74547d','equipment-3023dd33e6429d','equipment-7a77bc25ba4a2b','equipment-75c281c5f9a555'],'https://kamigame.jp/emberstoria/page/346296715009114641.html','https://www.jp.square-enix.com/emberstoria/'),
 boss('chiliat','チリアット','超獣',['equipment-26d3a583962f3a','equipment-9544bff66820a5','equipment-fb2a0fbd3edb2b','equipment-2156f9bf22c5bb','equipment-ee36e3e1ae5fe8'],'https://kamigame.jp/emberstoria/page/361102964208707119.html','https://www.jp.square-enix.com/emberstoria/'),
 boss('eclipse','エクリプス','堕天',[null,'equipment-3c3c7ffbe68a25','equipment-5d547244e613de','equipment-f156bd6f233c4f','equipment-8c931f0b7aca11'],'https://note.com/ootori_mineha/n/n04cb31310246','https://kamigame.jp/emberstoria/page/381409561128494771.html'),
 boss('magatsu','禍ツ神千刃','妖魔',['equipment-789c4b80c42692',null,'equipment-2b7db5e946eab6','equipment-44c11c1066f679','equipment-af02a1d6a26bc2'],'https://note.com/ootori_mineha/n/nc9b2a0d5c35e','https://kamigame.jp/emberstoria/page/395021699696874205.html'),
 boss('malboro','モルボル','不浄',['equipment-7bbdc1430f3b3a','equipment-1ff13faae2d075','equipment-fef9a5eb669661','equipment-8cc94b4c951200','equipment-7b45f3db7e746e'],'https://note.com/ootori_mineha/n/n05277a144b1f','https://kamigame.jp/emberstoria/page/372681457153379523.html'),
 boss('jormungand','ヨルムンガンド','竜',[null,'equipment-a420318a963a01','equipment-97f2b0d381cf5a','equipment-98bcfa95dbe2da','equipment-d52beef044b705'],'https://note.com/ootori_mineha/n/n2b72251abbbe','https://faranerk.hatenablog.com/entry/2026/04/20/205259'),
 boss('geryon','ゲーリュオーン','精霊',['equipment-pc-20071','equipment-pc-20072','equipment-pc-20073','equipment-pc-20074',null],null,null,{raidOnly:true,thumbnail:'assets/game/monster-thumbnail-00050.png'}),
];
// Additional accessories confirmed in the PC Equipment master (20006 / 20016).
export const RAID_EXTRA_GEAR={malacoda:['equipment-d1b910cf47b734'],chiliat:['equipment-pc-20016']};
const byEquipment=new Map(RAID_BOSSES.flatMap(b=>[...b.gear,...(RAID_EXTRA_GEAR[b.id]||[])].filter(Boolean).map(id=>[id,b])));
export const raidBossFor=id=>byEquipment.get(id)||null;
export function raidBadge(record,esc){if(isSpecialGear(record))return `<a class="raid-badge guardian-badge" href="#raids" data-action="raid-index">◇ 特殊武具 · G6でサブ3枠</a>`;const b=raidBossFor(record.id);return b||record.raid==='yes'?`<a class="raid-badge" href="#raids" data-action="raid-index">◆ レイド武具${b?' · '+esc(b.name):''}</a>`:'';}

// User-confirmed special equipment: Guardian motif, not raid-material equipment.
export const GUARDIAN_GEAR=['equipment-cb10930b422891','equipment-d412bf1bb736ce','equipment-a7f0cb806ec093','equipment-cb7c3c9a0271c3','equipment-2a3bca30311f9f'];
export const isGuardianGear=record=>GUARDIAN_GEAR.includes(typeof record==='string'?record:record.id);
export const SEA_KINGDOM_GEAR=['equipment-pc-40011','equipment-pc-40012','equipment-pc-40013','equipment-pc-40014','equipment-pc-40015'];
export const isSpecialGear=record=>isGuardianGear(record)||SEA_KINGDOM_GEAR.includes(typeof record==='string'?record:record.id);
export const hasThirdSubSlot=record=>isSpecialGear(record)||record.raid==='yes'||!!raidBossFor(record.id);
