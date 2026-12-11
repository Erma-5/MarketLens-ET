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
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const { data: myReports, isLoading } = useQuery({
    queryKey: ['myReports'],
    queryFn: () => api.getMyReports(),
    enabled: isAuthenticated,
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (vars: { id: string; isActive: boolean }) =>
      api.setPriceReportActiveState(vars.id, vars.isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myReports'] });
      queryClient.invalidateQueries({ queryKey: ['previewReports'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteOwnPriceReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myReports'] });
      queryClient.invalidateQueries({ queryKey: ['previewReports'] });
    },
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

  // Summary counts (Active vs Inactive only — internal approval statuses are never exposed)
  const total = myReports?.length || 0;
  const activeCount = myReports?.filter((r) => r.isActive !== false).length || 0;
  const inactiveCount = myReports?.filter((r) => r.isActive === false).length || 0;

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <Badge variant="approved">ACTIVE</Badge>
    ) : (
      <Badge variant="neutral">INACTIVE</Badge>
    );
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

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/messages"
            className="px-4 py-2.5 bg-surface-subtle hover:bg-primary-light text-content-main rounded-xl text-xs font-bold border border-line-border transition-all"
          >
            Messages
          </Link>
          <Link
            to="/my-subscription"
            className="px-4 py-2.5 bg-surface-subtle hover:bg-primary-light text-content-main rounded-xl text-xs font-bold border border-line-border transition-all"
          >
            Subscription
          </Link>
          <Link
            to="/submit"
            className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 touch-target"
          >
            <PlusCircle className="w-4 h-4 text-accent-gold" />
            <span>New Submission</span>
          </Link>
        </div>
      </div>

      {/* Contribution Stats Strip - Active vs Inactive */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left rounded-2xl p-4 shadow-subtle border transition-all cursor-pointer ${statusFilter === 'ALL'
            ? 'bg-primary/10 border-primary ring-2 ring-primary/30'
            : 'bg-surface border-line-border hover:border-primary/40'
            }`}
        >
          <span className="text-xs text-content-secondary font-medium">Total Submissions</span>
          <div className="text-2xl font-black text-content-main mt-1">{total}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('ACTIVE')}
          className={`text-left rounded-2xl p-4 shadow-subtle border transition-all cursor-pointer ${
            statusFilter === 'ACTIVE'
              ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/30'
              : 'bg-surface border-line-border hover:border-emerald-500/40'
          }`}
        >
          <span className="text-xs text-emerald-700 font-medium">Active</span>
          <div className="text-2xl font-black text-emerald-700 mt-1">{activeCount}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('INACTIVE')}
          className={`text-left rounded-2xl p-4 shadow-subtle border transition-all cursor-pointer ${
            statusFilter === 'INACTIVE'
              ? 'bg-gray-100 border-gray-400 ring-2 ring-gray-400/30'
              : 'bg-surface border-line-border hover:border-gray-400'
          }`}
        >
          <span className="text-xs text-content-secondary font-medium">Inactive (Closed)</span>
          <div className="text-2xl font-black text-content-main mt-1">{inactiveCount}</div>
        </button>
      </div>

      {/* Submissions List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-content-main">
            My Price Observation History
            {statusFilter !== 'ALL' && (
              <span className="text-xs font-semibold ml-2 text-primary-dark">
                (Filtered by {statusFilter.replace('_', ' ')})
              </span>
            )}
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by product or market..."
              className="px-3 py-1.5 text-xs rounded-xl border border-line-border bg-surface focus:outline-none focus:border-primary"
            />
            {statusFilter !== 'ALL' && (
              <button
                onClick={() => setStatusFilter('ALL')}
                className="text-xs text-primary font-semibold hover:underline cursor-pointer shrink-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-surface-subtle animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : myReports && myReports.length > 0 ? (
          <div className="space-y-3">
            {myReports
              .filter((r) => {
                if (statusFilter === 'ACTIVE') return r.isActive !== false;
                if (statusFilter === 'INACTIVE') return r.isActive === false;
                return true;
              })
              .filter((r) => {
                if (!searchTerm.trim()) return true;
                const q = searchTerm.toLowerCase();
                return (
                  r.product.name.toLowerCase().includes(q) ||
                  r.market.name.toLowerCase().includes(q)
                );
              })
              .map((report) => (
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

                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(report.isActive !== false)}
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(report)}
                      className="px-3 py-1 bg-surface-subtle hover:bg-line-border text-content-main rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-primary" />
                      <span>{report.isActive === false ? 'Resubmit / Update' : 'Update Price'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={toggleActiveMutation.isPending}
                      onClick={() =>
                        toggleActiveMutation.mutate({
                          id: report.id,
                          isActive: report.isActive === false,
                        })
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        report.isActive === false
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                      }`}
                    >
                      {report.isActive === false ? 'Set Active' : 'Inactive'}
                    </button>
                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (window.confirm('Delete this submission?')) {
                          deleteMutation.mutate(report.id);
                        }
                      }}
                      className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Delete
                    </button>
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

                {/* Notes */}
                {report.notes && (
                  <div className="p-3 bg-surface-subtle rounded-xl text-xs text-content-secondary">
                    <span className="font-semibold text-content-main">Notes:</span> {report.notes}
                  </div>
                )}
                </div>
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
