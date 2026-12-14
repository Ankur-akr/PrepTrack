import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import AboutDeveloper from './pages/AboutDeveloper';
import './App.css';
import './styles/workspace.css';
import { ThemeProvider } from './context/ThemeContext';
import ToastProvider from './components/ui/ToastProvider';

import Dashboard from './pages/Dashboard';
import Problems from './pages/Problems';
import Settings from './pages/Settings';
import Revisions from './pages/Revisions';
import Favourites from './pages/Favourites';
import Notes from './pages/Notes';

const ProtectedRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();
  
  if (loading) return <div className="auth-container">Loading...</div>;
  if (!currentUser) return <Navigate to="/login" />;
  
  return <AppLayout>{children}</AppLayout>;
};

function App() {
  return (
    <ThemeProvider><ToastProvider><Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/about-developer" element={<AboutDeveloper />} />
        
        {/* Protected Routes */}
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/problems" element={<ProtectedRoute><Problems /></ProtectedRoute>} />
        <Route path="/revisions" element={<ProtectedRoute><Revisions /></ProtectedRoute>} />
        <Route path="/favourites" element={<ProtectedRoute><Favourites /></ProtectedRoute>} />
        <Route path="/notes" element={<ProtectedRoute><Notes /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router></ToastProvider></ThemeProvider>
  );
}

export default App;
