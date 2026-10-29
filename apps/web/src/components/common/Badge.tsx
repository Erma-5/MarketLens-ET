import React from 'react';

export type BadgeVariant =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'correction'
  | 'sparse'
  | 'outdated'
  | 'fresh'
  | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', children, className = '' }) => {
  const variantStyles: Record<BadgeVariant, string> = {
    pending: 'bg-amber-100 text-amber-800 border-amber-200',
    approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    rejected: 'bg-rose-100 text-rose-800 border-rose-200',
    correction: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    sparse: 'bg-orange-50 text-orange-700 border-orange-200 font-medium',
    outdated: 'bg-amber-50 text-amber-700 border-amber-200 font-medium',
    fresh: 'bg-primary-light text-primary-dark border-primary/20 font-medium',
    neutral: 'bg-gray-100 text-content-secondary border-line-border',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border font-medium transition-colors ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
