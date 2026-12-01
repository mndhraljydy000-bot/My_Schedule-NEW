import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import TelegramGate from './components/TelegramGate';
import Toast from './components/Toast';
import InstallPrompt from './components/InstallPrompt';
import { applyLoginSeo, applyPageSeo } from './utils/seo';
import { PAGE_PATHS } from './utils/routes';
import { LOGIN_SEO, PAGE_SEO } from './utils/seo-data';
import { trackPageView } from './utils/analytics';
import { preloadPage } from './utils/page-preload';

const Home = lazy(() => import('./pages/Home'));
const QiyasSection = lazy(() => import('./pages/QiyasSection'));
const TahsiliSection = lazy(() => import('./pages/TahsiliSection'));
const MySchedule = lazy(() => import('./pages/MySchedule'));
const Notes = lazy(() => import('./pages/Notes'));
const AuthPage = lazy(() => import('./pages/AuthPage'));

const IS_SSR = typeof window === 'undefined';

function AppContent() {
  const { page, telegramGateOpen, telegramGateMode, setTelegramGate, handleTelegramVerified, generateError, setGenerateError } = useApp();

  useEffect(() => {
    applyPageSeo(page);
    trackPageView(PAGE_PATHS[page], PAGE_SEO[page].title);
  }, [page]);

  // The schedule is the next step after configuring Qiyas or Tahsili.
  // Preload it during browser idle time so the transition stays responsive.
  useEffect(() => {
    if (page !== 'qiyas' && page !== 'tahsili') return;

    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout?: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (typeof idleWindow.requestIdleCallback === 'function') {
      const handle = idleWindow.requestIdleCallback(
        () => preloadPage('schedule'),
        { timeout: 4000 },
      );
      return () => idleWindow.cancelIdleCallback?.(handle);
    }

    const timer = window.setTimeout(() => preloadPage('schedule'), 2500);
    return () => window.clearTimeout(timer);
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
  return (
    <Suspense fallback={null}>
      <AuthPage onBack={() => navigate('/')} />
    </Suspense>
  );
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
