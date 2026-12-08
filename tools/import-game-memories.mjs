import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {decodeMessagePack} from './read-messagepack.mjs';
import {abilityName} from '../public/ability-names.js';
import {memoryAcquisition} from './memory-acquisition.mjs';
import {memoryAnnouncementSources} from './memory-announcement-sources.mjs';
import {datedPackGroups,masterReleaseDate} from './game-release-dates.mjs';
const files={};
const capturedAt=process.env.GAME_CAPTURE_DATE||'2026-10-03';
const read=name=>{const bytes=fs.readFileSync('.work/game-master/'+name);files[name]={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length};return decodeMessagePack(bytes);};
const source=read('Enhancer'),abilities=new Map(read('Ability').map(a=>[a[0],a]));
const acquisitionMasters={packs:read('ShopPack'),items:read('ShopItem'),shops:read('Shop'),events:read('Event'),boxes:read('Consumable')};
const packDates=datedPackGroups(read('ShopPackGroup'));
const pieces=read('Piece');
const announcements=read('Announcement');
const output='public/data/game-memories.json';
const previous=new Map((fs.existsSync(output)?JSON.parse(fs.readFileSync(output,'utf8')).records:[]).map(r=>[r.masterId,r]));
// First sighting in the November 28 import, recorded separately from in-game release.
const reviewedFirstSeen=new Map([85,86,87,89].map(id=>[id,'2026-11-28']));
const normalized=s=>s.normalize('NFKC').replace(/\s/g,'');
const datedAnnouncements=announcements.filter(a=>/開催|登場|追加/.test(a[7]||'')&&!/予告|復刻|再登場/.test(a[7])).flatMap(a=>{
 const md=a[7].match(/\((\d{1,2})\/(\d{1,2})\)/),day=masterReleaseDate(a[8]?.[0]?.[0]);
 if(!md||!day)return [];
 const year=day.slice(0,4);
 return [{date:year+'-'+md[1].padStart(2,'0')+'-'+md[2].padStart(2,'0'),source:'Announcement '+a[0],title:normalized(a[7]),text:normalized(JSON.stringify(a[10]||{}))}];
});
const omitted=source.filter(m=>!m[3]?.trim()).map(m=>m[0]);
const records=source.filter(m=>m[3]?.trim()).map(m=>{
 const effects=(m[7]||[]).map(e=>{const a=abilities.get(e[0]);if(e[-1]!==1||!a||![0,1].includes(a[1]??0)||!Number.isFinite(e[1]))throw Error('Unsupported memory effect '+m[0]);return {abilityId:e[0],name:abilityName(a[3]),unit:a[1]===1?'%':/\(秒\)$/.test(a[3])?'秒':'',value:e[1]/(a[1]===1?100:1)};});
 const imageFile='enhancer-thumbnail-'+String(m[2]).padStart(5,'0')+'.png';
 let image='';if(fs.existsSync('.work/game-images/'+imageFile)){fs.copyFileSync('.work/game-images/'+imageFile,'public/assets/game/'+imageFile);image='assets/game/'+imageFile;}
 if(!image&&fs.existsSync('public/assets/game/'+imageFile))image='assets/game/'+imageFile;
 const acquisition=memoryAcquisition(m[0],acquisitionMasters);
 const announcement=memoryAnnouncementSources[m[0]];
 if(announcement){
  const text=JSON.stringify(announcements.find(a=>a[0]===announcement.announcement)?.[10]);
  if(!text?.includes(announcement.token)||!text.includes(m[3]+'のメモリ'))throw Error('Memory acquisition announcement mismatch '+m[0]);
  acquisition.push({type:'monster',name:announcement.name,detail:announcement.detail,master:'Announcement '+announcement.announcement});
 }
 const title=normalized(m[3]);
 const tokens=[title+'のメモリ',title+'メモリ'];
 const notices=datedAnnouncements.filter(a=>tokens.some(token=>a.text.includes(token)||a.title.includes(token)));
 const packReleases=acquisition.map(a=>Number(a.master.match(/^ShopPack (\d+)$/)?.[1])).map(id=>packDates.get(id)).filter(Boolean);
 const release=[...notices,...packReleases].sort((a,b)=>a.date.localeCompare(b.date))[0];
 const guaranteed=notices.find(n=>n.title.includes(title+'メモリオーブパック')&&n.text.includes('確定で3スロット目までサブアビリティ'));
 if(guaranteed){
  for(const a of acquisition.filter(a=>a.type==='paid'))a.detail+='。生成時にサブアビリティが3枠付与（お知らせ'+guaranteed.source.split(' ')[1]+'）';
 }
 if(m[0]===89&&notices.some(n=>n.source==='Announcement 988')){
  const event=acquisition.find(a=>a.master==='Event 3053');
  if(event)event.detail+='。12/3・10・17・24の各0:00から翌日23:59まで（JST、お知らせ988）';
 }
 const firstSeenOn=previous.get(m[0])?.firstSeenOn||reviewedFirstSeen.get(m[0])||(previous.size&&!previous.has(m[0])?capturedAt:null);
 const piece=pieces.find(p=>p[-1]===2&&p[7]===m[0]);
 const generation=piece?{fragments:piece[4],ether:piece[5]?.find(c=>c[-1]===1&&c[0]===8)?.[1]??null,source:'Piece '+piece[0]}:null;
 return {id:'memory-'+m[0],masterId:m[0],releaseDate:release?.date||null,releaseSource:release?.source||null,...(firstSeenOn?{firstSeenOn}:{}),name:m[3],rarity:m[5],description:m[4]||'',mainEffects:effects,mainEffectsKnown:!!m[7]?.length,image,imageId:m[2],maxSubSlots:3,generation,acquisition,paidAvailable:acquisition.some(a=>a.type==='paid'),nonPaidAvailable:acquisition.some(a=>['event','exchange','monster'].includes(a.type)),source:'PC版 Enhancer '+m[0]+'（'+capturedAt+'取得）'};
});
const data={version:1,capturedAt,files,records,abilityNames:[...new Set([...abilities.values()].map(a=>abilityName(a[3])).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'))};
fs.writeFileSync(output,JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('artifacts/game-memory-audit.json',JSON.stringify({total:source.length,imported:records.length,unnamedExcluded:omitted,mainEffectsUnconfirmed:records.filter(r=>!r.mainEffectsKnown).map(r=>({id:r.id,name:r.name})),images:records.filter(r=>r.image).length,generationCosts:records.filter(r=>r.generation).length,paidSources:records.filter(r=>r.paidAvailable).length,eventExchangeOrMonsterSources:records.filter(r=>r.nonPaidAvailable).length,acquisitionUnconfirmed:records.filter(r=>!r.acquisition.length).map(r=>({id:r.id,name:r.name})),subAbilityCandidates:'Enhancer field 8 contains empty objects; candidate values and probabilities are not inferred.'},null,2)+'\n');
console.log({imported:records.length,unnamedExcluded:omitted.length,images:records.filter(r=>r.image).length});
