import { useTheme } from '../../context/ThemeContext';
import Navbar from './Navbar';
import Footer from './Footer';

const AppLayout = ({ children }) => {
  const {theme,toggleTheme}=useTheme();
  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar theme={theme} toggleTheme={toggleTheme} />
      <main className="main-content" style={{ flex: 1 }}>
        {children}
      </main>
      <Footer/>
    </div>
  );
};

export default AppLayout;
