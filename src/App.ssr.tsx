import { Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import QiyasSection from './pages/QiyasSection';
import TahsiliSection from './pages/TahsiliSection';
import MySchedule from './pages/MySchedule';
import Notes from './pages/Notes';
import AuthPage from './pages/AuthPage';
import TelegramGate from './components/TelegramGate';
import Toast from './components/Toast';
import InstallPrompt from './components/InstallPrompt';
import { applyLoginSeo, applyPageSeo } from './utils/seo';
import { PAGE_PATHS } from './utils/routes';
import { LOGIN_SEO, PAGE_SEO } from './utils/seo-data';
import { trackPageView } from './utils/analytics';

const IS_SSR = typeof window === 'undefined';

function AppContent() {
  const { page, telegramGateOpen, telegramGateMode, setTelegramGate, handleTelegramVerified, generateError, setGenerateError } = useApp();

  useEffect(() => {
    applyPageSeo(page);
    trackPageView(PAGE_PATHS[page], PAGE_SEO[page].title);
  }, [page]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={null}>
          {page === 'home' && <Home />}
          {page === 'qiyas' && <QiyasSection />}
          {page === 'tahsili' && <TahsiliSection />}
          {page === 'schedule' && <MySchedule />}
          {page === 'notes' && <Notes />}
        </Suspense>
      </main>
      <Footer />
      {!IS_SSR && (
        <>
          <TelegramGate
            open={telegramGateOpen}
            mode={telegramGateMode}
            onVerified={handleTelegramVerified}
            onClose={() => setTelegramGate(false)}
          />
          <Toast open={!!generateError} onClose={() => setGenerateError(null)} message={generateError ?? ''} />
          <InstallPrompt />
        </>
      )}
    </div>
  );
}

function LoginRoute() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    applyLoginSeo();
    trackPageView('/login', LOGIN_SEO.title);
  }, []);
  if (user) return <Navigate to="/" replace />;
  return <Suspense fallback={null}><AuthPage onBack={() => navigate('/')} /></Suspense>;
}

function AppRoutes() {
  return (
    <AppProvider>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="*" element={<AppContent />} />
      </Routes>
    </AppProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
