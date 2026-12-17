import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { NavigationBar } from './components/ui/NavigationBar';
import { Footer } from './components/ui/Footer';
import { NotificationCenter } from './components/ui/Notification';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { AuthProvider } from './auth/AuthProvider';
import { ProtectedRoute } from './auth/ProtectedRoute';
import {
  AuthCallbackPage,
  EmailVerificationPage,
  ForgotPasswordPage,
  LoginPage,
  PasswordResetPage,
  RegisterPage,
} from './auth/AuthPages';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const ExplorePage = lazy(() => import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const TimelinesPage = lazy(() => import('./pages/TimelinesPage').then((m) => ({ default: m.TimelinesPage })));
const ExperiencePage = lazy(() => import('./pages/ExperiencePage').then((m) => ({ default: m.ExperiencePage })));
const DiscoveriesPage = lazy(() => import('./pages/DiscoveriesPage').then((m) => ({ default: m.DiscoveriesPage })));
const MyJourneyPage = lazy(() => import('./pages/MyJourneyPage').then((m) => ({ default: m.MyJourneyPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));

class ApplicationErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('TIMELESS application error', error, info.componentStack);
    const isChunkLoadError =
      error.message.includes('Failed to fetch dynamically imported module') ||
      error.message.includes('Loading chunk');
    if (isChunkLoadError) {
      const recoveryKey = 'timeless-chunk-recovery';
      const previousRecovery = Number(sessionStorage.getItem(recoveryKey) ?? '0');
      if (!previousRecovery || Date.now() - previousRecovery > 30_000) {
        sessionStorage.setItem(recoveryKey, String(Date.now()));
        window.location.reload();
        return;
      }
    }
  }
  render() {
    if (this.state.failed) {
      return (
        <main className="min-h-screen flex items-center justify-center bg-[#100E0A] px-6 text-[#E8DDC6]">
          <section className="max-w-lg border border-[#D8B46A]/30 p-8 text-center" role="alert">
            <h1 className="font-display text-2xl text-[#D8B46A]">TIMELESS is temporarily unavailable</h1>
            <p className="mt-3 text-sm opacity-80">The interface encountered an unexpected error.</p>
            <button type="button" onClick={() => window.location.assign('/')} className="mt-6 border border-[#D8B46A] px-5 py-3 text-xs uppercase tracking-[0.18em]">
              Return Home
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-[#D8B46A]">Unknown Timeline</p>
      <h1 className="mt-4 font-display text-4xl">Page Not Found</h1>
      <a href="/" className="mt-8 inline-block border border-[#D8B46A] px-5 py-3 text-xs uppercase tracking-[0.18em]">Return Home</a>
    </section>
  );
}

export function App() {
  return (
    <ApplicationErrorBoundary>
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col bg-[#100E0A] text-[#E8DDC6]">
          <a href="#main-content" className="skip-link">Skip to main content</a>
          <NavigationBar />
          <main id="main-content" className="flex-1 w-full">
            <Suspense fallback={<LoadingScreen />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/timelines" element={<TimelinesPage />} />
                <Route path="/experience/:worldId" element={<ExperiencePage />} />
                <Route path="/discoveries" element={<DiscoveriesPage />} />
                <Route
                  path="/my-journey"
                  element={
                    <ProtectedRoute>
                      <MyJourneyPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-email" element={<EmailVerificationPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
                <Route path="/auth/reset-password" element={<PasswordResetPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <NotificationCenter />
        </div>
      </AuthProvider>
    </BrowserRouter>
    </ApplicationErrorBoundary>
  );
}

export default App;
