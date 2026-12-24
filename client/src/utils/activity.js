export function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
export function dayOffset(date, offset) { const d=new Date(date); d.setDate(d.getDate()+offset); return d; }
export function asDate(value) {
  if (value == null) return null;
  const d = value?.toDate ? value.toDate() : new Date(value);
  return Number.isFinite(d.getTime()) ? d : null;
}
export function activitySummary(problems, now = new Date()) {
  const counts = new Map();
  for (const p of problems) {
    if (!['Solved','Revision'].includes(p.status)) continue;
    const d=asDate(p.submittedAt ?? p.solvedAt ?? p.createdAt);
    if (!d || dateKey(d)>dateKey(now)) continue;
    const key=dateKey(d); counts.set(key,(counts.get(key)||0)+1);
  }
  const today=dateKey(now);
  let current=0, longest=0, run=0, previous=null;
  for(const key of [...counts.keys()].sort()) {
    const [y,m,d]=key.split('-').map(Number);
    const date=new Date(y,m-1,d);
    run=previous===dateKey(dayOffset(date,-1))?run+1:1;
    longest=Math.max(longest,run); previous=key;
  }
  let cursor=counts.has(today)?now:dayOffset(now,-1);
  while(counts.has(dateKey(cursor))) { current++; cursor=dayOffset(cursor,-1); }
  const week=Array.from({length:7},(_,i)=>{const d=dayOffset(now,i-6);return {day:d.toLocaleDateString(undefined,{weekday:'short'}),count:counts.get(dateKey(d))||0};});
  const previousTotal = week.reduce((total, day, i) => {
    const previousCount = counts.get(dateKey(dayOffset(now, i - 13))) || 0;
    day.previous = previousCount;
    return total + previousCount;
  }, 0);
  return {previousTotal,counts,current,longest,today:counts.get(today)||0,week,weeklyTotal:week.reduce((sum,d)=>sum+d.count,0)};
}
