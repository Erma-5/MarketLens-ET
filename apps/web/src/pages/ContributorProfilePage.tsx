import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User,
  PlusCircle,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Edit3,
  Calendar,
  Store,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Badge, BadgeVariant } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export const ContributorProfilePage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [editingReport, setEditingReport] = useState<any | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editNotes, setEditNotes] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  const { data: myReports, isLoading } = useQuery({
    queryKey: ['myReports'],
    queryFn: () => api.getMyReports(),
    enabled: isAuthenticated,
  });

  const updateMutation = useMutation({
    mutationFn: (vars: { id: string; price: number; notes: string }) =>
      api.updatePriceReport(vars.id, {
        originalPrice: vars.price,
        notes: vars.notes,
      }),
    onSuccess: () => {
      setEditingReport(null);
      setEditError(null);
      queryClient.invalidateQueries({ queryKey: ['myReports'] });
      queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
    },
    onError: (err: ApiError) => {
      setEditError(err.message || 'Failed to update report');
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 bg-surface border border-line-border rounded-3xl p-8 text-center space-y-4 shadow-card">
        <User className="w-12 h-12 text-primary mx-auto" />
        <h2 className="text-xl font-bold text-content-main">Sign In to View Submissions</h2>
        <p className="text-xs text-content-secondary">
          Please log in to manage your submitted price observations and view moderation feedback.
        </p>
        <Link
          to="/login?redirect=/my-reports"
          className="inline-block px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-hover shadow-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  // Summary counts
  const total = myReports?.length || 0;
  const approved = myReports?.filter((r) => r.status === 'APPROVED').length || 0;
  const pending = myReports?.filter((r) => r.status === 'PENDING').length || 0;
  const correction = myReports?.filter((r) => r.status === 'NEEDS_CORRECTION').length || 0;
  const rejected = myReports?.filter((r) => r.status === 'REJECTED').length || 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Badge variant="approved">APPROVED</Badge>;
      case 'PENDING':
        return <Badge variant="pending">PENDING REVIEW</Badge>;
      case 'NEEDS_CORRECTION':
        return <Badge variant="correction">NEEDS CORRECTION</Badge>;
      case 'REJECTED':
        return <Badge variant="rejected">REJECTED</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const handleOpenEdit = (report: any) => {
    setEditingReport(report);
    setEditPrice(Number(report.originalPrice));
    setEditNotes(report.notes || '');
    setEditError(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    if (editPrice <= 0) {
      setEditError('Price must be greater than zero');
      return;
    }
    updateMutation.mutate({
      id: editingReport.id,
      price: editPrice,
      notes: editNotes,
    });
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Profile Header */}
      <div className="bg-surface border border-line-border rounded-3xl p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-light text-primary flex items-center justify-center font-bold text-2xl border border-primary/20">
            {user?.displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-content-main">
                {user?.displayName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary-dark">
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-content-secondary mt-0.5">{user?.email}</p>
          </div>
        </div>

        <Link
          to="/submit"
          className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 touch-target"
        >
          <PlusCircle className="w-4 h-4 text-accent-gold" />
          <span>New Submission</span>
        </Link>
      </div>

      {/* Contribution Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-content-secondary font-medium">Total Submitted</span>
          <div className="text-2xl font-black text-content-main mt-1">{total}</div>
        </div>
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-emerald-700 font-medium">Approved</span>
          <div className="text-2xl font-black text-emerald-700 mt-1">{approved}</div>
        </div>
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-amber-700 font-medium">Pending Review</span>
          <div className="text-2xl font-black text-amber-600 mt-1">{pending}</div>
        </div>
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-indigo-700 font-medium">Needs Correction</span>
          <div className="text-2xl font-black text-indigo-600 mt-1">{correction}</div>
        </div>
      </div>

      {/* Submissions List */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-content-main">My Price Observation History</h2>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-surface-subtle animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : myReports && myReports.length > 0 ? (
          <div className="space-y-3">
            {myReports.map((report) => (
              <div
                key={report.id}
                className="bg-surface border border-line-border rounded-2xl p-5 shadow-subtle hover:shadow-card transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-content-main text-base">{report.product.name}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-content-secondary mt-0.5">
                      <Store className="w-3.5 h-3.5 text-primary" />
                      <span>{report.market.name}</span>
                      <span>•</span>
                      <Calendar className="w-3.5 h-3.5 text-content-muted" />
                      <span>
                        Observed:{' '}
                        {new Date(report.observationDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {getStatusBadge(report.status)}
                    {(report.status === 'PENDING' || report.status === 'NEEDS_CORRECTION') && (
                      <button
                        onClick={() => handleOpenEdit(report)}
                        className="px-3 py-1 bg-surface-subtle hover:bg-line-border text-content-main rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-primary" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-surface-subtle rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-content-secondary">Reported Price:</span>{' '}
                    <strong className="text-primary-dark font-bold text-sm">
                      {report.originalPrice.toFixed(2)} ETB /{' '}
                      {report.quantity > 1 ? `${report.quantity} ` : ''}
                      {report.originalUnit?.symbol}
                    </strong>
                  </div>

                  {report.normalizedPrice && (
                    <div>
                      <span className="text-content-secondary">Normalized:</span>{' '}
                      <strong className="text-content-main font-semibold">
                        {report.normalizedPrice.toFixed(2)} ETB/{report.normalizedUnit?.symbol}
                      </strong>
                    </div>
                  )}

                  <div className="text-[11px] text-content-muted">
                    Submitted: {new Date(report.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {/* Moderation Feedback Area if rejected or correction requested */}
                {report.moderationReason && (
                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Moderation Feedback:</span>
                    </div>
                    <p className="pl-5 leading-relaxed">{report.moderationReason}</p>
                    {report.status === 'NEEDS_CORRECTION' && (
                      <p className="pl-5 text-[11px] text-indigo-700 font-medium">
                        Click "Edit" above to revise the price or quantity and resubmit for review.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-surface border border-line-border rounded-3xl p-12 text-center space-y-3">
            <PlusCircle className="w-12 h-12 text-content-muted mx-auto" />
            <h3 className="text-base font-semibold text-content-main">No submissions yet</h3>
            <p className="text-xs text-content-secondary max-w-sm mx-auto">
              You haven't submitted any market price reports yet. Help the community by contributing your first price!
            </p>
            <Link
              to="/submit"
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-hover shadow-sm transition-colors touch-target"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Submit Observed Price</span>
            </Link>
          </div>
        )}
      </div>

      {/* Edit Submission Modal */}
      <Modal
        isOpen={!!editingReport}
        onClose={() => setEditingReport(null)}
        title={`Edit Price Submission — ${editingReport?.product?.name}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
              {editError}
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Observed Price in ETB
            </label>
            <input
              type="number"
              step="0.01"
              value={editPrice || ''}
              onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)}
              className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target font-bold"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Notes / Correction Details
            </label>
            <textarea
              rows={3}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white resize-none"
              placeholder="Clarify unit, package size, or corrected rate..."
            />
          </div>

          <p className="text-[11px] text-content-muted">
            Saving changes will resubmit the observation into the moderation queue with status <strong>PENDING</strong>.
          </p>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingReport(null)}
              className="flex-1 py-2.5 px-4 bg-surface-subtle hover:bg-line-border text-content-main rounded-xl text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="flex-1 py-2.5 px-4 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
            >
              {updateMutation.isPending ? 'Updating...' : 'Save & Resubmit'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
