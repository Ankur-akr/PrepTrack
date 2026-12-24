import { useRef } from 'react';
import QuickActions from './QuickActions';
import { useTheme } from '../../context/ThemeContext';
import Navbar from './Navbar';
import Footer from './Footer';

const AppLayout = ({ children }) => {
  const actions = useRef(null);
  const {theme,toggleTheme}=useTheme();
  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar onActions={() => actions.current.open()} theme={theme} toggleTheme={toggleTheme} />
      <QuickActions ref={actions} />
      <main className="main-content" style={{ flex: 1 }}>
        {children}
      </main>
      <Footer/>
    </div>
  );
};

export default AppLayout;
