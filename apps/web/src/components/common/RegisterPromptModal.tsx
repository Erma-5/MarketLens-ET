import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserPlus, LogIn, Lock, X } from 'lucide-react';

interface RegisterPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  actionLabel?: string;
}

export const RegisterPromptModal: React.FC<RegisterPromptModalProps> = ({
  isOpen,
  onClose,
  actionLabel,
}) => {
  const location = useLocation();
  if (!isOpen) return null;

  const redirectTarget = encodeURIComponent(location.pathname + location.search);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-prompt-title"
    >
      <div className="bg-surface border border-line-border rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl text-content-secondary hover:bg-surface-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 id="register-prompt-title" className="text-lg font-black text-content-main">
            Registration Required
          </h3>
          <p className="text-xs text-content-secondary leading-relaxed">
            Unregistered visitors can only view sample market data.{' '}
            {actionLabel ? (
              <>
                To <strong>{actionLabel}</strong>, please register an account first.
              </>
            ) : (
              'Please register an account first to perform actions on MarketLens ET.'
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            to={`/register?redirect=${redirectTarget}`}
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register First</span>
          </Link>
          <Link
            to={`/login?redirect=${redirectTarget}`}
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-surface-subtle hover:bg-line-border text-content-main rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
