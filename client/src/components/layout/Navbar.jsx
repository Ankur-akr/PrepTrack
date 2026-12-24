import { useState } from 'react';
import BrandMark from '../ui/BrandMark';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Sun, Moon, Menu, X, Search, LayoutDashboard, ListChecks, RotateCcw, Star, NotebookPen, Settings } from 'lucide-react';

const Navbar = ({ theme, toggleTheme, onActions }) => {
  const { logout, currentUser } = useAuth();
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-left">
          <NavLink to="/" onClick={closeMenu} className="navbar-logo" aria-label="PrepTrack home" style={{ display: 'flex', alignItems: 'center',color:'var(--text-primary)' }}>
            <span style={{marginRight:'.5rem'}}><BrandMark size={34}/></span>
            <span style={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.5px' }}>prep<span style={{ color: 'var(--success)' }}>Track</span></span>
          </NavLink>
        </div>
        
        <div className={`navbar-links ${isMenuOpen ? 'active' : ''}`}>
          <NavLink to="/" onClick={closeMenu} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <LayoutDashboard size={16}/> Dashboard
          </NavLink>
          <NavLink to="/problems" onClick={closeMenu} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <ListChecks size={16}/> Problems
          </NavLink>
          <NavLink to="/revisions" onClick={closeMenu} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <RotateCcw size={16}/> Revisions
          </NavLink>
          <NavLink to="/favourites" onClick={closeMenu} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <Star size={16}/> Favourites
          </NavLink>
          <NavLink to="/notes" onClick={closeMenu} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <NotebookPen size={16}/> Notes
          </NavLink>
          <NavLink to="/settings" onClick={closeMenu} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <Settings size={16}/> Settings
          </NavLink>
          <button className="nav-link mobile-logout" onClick={handleLogout}>Log out</button>
        </div>

        <div className="navbar-right">
          <button className="quick-trigger" onClick={() => { closeMenu(); onActions(); }}
            aria-label="Quick actions" aria-keyshortcuts="Control+k Meta+k">
            <Search size={16}/><kbd>Ctrl K</kbd>
          </button>
          <button className="btn-logout" onClick={toggleTheme} aria-label="Toggle theme" title="Toggle Theme">
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <div className="avatar" title={currentUser?.email}>
            {currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'U'}
          </div>
          <button onClick={handleLogout} className="btn-logout hide-on-mobile" title="Logout" aria-label="Logout">
            <LogOut size={18} />
          </button>
          <button className="mobile-menu-btn" aria-label="Toggle navigation" aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
