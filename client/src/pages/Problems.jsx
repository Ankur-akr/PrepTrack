import Skeleton from '../components/ui/Skeleton';
import { useToast } from '../components/ui/ToastProvider';
import { asDate } from '../utils/activity';
import usePageAction from '../utils/usePageAction';
import { useRef, useState, useEffect } from 'react';
import { ListChecks, Search, Plus, ExternalLink, Filter, Edit2, Trash2, Star } from 'lucide-react';
import AddProblemModal from '../components/problems/AddProblemModal';
import EditProblemModal from '../components/problems/EditProblemModal';
import { useAuth } from '../context/AuthContext';
import { getUserProblems, deleteProblem, updateProblemStatus } from '../firebase/services';

const Problems = () => {
  const { currentUser } = useAuth();
  const notify=useToast();
  const [platformFilter,setPlatformFilter]=useState('All');
  const [topicFilter,setTopicFilter]=useState('All');
  const [sortBy,setSortBy]=useState('newest');
  const [page,setPage]=useState(1);
  const [pageSize,setPageSize]=useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [problems, setProblems] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const search = useRef(null);
  usePageAction(() => setIsModalOpen(true), search);
  const [editingProblem, setEditingProblem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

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

  const handleAddProblem = (newProblem) => {
    setProblems(old=>[newProblem,...old]); notify('Problem added'); setPage(1);
  };

  const handleEditProblem = (updatedProblem) => {
    setProblems(old=>old.map(p=>p.id===updatedProblem.id?updatedProblem:p)); notify('Problem updated');
  };

  const handleDeleteProblem = async (problemId) => {
    if (window.confirm("Are you sure you want to delete this problem?")) {
      try {
        await deleteProblem(currentUser.uid, problemId);
        setProblems(old=>old.filter(p=>p.id!==problemId)); notify('Problem deleted');
      } catch (error) {
        notify("Failed to delete problem: " + error.message,'error');
      }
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

  const filteredProblems = problems.filter(p => {
    const matchesSearch = String(p.title||'').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          String(p.topic||'').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    return matchesSearch && matchesDifficulty && matchesStatus && (platformFilter==='All'||p.platform===platformFilter) && (topicFilter==='All'||p.topic===topicFilter);
  }).sort((a,b)=>{if(sortBy==='title')return String(a.title).localeCompare(String(b.title));if(sortBy==='difficulty')return ['Easy','Medium','Hard'].indexOf(a.difficulty)-['Easy','Medium','Hard'].indexOf(b.difficulty);const diff=(asDate(b.createdAt)?.getTime()||0)-(asDate(a.createdAt)?.getTime()||0);return sortBy==='oldest'?-diff:diff;});
  const pages=Math.max(1,Math.ceil(filteredProblems.length/pageSize));
  const visiblePage=Math.min(page,pages);
  const visibleProblems=filteredProblems.slice((visiblePage-1)*pageSize,visiblePage*pageSize);
  const resetFilters=()=>{setSearchTerm('');setDifficultyFilter('All');setStatusFilter('All');setPlatformFilter('All');setTopicFilter('All');setSortBy('newest');setPage(1);};

  if (loadError) return <div className="content-wrapper" role="alert">Unable to load your data. <button className="btn btn-outline" onClick={() => window.location.reload()}>Retry</button></div>;

  return (
    <div className="content-wrapper">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '2rem' }}>Problems</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Manage and track your DSA questions.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={20} /> Add Problem
        </button>
      </div>

      <div className="glass" style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              ref={search} aria-label="Search problems" placeholder="Search problems..." 
              className="form-input"
              style={{ paddingLeft: '2.5rem', backgroundColor: 'var(--bg-primary)' }}
              value={searchTerm}
              onChange={e => {setSearchTerm(e.target.value);setPage(1);}}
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

        <div className="problem-filter-grid"><label>Sort by<select className="form-input" value={sortBy} onChange={e=>{setSortBy(e.target.value);setPage(1);}}><option value="newest">Newest added</option><option value="oldest">Oldest added</option><option value="title">Title A–Z</option><option value="difficulty">Difficulty</option></select></label><label>Platform<select className="form-input" value={platformFilter} onChange={e=>{setPlatformFilter(e.target.value);setPage(1);}}><option value="All">All platforms</option>{[...new Set(problems.map(p=>p.platform).filter(Boolean))].sort().map(v=><option key={v}>{v}</option>)}</select></label><label>Topic<select className="form-input" value={topicFilter} onChange={e=>{setTopicFilter(e.target.value);setPage(1);}}><option value="All">All topics</option>{[...new Set(problems.map(p=>p.topic).filter(Boolean))].sort().map(v=><option key={v}>{v}</option>)}</select></label><button className="btn btn-outline" onClick={resetFilters}>Reset filters</button></div>
        {showFilters && (
          <div style={{ display: 'flex', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Difficulty:</label>
              <select 
                className="form-input" 
                style={{ width: 'auto', padding: '0.4rem 1rem' }}
                value={difficultyFilter}
                onChange={(e) => (setDifficultyFilter(e.target.value),setPage(1))}
              >
                <option value="All">All</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Status:</label>
              <select 
                className="form-input" 
                style={{ width: 'auto', padding: '0.4rem 1rem' }}
                value={statusFilter}
                onChange={(e) => (setStatusFilter(e.target.value),setPage(1))}
              >
                <option value="All">All</option>
                <option value="Solved">Solved</option>
                <option value="Pending">Pending</option>
                <option value="Revision">Needs Revision</option>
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
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Status</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                    <Skeleton rows={5}/>
                  </td>
                </tr>
              ) : filteredProblems.length > 0 ? (
                visibleProblems.map((problem) => (
                  <tr key={problem.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color 0.2s' }} className="table-row">
                    <td style={{ padding: '1rem', fontWeight: 500 }}>
                      {problem.title}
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
                      <span style={{ 
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        color: problem.status === 'Solved' ? 'var(--success)' : 'var(--warning)',
                        fontSize: '0.9rem'
                      }}>
                        <span style={{ 
                          width: '8px', 
                          height: '8px', 
                          borderRadius: '50%', 
                          backgroundColor: 'currentColor' 
                        }}></span>
                        {problem.status}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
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
                          onClick={() => setEditingProblem(problem)}
                          style={{ background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }}
                          title="Edit Problem"
                          className="hover:text-accent"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => handleDeleteProblem(problem.id)}
                          style={{ background: 'transparent', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem', opacity: 0.8 }}
                          title="Delete Problem"
                          className="hover:text-danger"
                        >
                          <Trash2 size={18} />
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
                  <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                    <div className="empty-action">
                      <ListChecks size={32}/>
                      {problems.length ? 'No matching problems.' : 'Start tracking your practice.'}
                      <button className="btn btn-accent" onClick={problems.length ? resetFilters : () => setIsModalOpen(true)}>
                        {problems.length ? 'Reset filters' : 'Add your first problem'}
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && <div className="problem-pagination"><span>{filteredProblems.length} of {problems.length} problems</span><label>Rows <select value={pageSize} onChange={e=>{setPageSize(Number(e.target.value));setPage(1);}}><option>10</option><option>25</option><option>50</option></select></label><button className="btn btn-outline" disabled={visiblePage===1} onClick={()=>setPage(visiblePage-1)}>Previous</button><span>Page {visiblePage} of {pages}</span><button className="btn btn-outline" disabled={visiblePage===pages} onClick={()=>setPage(visiblePage+1)}>Next</button></div>}
      </div>

      <AddProblemModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={handleAddProblem} 
      />

      <EditProblemModal 
        isOpen={!!editingProblem} 
        onClose={() => setEditingProblem(null)} 
        onEdit={handleEditProblem}
        problem={editingProblem}
      />
    </div>
  );
};

export default Problems;
