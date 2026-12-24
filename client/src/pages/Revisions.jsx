import AddProblemModal from '../components/problems/AddProblemModal';
import { Link } from 'react-router-dom';
import { intervalDays, ratings, reviewQueue } from '../utils/revisions';
import useToday from '../utils/useToday';
import Skeleton from '../components/ui/Skeleton';
import { useToast } from '../components/ui/ToastProvider';
import { useState, useEffect } from 'react';
import { Plus, Search, ExternalLink, Filter, Edit2, Star } from 'lucide-react';
import EditProblemModal from '../components/problems/EditProblemModal';
import { useAuth } from '../context/AuthContext';
import { getUserProblems, updateProblemStatus, markRevision } from '../firebase/services';

const Revisions = () => {
  const notify=useToast();
  const { currentUser } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [problems, setProblems] = useState([]);
  const [editingProblem, setEditingProblem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [difficultyFilter, setDifficultyFilter] = useState('All');

  useEffect(() => {
    const fetchProblems = async () => {
      if (!currentUser) return;
      try {
        const data = await getUserProblems(currentUser.uid);
        setProblems(data);
      } catch (error) {
        console.error("Failed to fetch problems", error);
        setLoadError(true);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProblems();
  }, [currentUser]);

  const handleEditProblem = (updatedProblem) => {
    setProblems(old=>old.map(p=>p.id===updatedProblem.id?updatedProblem:p)); notify('Problem updated');
  };

  const today = useToday();
  const [queue, setQueue] = useState('Due');
  const [saving, setSaving] = useState(null);

  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const candidates = problems.filter(p => p.status !== 'Revision');

  function showAdded(problem) {
    setProblems(old => [problem, ...old.filter(p => p.id !== problem.id)]);
    setQueue('Due');
    setSearchTerm('');
    setDifficultyFilter('All');
    setAdding(false);
    setSelectedId('');
    notify('Added to today’s revisions');
  }

  async function saveWithSession(write) {
    try {
      return await write();
    } catch (error) {
      if (error.code !== 'permission-denied') throw error;
      // Retry only a rejected operation, never an ambiguous network failure.
      await currentUser.getIdToken(true);
      return write();
    }
  }

  async function addExisting() {
    const problem = candidates.find(p => p.id === selectedId);
    if (!problem || saving) return;
    setSaving(problem.id);
    try {
      await saveWithSession(() => updateProblemStatus(currentUser.uid, problem.id, { status: 'Revision' }));
      showAdded({ ...problem, status: 'Revision', reviewDays: undefined, confidence: undefined });
    } catch (error) {
      notify('Could not add revision. ' + error.message, 'error');
    } finally {
      setSaving(null);
    }
  }

  const recordReview = async (problem, rating) => {
    if (saving) return;
    setSaving(problem.id);
    try {
      const changes = await saveWithSession(() => markRevision(currentUser.uid, problem, rating));
      setProblems(old => old.map(p => p.id === problem.id ? { ...p, ...changes } : p));
      notify(rating === 'Done' ? 'Revision complete' :
        'Next review in ' + changes.reviewDays + (changes.reviewDays === 1 ? ' day' : ' days'));
    } catch (error) {
      notify('Could not save review. ' + error.message, 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleToggleFavourite = async (problem) => {
    const newFavStatus = !problem.isFavourite;
    try {
      await updateProblemStatus(currentUser.uid, problem.id, { isFavourite: newFavStatus });
      setProblems(old=>old.map(p=>p.id===problem.id?{...p,isFavourite:newFavStatus}:p)); notify(newFavStatus?'Added to favourites':'Removed from favourites');
    } catch (error) {
      notify("Failed to update favourite status: " + error.message,'error');
    }
  };

  const getDifficultyColor = (diff) => {
    switch(diff) {
      case 'Easy': return 'var(--success)';
      case 'Medium': return 'var(--warning)';
      case 'Hard': return 'var(--danger)';
      default: return 'var(--text-secondary)';
    }
  };

  const getDifficultyBg = (diff) => {
    switch(diff) {
      case 'Easy': return 'var(--diff-easy-bg)';
      case 'Medium': return 'var(--diff-medium-bg)';
      case 'Hard': return 'var(--diff-hard-bg)';
      default: return 'transparent';
    }
  };

  const matches = reviewQueue(problems, today).filter(({ problem: p }) => {
    const matchesSearch = String(p.title||'').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          String(p.topic||'').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
    return matchesSearch && matchesDifficulty;
  });

  const queues = {
    Due: matches.filter(row => row.group !== 'Upcoming'),
    Overdue: matches.filter(row => row.group === 'Overdue'),
    Today: matches.filter(row => row.group === 'Today'),
    Upcoming: matches.filter(row => row.group === 'Upcoming'),
  };
  const filteredProblems = queues[queue];

  if (loadError) return <div className="content-wrapper" role="alert">Unable to load your data. <button className="btn btn-outline" onClick={() => window.location.reload()}>Retry</button></div>;

  return (
    <div className="content-wrapper">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '2rem' }}>Revisions</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Rate your recall to schedule another review. Choose Done to mark a problem solved.</p>
        </div>
        <button className="btn btn-accent" disabled={isLoading || !!saving}
          aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Plus size={18}/> Add revision
        </button>
      </div>

      {adding && (
        <section className="glass" aria-label="Add a revision"
          style={{ display: 'flex', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap', padding: '1rem', marginBottom: '1rem' }}>
          {candidates.length > 0 && <>
            <select aria-label="Existing problem" className="form-input" style={{ flex: '1 1 15rem', minWidth: 0 }}
              value={selectedId} disabled={!!saving} onChange={event => setSelectedId(event.target.value)}>
              <option value="">Choose an existing problem</option>
              {candidates.map(p => <option key={p.id} value={p.id}>{p.title} · {p.platform}</option>)}
            </select>
            <button className="btn btn-accent" disabled={!selectedId || !!saving} onClick={addExisting}>
              Add to today
            </button>
          </>}
          <button className="btn btn-outline" disabled={!!saving} onClick={() => setCreating(true)}>
            New problem
          </button>
        </section>
      )}
      {creating && <AddProblemModal revision isOpen onClose={() => setCreating(false)} onAdd={showAdded}/>}

      <div className="glass" style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Search revisions..." 
              className="form-input"
              style={{ paddingLeft: '2.5rem', backgroundColor: 'var(--bg-primary)' }}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            className={`btn ${showFilters ? 'btn-primary' : 'btn-outline'}`} 
            style={{ padding: '0.75rem 1rem' }}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={18} /> Filters
          </button>
        </div>

        <div role="group" aria-label="Review schedule" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {Object.entries(queues).map(([name, rows]) => (
            <button key={name} aria-pressed={queue === name}
              className={'btn ' + (queue === name ? 'btn-primary' : 'btn-outline')}
              onClick={() => setQueue(name)}>
              {name === 'Due' ? 'All due' : name} · {rows.length}
            </button>
          ))}
        </div>
        {showFilters && (
          <div style={{ display: 'flex', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Difficulty:</label>
              <select 
                className="form-input" 
                style={{ width: 'auto', padding: '0.4rem 1rem' }}
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="glass" style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="problem-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-tertiary)' }}>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Title</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Platform</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Difficulty</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Topic</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Recall and actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                    <Skeleton rows={4}/>
                  </td>
                </tr>
              ) : filteredProblems.length > 0 ? (
                filteredProblems.map(({problem, due, group}) => (
                  <tr key={problem.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color 0.2s' }} className="table-row">
                    <td style={{ padding: '1rem', fontWeight: 500 }}>
                      {problem.title}
                      <div style={{ fontSize: '0.85rem', color: group === 'Overdue' ? 'var(--danger)' : 'var(--text-secondary)' }}>
                        <span className="due-badge" data-group={group}>{group}</span> · {due.toLocaleDateString()} · Reviews {problem.revisionCount ?? 0}
                        {problem.confidence && ' · ' + problem.confidence}
                      </div>
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{problem.platform}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.75rem', 
                        borderRadius: '9999px', 
                        fontSize: '0.85rem',
                        fontWeight: 500,
                        color: getDifficultyColor(problem.difficulty),
                        backgroundColor: getDifficultyBg(problem.difficulty)
                      }}>
                        {problem.difficulty}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.5rem', 
                        borderRadius: 'var(--radius-sm)', 
                        fontSize: '0.85rem',
                        backgroundColor: 'var(--bg-tertiary)',
                        border: '1px solid var(--border-color)'
                      }}>
                        {problem.topic}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div role="group" aria-label={'Review ' + problem.title}
                          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem', minWidth: '13rem' }}>
                          {(group === 'Upcoming' ? ['Done'] : [...ratings, 'Done']).map(rating => (
                            <button data-rating={rating} key={rating} className="btn btn-outline" disabled={!!saving}
                              style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                              onClick={() => recordReview(problem, rating)}>
                              {rating}{rating !== 'Done' && ' · ' + intervalDays(problem.reviewDays ?? 0, rating) + 'd'}
                            </button>
                          ))}
                      </div>
                      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                        <button 
                          onClick={() => handleToggleFavourite(problem)}
                          style={{ background: 'transparent', color: problem.isFavourite ? 'var(--warning)' : 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }}
                          title={problem.isFavourite ? "Remove from Favourites" : "Add to Favourites"}
                          className="hover:text-warning"
                        >
                          <Star size={18} fill={problem.isFavourite ? 'var(--warning)' : 'none'} />
                        </button>
                        <button 
                          disabled={saving === problem.id} onClick={() => setEditingProblem(problem)}
                          style={{ background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }}
                          title="Edit Problem"
                          className="hover:text-accent"
                        >
                          <Edit2 size={18} />
                        </button>
                        {problem.url ? (
                          <a href={problem.url} target="_blank" rel="noreferrer" style={{ color: 'var(--text-tertiary)', padding: '0.25rem' }} title="View External">
                            <ExternalLink size={18} className="hover:text-accent" />
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-tertiary)', opacity: 0.5, padding: '0.25rem' }}><ExternalLink size={18} /></span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                    {searchTerm || difficultyFilter !== 'All' ? 'No matching reviews in this queue.' :
                      queue === 'Due' ? 'All caught up. Use Add revision to schedule another problem.' :
                      'No reviews in this queue.'}
                    <div className="empty-action"><Link to="/problems" className="btn btn-outline">Browse problems</Link></div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <EditProblemModal 
        isOpen={!!editingProblem} 
        onClose={() => setEditingProblem(null)} 
        onEdit={handleEditProblem}
        problem={editingProblem}
      />
    </div>
  );
};

export default Revisions;
