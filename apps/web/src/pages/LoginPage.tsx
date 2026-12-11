import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { TrendingUp, AlertCircle, Sparkles, Eye, EyeOff, X } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, googleAuth } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [googleConfig, setGoogleConfig] = useState<{ enabled: boolean; clientId: string | null }>({
    enabled: false,
    clientId: null,
  });
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleModalEmail, setGoogleModalEmail] = useState('');
  const [googleModalName, setGoogleModalName] = useState('');

  useEffect(() => {
    api
      .getGoogleAuthConfig()
      .then((cfg) => setGoogleConfig(cfg))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectPath);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  const handleGoogleContinue = () => {
    setError(null);
    if (googleConfig.enabled && googleConfig.clientId && (window as any).google?.accounts?.id) {
      (window as any).google.accounts.id.initialize({
        client_id: googleConfig.clientId,
        callback: async (response: any) => {
          if (!response?.credential) {
            setError('Google sign-in was cancelled.');
            return;
          }
          setIsSubmitting(true);
          try {
            const res = await googleAuth({ idToken: response.credential });
            if (!res.requiresProfileCompletion) {
              navigate(redirectPath);
            } else if (res.googleProfile) {
              navigate(`/register?redirect=${encodeURIComponent(redirectPath)}`, {
                state: { googleProfile: res.googleProfile },
              });
            }
          } catch (err: any) {
            setError(err?.message || 'Unable to sign in with Google.');
          } finally {
            setIsSubmitting(false);
          }
        },
      });
      (window as any).google.accounts.id.prompt();
      return;
    }

    setGoogleModalEmail(email || '');
    setGoogleModalName('');
    setShowGoogleModal(true);
  };

  const handleGoogleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!googleModalEmail.trim()) {
      setError('Please enter your Google email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await googleAuth({
        email: googleModalEmail.trim(),
        displayName: googleModalName.trim() || googleModalEmail.split('@')[0],
      });
      setShowGoogleModal(false);
      if (!res.requiresProfileCompletion) {
        navigate(redirectPath);
      } else if (res.googleProfile) {
        navigate(`/register?redirect=${encodeURIComponent(redirectPath)}`, {
          state: { googleProfile: res.googleProfile },
        });
      }
    } catch (err: any) {
      setShowGoogleModal(false);
      setError(err?.message || 'Google sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-white mx-auto shadow-card">
          <TrendingUp className="w-6 h-6 text-accent-gold" />
        </div>
        <h1 className="text-2xl font-black text-content-main tracking-tight">
          Welcome to MarketLens ET
        </h1>
        <p className="text-xs text-content-secondary">
          Sign in to contribute observed prices, compare live markets, or access moderation tools.
        </p>
      </div>

      {/* Login Card */}
      <div className="bg-surface border border-line-border rounded-3xl p-6 sm:p-8 shadow-card space-y-5">
        {error && (
          <div
            role="alert"
            className="w-full p-3.5 bg-red-50 border-2 border-red-500 rounded-lg text-xs font-medium text-red-800 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleContinue}
          disabled={isSubmitting}
          className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-line-border rounded-xl text-sm font-semibold text-content-main flex items-center justify-center gap-2.5 shadow-2xs transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-line-border" />
          <span className="shrink mx-3 text-[11px] font-semibold uppercase text-content-secondary">
            Or sign in with email
          </span>
          <div className="flex-grow border-t border-line-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full py-2.5 pl-3 pr-10 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-content-secondary hover:text-content-main cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white rounded-xl text-sm font-bold shadow-sm transition-all transform active:scale-98 touch-target mt-2 cursor-pointer"
          >
            {isSubmitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        {/* Demo Account Quick-Fill Helpers */}
        <div className="pt-4 border-t border-line-border space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-content-secondary font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-accent-gold" />
            <span>Demo Quick-Fill (Development Mode):</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleQuickFill('tadesse@marketlens.et', 'User@12345')}
              className="py-1.5 px-2 bg-surface-subtle hover:bg-line-border rounded-lg text-[11px] font-semibold text-content-main transition-colors text-center cursor-pointer"
            >
              Contributor
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('moderator@marketlens.et', 'Mod@12345')}
              className="py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 rounded-lg text-[11px] font-semibold text-indigo-800 transition-colors text-center cursor-pointer"
            >
              Moderator
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('admin@marketlens.et', 'Admin@12345')}
              className="py-1.5 px-2 bg-accent-gold-light hover:bg-accent-gold/20 rounded-lg text-[11px] font-semibold text-accent-gold-dark transition-colors text-center cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-content-secondary pt-1">
          Don't have an account yet?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Register here
          </Link>
        </div>
      </div>

      {showGoogleModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line-border rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-content-main">Continue with Google</h3>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="p-1 rounded-lg hover:bg-surface-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-content-secondary">
              Enter your Google account email. If you are registering for the first time, you will complete your required profile details next.
            </p>
            <form onSubmit={handleGoogleModalSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase text-content-secondary">
                  Google Email *
                </label>
                <input
                  type="email"
                  required
                  value={googleModalEmail}
                  onChange={(e) => setGoogleModalEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full py-2 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase text-content-secondary">
                  Google Full Name
                </label>
                <input
                  type="text"
                  value={googleModalName}
                  onChange={(e) => setGoogleModalName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full py-2 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="px-4 py-2 rounded-xl border border-line-border text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer"
                >
                  {isSubmitting ? 'Checking...' : 'Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
