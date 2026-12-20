import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Home from './pages/Home';
import Index from './pages/Index';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import Promotions from './pages/Promotions';
import About from './pages/About';
import UsefulInfo from './pages/UsefulInfo';
import WeatherWidget from './components/WeatherWidget';
import InstallAppPrompt from './components/InstallAppPrompt';
import { useAuth } from './hooks/useAuth';
import { ShieldCheck, Home as HomeIcon, Tag, UserCircle, LogOut, Info, Plus, ShoppingBag } from 'lucide-react';
import { useEffect } from 'react';
import { recordUserLogin } from './lib/analytics';

function Navigation() {
  const { user, isAdmin, signOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (user && !sessionStorage.getItem('ladocta_user_entry_recorded')) {
      recordUserLogin(user.id);
      sessionStorage.setItem('ladocta_user_entry_recorded', 'true');
    }
  }, [user]);

  const handleSignOut = async () => {
    if (window.confirm('¿Estás seguro que deseas cerrar sesión?')) {
      await signOut();
      // Optional: reload or navigate to home
    }
  };

  const isLandingPage = location.pathname === '/';

  return (
    <>
      {!isLandingPage && (
        <header className="navbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Link to="/" className="logo">
              <img src="header-logo.png" alt="La Docta Vende" style={{ height: '40px' }} />
            </Link>
            <WeatherWidget />
          </div>
          <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
            {isAdmin && (
              <Link to="/admin" style={{ color: 'var(--primary)', display: 'flex' }} title="Admin">
                <ShieldCheck size={24} />
              </Link>
            )}
            <Link to="/info" style={{ color: 'var(--text-main)', display: 'flex' }} title="Información">
              <Info size={24} />
            </Link>
            {user ? (
              <>
                <Link to="/dashboard" style={{ color: 'var(--text-main)', display: 'flex' }} title={"Mi Cuenta: " + user.email}>
                  <UserCircle size={28} />
                </Link>
                <button
                  onClick={handleSignOut}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--error)', display: 'flex' }}
                  title="Cerrar Sesión"
                >
                  <LogOut size={24} />
                </button>
              </>
            ) : (
              <Link to="/auth" style={{ color: 'var(--text-main)', display: 'flex' }} title="Ingresar">
                <UserCircle size={28} />
              </Link>
            )}
          </div>
        </header>
      )}

      <main style={{ paddingBottom: isLandingPage ? '0' : 'calc(76px + env(safe-area-inset-bottom))' }}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/negocios" element={<Home type="business" />} />
          <Route path="/clasificados" element={<Home type="classified" />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/promos" element={<Promotions />} />
          <Route path="/info" element={<About />} />
          <Route path="/info-util" element={<UsefulInfo />} />
        </Routes>
      </main>

      {!isLandingPage && (
        <nav className="bottom-nav" aria-label="Secciones">
          {[
            { to: '/negocios', label: 'Negocios', Icon: HomeIcon },
            { to: '/promos', label: 'Promos', Icon: Tag },
            { to: '/clasificados', label: 'Clasificados', Icon: ShoppingBag },
            { to: '/info-util', label: 'Info útil', Icon: Info },
          ].map(({ to, label, Icon }) => {
            const active = location.pathname === to;
            return (
              <Link key={to} to={to} className={`nav-item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
                <span className="nav-icon"><Icon size={22} strokeWidth={active ? 2.4 : 2} /></span>
                <span>{label}</span>
              </Link>
            );
          })}
          <Link
            to="/dashboard"
            className={`nav-item nav-cta ${['/dashboard', '/auth'].includes(location.pathname) ? 'active' : ''}`}
            aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
          >
            <span className="nav-icon"><Plus size={22} strokeWidth={2.6} /></span>
            <span>Publicar</span>
          </Link>
        </nav>
      )}

      <InstallAppPrompt />
    </>
  );
}

function App() {
  return (
    <HelmetProvider>
      <Router>
        <Navigation />
      </Router>
    </HelmetProvider>
  );
}

export default App;
