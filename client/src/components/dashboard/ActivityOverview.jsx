import { useState } from 'react';
import { Flame, Target, Trophy, CalendarDays, CalendarSync, Code2 } from 'lucide-react';
import { BarChart, CartesianGrid, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { dayOffset, dateKey } from '../../utils/activity';
export default function ActivityOverview({stats, goal, onGoalChange, saving}) {
  const now=new Date();
  const summary = stats.activity;
  const [compare, setCompare] = useState(false);
  const [draft,setDraft]=useState(null);
  const end=dayOffset(now,6-((now.getDay()+6)%7));
  const cells=Array.from({length:182},(_,i)=>{const d=dayOffset(end,i-181);const key=dateKey(d);return {key,future:key>dateKey(now),count:summary.counts.get(key)||0};});
  const cards=[[Code2,'Total solved',stats.totalSolved,'All recorded solves',''],[CalendarSync,'Pending revisions',stats.revisionsPending,'Ready to review','warning-icon'],[Flame,'Current streak',summary.current+' days','Keep the momentum','warning-icon'],[Trophy,'Longest streak',summary.longest+' days','Personal best','indigo-icon'],[Target,'Daily target',summary.today+' / '+goal,'Problems today',''],[CalendarDays,'Last 7 days',summary.weeklyTotal,'Recorded solves','indigo-icon']];
  return <>
    <div className="bento-stats">{cards.map(([Icon,label,value,sub,tone])=><section className="glass bento-stat" key={label}><div className="bento-stat-top"><span>{label}</span><div className={'bento-icon '+tone}><Icon size={17}/></div></div><strong>{value}</strong><small>{sub}</small></section>)}</div>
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
      <section className="glass week2-panel"><div className="weekly-heading">
          <h3>Weekly activity</h3>
          <button className="btn btn-outline" aria-pressed={compare} onClick={() => setCompare(!compare)}>
            {compare ? 'Hide comparison' : 'Compare weeks'}
          </button>
        </div>
        <p className="week2-muted">{summary.weeklyTotal} in the last 7 days · {summary.previousTotal} in the previous 7 days</p>
        {summary.weeklyTotal === 0 && !(compare && summary.previousTotal) ?<div className="weekly-empty"><Target size={32}/><strong>A fresh week to build momentum</strong><p>Record your next solved problem to start filling this chart.</p></div>:<div style={{height:180,minWidth:0}}><ResponsiveContainer width="100%" height="100%"><BarChart data={summary.week}>
              <CartesianGrid vertical={false} stroke="transparent" strokeDasharray="3 5" />
              <XAxis dataKey="day" fontSize={11} stroke="var(--text-secondary)" tickLine={false} axisLine={false}/><YAxis allowDecimals={false} width={32} stroke="var(--text-secondary)" tickLine={false} axisLine={false}/><Tooltip contentStyle={{background:'var(--bg-secondary)',color:'var(--text-primary)'}}/>{compare && <Bar dataKey="previous" name="Previous 7 days" fill="var(--accent-secondary)" isAnimationActive={false} radius={[4,4,0,0]}/>}<Bar isAnimationActive={false} dataKey="count" name="Recorded solves" fill="var(--accent-primary)" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div>}</section>
    </div>
    <section className="glass week2-panel week2-heatmap"><h3>Activity calendar</h3><p className="week2-muted">Last 26 calendar weeks · local dates · recorded solves only</p><div className="heatmap-scroll"><div className="heatmap-days" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></div><div className="heatmap-calendar"><div className="heatmap-months">{Array.from({length:26},(_,i)=>{const d=dayOffset(end,i*7-181);const prev=dayOffset(d,-7);return <span key={i}>{i===0||d.getMonth()!==prev.getMonth()?d.toLocaleDateString(undefined,{month:"short"}):""}</span>;})}</div><div className="heatmap-grid">{cells.map(c=><div key={c.key} className={'heat-cell level-'+(c.future?'future':Math.min(c.count,4))} title={c.key+': '+(c.future?'Future date':c.count+' recorded solves')} aria-label={c.key+': '+c.count+' recorded solves'}/>)}</div></div></div><div className="heat-legend">Less {[0,1,2,3,4].map(n=><span key={n} className={'heat-cell level-'+n}/>)} More</div><p className="week2-muted">Historical activity is estimated from submission, solve or creation dates; deleted problems and past revisions are not counted.</p></section>
  </>;
}
