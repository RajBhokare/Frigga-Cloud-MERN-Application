import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) {
    return <main className="boot-screen"><div className="loader" /><span>Restoring secure session…</span></main>;
  }
  return user ? <Dashboard /> : <AuthPage />;
}
