import { reviewQueue } from '../utils/revisions';
import useToday from '../utils/useToday';
import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import ActivityOverview from '../components/dashboard/ActivityOverview';
import Skeleton from '../components/ui/Skeleton';
import { useToast } from '../components/ui/ToastProvider';
import { Link } from 'react-router-dom';
import { getUserPreferences, updateUserPreferences, getUserProblems } from '../firebase/services';
import { activitySummary } from '../utils/activity';
import { ArrowRight } from 'lucide-react';
import ProgressCharts from '../components/dashboard/ProgressCharts';
import InsightsCard from '../components/dashboard/InsightsCard';

const Dashboard = () => {
  const { currentUser } = useAuth();
  const [problems, setProblems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const notify=useToast();
  const [goal,setGoal]=useState(5);
  const [saving,setSaving]=useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const fetchProblems = async () => {
      if (!currentUser) return;
      try {
        const data = await getUserProblems(currentUser.uid);
        setProblems(data);
        try { const prefs=await getUserPreferences(currentUser.uid); if(Number.isInteger(prefs?.dailyGoal))setGoal(prefs.dailyGoal); } catch { /* default goal */ }
      } catch (error) {
        console.error("Failed to fetch problems", error);
        setLoadError(true);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProblems();
  }, [currentUser]);

  const today = useToday();
  const stats = useMemo(() => {
    const totalSolved = problems.filter(p => ['Solved','Revision'].includes(p.status)).length;
    const queue = reviewQueue(problems, today);
    const revisionsPending = queue.filter(row => row.group !== 'Upcoming').length;
    
    return {
      activity: activitySummary(problems, today),
      overdue: queue.filter(row => row.group === 'Overdue').length,
      totalSolved,
      revisionsPending
    };
  }, [problems, today]);

  if (isLoading) return <div className="content-wrapper"><Skeleton rows={6}/></div>;

  if (loadError) return <div className="content-wrapper" role="alert">Unable to load your data. <button className="btn btn-outline" onClick={() => window.location.reload()}>Retry</button></div>;

  const saveGoal=async value=>{if(!Number.isInteger(value)||value<1||value>100)return;setSaving(true);try{await updateUserPreferences(currentUser.uid,{dailyGoal:value});setGoal(value);notify('Daily goal saved');}catch{notify('Could not save daily goal','error');}finally{setSaving(false);}};
  return (
    <div className="content-wrapper week2-dashboard">
      <header className="dashboard-hero focus-panel">
        <div>
          <div className="dashboard-kicker">Today's focus</div>
          <h2>Welcome back, {currentUser?.displayName || 'User'}.</h2>
          <p>{stats.revisionsPending} due for review · <span className={stats.overdue ? 'late' : ''}>{stats.overdue} overdue</span> · {stats.activity.current}-day streak</p>
          <div className="week2-quick">
            <Link to="/problems" className="btn btn-accent">Continue practice <ArrowRight size={16}/></Link>
            <Link to="/revisions" className="btn btn-outline">{stats.revisionsPending ? 'Start revision' : 'View revisions'}</Link>
          </div>
        </div>
        <div className="focus-goal">
          <strong>{stats.activity.today} / {goal}</strong>
          <span>{stats.activity.today >= goal ? 'Goal reached!' : 'Solved today'}</span>
          <progress max={goal} value={Math.min(stats.activity.today, goal)} aria-label="Today’s progress"/>
        </div>
      </header>
      <ActivityOverview stats={stats} goal={goal} onGoalChange={saveGoal} saving={saving}/>
      <ProgressCharts problems={problems.filter(p=>['Solved','Revision'].includes(p.status))} />
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        <InsightsCard problems={problems} dueCount={stats.revisionsPending} />
      </div>
    </div>
  );
};

export default Dashboard;
