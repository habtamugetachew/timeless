import React, { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { PrimaryButton } from '../components/ui/Buttons';
import { useAuth } from './useAuth';
import { isSupabaseConfigured, requireSupabase, supabase, supabaseConfigurationMessage } from '../lib/supabase';

const fieldClass =
  'mt-2 w-full border border-[#D8B46A]/25 bg-[#100E0A] px-4 py-3 text-sm text-[#E8DDC6] outline-none placeholder:text-[#E8DDC6]/30 focus:border-[#D8B46A]';

const AuthLayout: React.FC<React.PropsWithChildren<{ eyebrow: string; title: string; description: string }>> = ({
  eyebrow,
  title,
  description,
  children,
}) => (
  <PageTransition>
    <div className="mx-auto grid min-h-[calc(100vh-13rem)] max-w-6xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:px-12 lg:py-20">
      <div className="hidden border-l border-[#D8B46A]/30 py-8 pl-8 lg:block">
        <p className="text-[10px] uppercase tracking-[0.32em] text-[#D8B46A]">TIMELESS · Account</p>
        <p className="mt-6 max-w-sm font-display text-4xl leading-tight text-[#E8DDC6]">
          Carry your discoveries across every journey.
        </p>
        <p className="mt-5 max-w-sm font-editorial text-lg leading-relaxed text-[#E8DDC6]/60">
          Your profile, visited worlds, and saved discoveries are kept private to your account.
        </p>
      </div>
      <section className="mx-auto w-full max-w-xl border border-[#D8B46A]/25 bg-[#15120D] p-6 shadow-2xl sm:p-9">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D8B46A]">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl text-[#E8DDC6] sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#E8DDC6]/65">{description}</p>
        {!isSupabaseConfigured && (
          <div className="mt-6 border border-amber-300/30 bg-amber-950/20 p-4 text-sm leading-relaxed text-amber-100/85">
            {supabaseConfigurationMessage}
          </div>
        )}
        {children}
      </section>
    </div>
  </PageTransition>
);

const AuthMessage: React.FC<{ error?: string; success?: string }> = ({ error, success }) => {
  if (!error && !success) return null;
  return (
    <div
      role={error ? 'alert' : 'status'}
      className={`mt-5 border p-3 text-sm leading-relaxed ${
        error
          ? 'border-red-300/30 bg-red-950/25 text-red-100/90'
          : 'border-emerald-300/25 bg-emerald-950/20 text-emerald-100/90'
      }`}
    >
      {error ?? success}
    </div>
  );
};

const ConfiguredPrimaryButton: React.FC<React.ComponentProps<typeof PrimaryButton>> = (props) => (
  <PrimaryButton {...props} disabled={!isSupabaseConfigured || props.disabled} />
);

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, authError, clearAuthError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/my-journey';

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, from, navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    clearAuthError();
    setBusy(true);
    try {
      const { error: signInError } = await requireSupabase().auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signInError) throw signInError;
      navigate(from, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Login failed. Check your details and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in"
      description="Continue to your private journey log and account settings."
    >
      <AuthMessage error={error ?? authError ?? undefined} />
      <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Email address
          <input
            className={fieldClass}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Password
          <input
            className={fieldClass}
            type="password"
            autoComplete="current-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <div className="flex justify-end">
          <Link className="text-xs text-[#D8B46A] hover:underline" to="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <ConfiguredPrimaryButton fullWidth size="lg" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in securely'}
        </ConfiguredPrimaryButton>
      </form>
      <p className="mt-6 text-center text-sm text-[#E8DDC6]/60">
        New to TIMELESS?{' '}
        <Link className="text-[#D8B46A] hover:underline" to="/register">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (displayName.trim().length < 2 || displayName.trim().length > 80) {
      setError('Display name must be between 2 and 80 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const { data, error: signUpError } = await requireSupabase().auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { display_name: displayName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (signUpError) throw signUpError;
      if (data.session) {
        if (data.user?.email_confirmed_at) {
          navigate('/my-journey', { replace: true });
        } else {
          setSuccess('Check your email for a verification link to activate your account.');
        }
      } else {
        setSuccess('Check your email for a verification link to activate your account.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Registration failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Begin your expedition"
      title="Create an account"
      description="A verified email is required before your account can access private journey data."
    >
      <AuthMessage error={error ?? undefined} success={success ?? undefined} />
      <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Display name
          <input
            className={fieldClass}
            autoComplete="name"
            minLength={2}
            maxLength={80}
            required
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Email address
          <input
            className={fieldClass}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Password
          <input
            className={fieldClass}
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Confirm password
          <input
            className={fieldClass}
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </label>
        <p className="text-xs leading-relaxed text-[#E8DDC6]/45">
          Use at least 8 characters. Supabase applies the project’s password policy as well.
        </p>
        <ConfiguredPrimaryButton fullWidth size="lg" type="submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </ConfiguredPrimaryButton>
      </form>
      <p className="mt-6 text-center text-sm text-[#E8DDC6]/60">
        Already registered?{' '}
        <Link className="text-[#D8B46A] hover:underline" to="/login">
          Sign in
        </Link>
      </p>
      {success && (
        <Link
          to="/verify-email"
          state={{ email: email.trim().toLowerCase() }}
          className="mt-4 block text-center text-xs text-[#D8B46A] hover:underline"
        >
          Need another verification email?
        </Link>
      )}
    </AuthLayout>
  );
};

export const EmailVerificationPage: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();
  const initialEmail = (location.state as { email?: string } | null)?.email ?? user?.email ?? '';
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleResend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      const { error: resendError } = await requireSupabase().auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (resendError) throw resendError;
      setSuccess('If this address has a pending account, a fresh verification link has been sent.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The verification email could not be sent.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Email verification"
      title="Verify your address"
      description="Open the verification link in your inbox before accessing private account pages."
    >
      <AuthMessage error={error ?? undefined} success={success ?? undefined} />
      <form className="mt-7 space-y-5" onSubmit={handleResend}>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Email address
          <input
            className={fieldClass}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <ConfiguredPrimaryButton fullWidth size="lg" type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Resend verification link'}
        </ConfiguredPrimaryButton>
      </form>
      <Link to="/login" className="mt-6 inline-flex text-xs text-[#D8B46A] hover:underline">
        Return to sign in
      </Link>
    </AuthLayout>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      const { error: resetError } = await requireSupabase().auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${window.location.origin}/auth/reset-password` }
      );
      if (resetError) throw resetError;
      setSuccess('If an account exists for this address, a password-reset link will arrive by email.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Password reset could not be requested.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title="Reset password"
      description="Request a secure, time-limited password-reset link by email."
    >
      <AuthMessage error={error ?? undefined} success={success ?? undefined} />
      <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
        <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
          Email address
          <input
            className={fieldClass}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <ConfiguredPrimaryButton fullWidth size="lg" type="submit" disabled={busy}>
          {busy ? 'Sending link…' : 'Send reset link'}
        </ConfiguredPrimaryButton>
      </form>
      <Link to="/login" className="mt-6 inline-flex items-center gap-2 text-xs text-[#D8B46A]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
      </Link>
    </AuthLayout>
  );
};

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const exchangeRef = useRef<Promise<void> | null>(null);
  const callbackCode = new URLSearchParams(window.location.search).get('code');
  const [error, setError] = useState<string | null>(() =>
    !supabase
      ? supabaseConfigurationMessage
      : !callbackCode
        ? 'This verification link is missing its code or has already been used.'
        : null
  );
  const [message, setMessage] = useState('Verifying your email…');

  useEffect(() => {
    if (!supabase || !callbackCode) return;
    let active = true;
    if (!exchangeRef.current) {
      exchangeRef.current = supabase.auth.exchangeCodeForSession(callbackCode).then(({ error: exchangeError }) => {
        if (exchangeError) throw exchangeError;
      });
    }
    exchangeRef.current
      .then(() => {
        if (!active) return;
        setMessage('Email verified. Opening your journey…');
        window.setTimeout(() => navigate('/my-journey', { replace: true }), 900);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Email verification failed.');
      });

    return () => {
      active = false;
    };
  }, [callbackCode, navigate]);

  return (
    <AuthLayout
      eyebrow="Secure verification"
      title="Confirm your email"
      description={error ? 'The account could not be verified.' : message}
    >
      <AuthMessage error={error ?? undefined} success={!error ? message : undefined} />
      {error && (
        <Link to="/login" className="mt-6 inline-flex text-xs text-[#D8B46A] hover:underline">
          Return to sign in
        </Link>
      )}
    </AuthLayout>
  );
};

export const PasswordResetPage: React.FC = () => {
  const navigate = useNavigate();
  const resetCode = new URLSearchParams(window.location.search).get('code');
  const exchangeRef = useRef<Promise<void> | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    !supabase
      ? supabaseConfigurationMessage
      : !resetCode
        ? 'Open the password-reset link from your email to continue.'
        : null
  );
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase || !resetCode) return;
    let active = true;
    if (!exchangeRef.current) {
      exchangeRef.current = supabase.auth.exchangeCodeForSession(resetCode).then(({ error: exchangeError }) => {
        if (exchangeError) throw exchangeError;
      });
    }
    exchangeRef.current
      .then(() => {
        if (active) setReady(true);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'The reset link could not be verified.');
      });

    return () => {
      active = false;
    };
  }, [resetCode]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const { error: updateError } = await requireSupabase().auth.updateUser({ password });
      if (updateError) throw updateError;
      navigate('/my-journey', { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Password update failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Secure account recovery"
      title="Choose a new password"
      description="Your password is updated directly through Supabase Auth."
    >
      <AuthMessage error={error ?? undefined} />
      {ready && (
        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
            New password
            <input
              className={fieldClass}
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label className="block text-xs uppercase tracking-[0.16em] text-[#E8DDC6]/70">
            Confirm new password
            <input
              className={fieldClass}
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </label>
          <ConfiguredPrimaryButton fullWidth size="lg" type="submit" disabled={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </ConfiguredPrimaryButton>
        </form>
      )}
    </AuthLayout>
  );
};
