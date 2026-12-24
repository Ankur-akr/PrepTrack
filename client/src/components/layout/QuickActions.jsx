import { useEffect, useRef, useImperativeHandle, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { House, ListChecks, Plus, RotateCcw, Ellipsis, Search, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const destinations = [
  ['Home', '/', House], ['Problems', '/problems', ListChecks],
  ['Add', '/problems?action=add', Plus], ['Revisions', '/revisions', RotateCcw],
];

export default function QuickActions({ ref }) {
  const dialog = useRef(null);
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const commands = [
    ['Search problems', '/problems?action=search'],
    ['Add problem', '/problems?action=add'],
    ['Create note', '/notes?action=add'],
    ['Start revision', '/revisions'],
    ['Favourites', '/favourites'], ['Notes', '/notes'], ['Settings', '/settings'],
    ['Switch theme', null], ['Dashboard', '/'],
  ].filter(([name]) => name.toLowerCase().includes(query.trim().toLowerCase()));

  function open() {
    setQuery('');
    dialog.current.showModal();
    dialog.current.querySelector('input').focus();
  }

  useImperativeHandle(ref, () => ({ open }));

  useEffect(() => {
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.current.open) dialog.current.close();
        else if (!document.querySelector('[aria-modal="true"]')) open();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  function run(path) {
    dialog.current.close();
    if (path) navigate(path);
    else toggleTheme();
  }

  return <>
    <nav aria-label="Mobile shortcuts" className="bottom-nav">
      {destinations.map(([label, path, Icon]) => label === 'Add'
        ? <button key={label} aria-label="Add problem" onClick={() => navigate(path)}><Icon size={22}/>{label}</button>
        : <NavLink key={label} to={path} end><Icon size={20}/>{label}</NavLink>)}
      <button onClick={open}><Ellipsis size={20}/>More</button>
    </nav>
    <dialog ref={dialog} className="commands" aria-label="Quick actions"
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div>
        <header>
          <Search size={18}/>
          <input type="search" aria-label="Find an action" placeholder="Find an action…"
            value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && commands.length) run(commands[0][1]);
            }}/>
          <button aria-label="Close actions" onClick={() => dialog.current.close()}><X size={20}/></button>
        </header>
        {commands.map(([label, path]) => <button key={label} onClick={() => run(path)}>{label}</button>)}
        {!commands.length && <p>No matching actions.</p>}
      </div>
    </dialog>
  </>;
}
