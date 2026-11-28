export function masterReleaseDate(timestamp) {
 if(timestamp?.extension!==-1||!/^[0-9a-f]{8}$/i.test(timestamp.hex))return null;
 // The master field encodes local clock time. Its paired value is the UTC
 // offset in minutes (for example 540); adding it would shift late releases.
 return new Date(parseInt(timestamp.hex,16)*1000).toISOString().slice(0,10);
}

export function heroReleaseDates(announcements) {
 const releases=new Map();
 const ordered=[...announcements].sort((a,b)=>a[0]-b[0]);
 for(const announcement of ordered) {
  const title=(announcement[7]||'').normalize('NFKC');
  if(/予告|復刻|再登場/.test(title))continue;
  const name=title.match(/新エンバース\s*『([^』]+)』.*登場/)?.[1];
  const date=masterReleaseDate(announcement[8]?.[0]?.[0]);
  if(name&&date&&!releases.has(name))releases.set(name,date);
 }
 // The initial Lightning release is part of the collaboration announcement.
 const collab=announcements.find(a=>a[0]===945);
 const date=masterReleaseDate(collab?.[8]?.[0]?.[0]);
 if(date&&JSON.stringify(collab[10]).includes('ライトニング'))releases.set('ライトニング',date);
 return releases;
}

export function datedPackGroups(groups) {
 const releases=new Map();
 for(const group of groups) {
  const schedules=Array.isArray(group[8])?group[8]:[group[8]];
  for(const row of schedules) {
   const window=row?.[1];
   if(window?.[-1]!==1)continue;
   const dates=(window[0]||[]).map(w=>masterReleaseDate(w[0]?.[0])).filter(Boolean).sort();
   const date=dates[0];
   if(!date)continue;
   const packs=Array.isArray(row[4])?row[4]:[row[4]];
   for(const pack of packs) {
    if(!Number.isInteger(pack?.[0]))continue;
    const previous=releases.get(pack[0]);
    if(!previous||date<previous.date)releases.set(pack[0],{date,source:'ShopPackGroup '+group[0]+' / ShopPack '+pack[0]});
   }
  }
 }
 return releases;
}
