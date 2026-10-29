import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, AlertCircle, Sparkles, User, ShieldCheck } from 'lucide-react';
import { ApiError } from '../lib/api';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
          Sign in to contribute observed prices or access moderation tools.
        </p>
      </div>

      {/* Login Card */}
      <div className="bg-surface border border-line-border rounded-3xl p-6 sm:p-8 shadow-card space-y-5">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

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
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white rounded-xl text-sm font-bold shadow-sm transition-all transform active:scale-98 touch-target mt-2"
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
              className="py-1.5 px-2 bg-surface-subtle hover:bg-line-border rounded-lg text-[11px] font-semibold text-content-main transition-colors text-center"
            >
              Contributor
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('moderator@marketlens.et', 'Mod@12345')}
              className="py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 rounded-lg text-[11px] font-semibold text-indigo-800 transition-colors text-center"
            >
              Moderator
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('admin@marketlens.et', 'Admin@12345')}
              className="py-1.5 px-2 bg-accent-gold-light hover:bg-accent-gold/20 rounded-lg text-[11px] font-semibold text-accent-gold-dark transition-colors text-center"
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
    </div>
  );
};
