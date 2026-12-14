import { useMemo, useState } from 'react';
import { Flame, Target, Trophy, CalendarDays } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { activitySummary, dayOffset, dateKey } from '../../utils/activity';
export default function ActivityOverview({problems, goal, onGoalChange, saving}) {
  const now=new Date();
  const summary=useMemo(()=>activitySummary(problems),[problems]);
  const [draft,setDraft]=useState(null);
  const end=dayOffset(now,6-((now.getDay()+6)%7));
  const cells=Array.from({length:182},(_,i)=>{const d=dayOffset(end,i-181);const key=dateKey(d);return {key,future:key>dateKey(now),count:summary.counts.get(key)||0};});
  const cards=[[Flame,'Current streak',summary.current+' days'],[Trophy,'Longest streak',summary.longest+' days'],[Target,'Daily goal',summary.today+' / '+goal],[CalendarDays,'Last 7 days',summary.weeklyTotal+' problems']];
  return <>
    <div className="week2-metrics">{cards.map(([Icon,label,value])=><section className="glass week2-metric" key={label}><Icon size={22} className="text-accent"/><span>{label}</span><strong>{value}</strong></section>)}</div>
    <div className="week2-grid">
      <section className="glass week2-panel">
        <h3>Daily target</h3><p className="week2-muted">Recorded solves today</p>
        <progress max={goal} value={Math.min(summary.today,goal)} aria-label="Daily goal progress"/>
        <p>{summary.today>=goal?'Daily goal reached!':(goal-summary.today)+' problems to go'}</p>
        <form className="week2-goal" onSubmit={e=>{e.preventDefault();onGoalChange(Number(draft??goal));setDraft(null);}}>
          <label htmlFor="daily-goal">Problems per day</label>
          <input id="daily-goal" className="form-input" type="number" min="1" max="100" required value={draft??goal} onChange={e=>setDraft(e.target.value)}/>
          <button className="btn btn-accent" disabled={saving}>Save goal</button>
        </form>
      </section>
      <section className="glass week2-panel"><h3>Weekly activity</h3><div style={{height:180,minWidth:0}}><ResponsiveContainer width="100%" height="100%"><BarChart data={summary.week}><XAxis dataKey="day" fontSize={11}/><YAxis allowDecimals={false} width={32}/><Tooltip contentStyle={{background:'var(--bg-secondary)',color:'var(--text-primary)'}}/><Bar dataKey="count" name="Recorded solves" fill="var(--accent-primary)" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div></section>
    </div>
    <section className="glass week2-panel week2-heatmap"><h3>Activity calendar</h3><p className="week2-muted">Last 26 calendar weeks · local dates · recorded solves only</p><div className="heatmap-scroll"><div className="heatmap-days" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></div><div className="heatmap-grid">{cells.map(c=><div key={c.key} className={'heat-cell level-'+(c.future?'future':Math.min(c.count,4))} title={c.key+': '+(c.future?'Future date':c.count+' recorded solves')} aria-label={c.key+': '+c.count+' recorded solves'}/>)}</div></div><div className="heat-legend">Less {[0,1,2,3,4].map(n=><span key={n} className={'heat-cell level-'+n}/>)} More</div><p className="week2-muted">Historical activity is estimated from submission, solve or creation dates; deleted problems and past revisions are not counted.</p></section>
  </>;
}
