const japanCalendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'});

export function japanDate(now=Date.now()) {
 return japanCalendar.format(now);
}

export function releaseLabel(record,today=japanDate(),now=Date.now()) {
 if(record.releaseDate){
  const pending=record.releaseDate>today||record.releaseDate===today&&Date.parse(record.releaseAt)>now;
  const time=record.releaseAt?.slice(11,16);
  return record.releaseDate+(pending&&time?' '+time:'')+(pending?' 追加予定':' 実装');
 }
 if(record.firstSeenOn)return record.firstSeenOn+' 収録（実装日未確認）';
 return '実装日未確認';
}

export function sortCharactersByRelease(records,direction='newest') {
 const sign=direction==='oldest'?-1:1;
 return [...records].sort((a,b)=>{
  const aKnown=Number.isFinite(a.releaseOrder),bKnown=Number.isFinite(b.releaseOrder);
  if(!aKnown||!bKnown)return Number(bKnown)-Number(aKnown);
  return sign*(a.releaseOrder-b.releaseOrder);
 });
}

export function sortMemories(records,direction='desc') {
 const sign=direction==='asc'?1:-1;
 return [...records].sort((a,b)=>{
  const aDate=a.releaseDate||a.firstSeenOn,bDate=b.releaseDate||b.firstSeenOn;
  if(!aDate||!bDate)return Number(!aDate)-Number(!bDate)||a.masterId-b.masterId;
  return sign*aDate.localeCompare(bDate)||Number(!a.releaseDate)-Number(!b.releaseDate)||sign*(a.masterId-b.masterId);
 });
}
