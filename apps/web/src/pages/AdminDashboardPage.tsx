import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  History,
  Store,
  Calendar,
  User,
  Filter,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export const AdminDashboardPage: React.FC = () => {
  const { user, isStaff, isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'pending' | 'audit'>('pending');

  // Modal State for Moderation Action
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [targetStatus, setTargetStatus] = useState<'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION'>(
    'APPROVED',
  );
  const [moderationReason, setModerationReason] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);

  // Queries
  const { data: pendingReports, isLoading: reportsLoading } = useQuery({
    queryKey: ['pendingReports'],
    queryFn: () => api.getPendingReports(),
    enabled: isStaff,
  });

  const { data: auditLogs, isLoading: auditLoading } = useQuery({
    queryKey: ['auditLogs'],
    queryFn: () => api.getAuditLogs(50),
    enabled: isAdmin && activeTab === 'audit',
  });

  const { data: summary } = useQuery({
    queryKey: ['platformSummary'],
    queryFn: () => api.getSummary(),
    enabled: isStaff,
  });

  // Moderation Mutation
  const moderateMutation = useMutation({
    mutationFn: (vars: { id: string; status: string; reason?: string }) =>
      api.moderateReport(vars.id, {
        status: vars.status,
        moderationReason: vars.reason,
      }),
    onSuccess: () => {
      setSelectedReport(null);
      setModerationReason('');
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['pendingReports'] });
      queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
      queryClient.invalidateQueries({ queryKey: ['recentReports'] });
      queryClient.invalidateQueries({ queryKey: ['auditLogs'] });
    },
    onError: (err: ApiError) => {
      setActionError(err.message || 'Failed to update moderation status');
    },
  });

  const handleOpenModerate = (
    report: any,
    status: 'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION',
  ) => {
    setSelectedReport(report);
    setTargetStatus(status);
    setModerationReason(
      status === 'APPROVED' ? 'Verified price report matches local market expectations.' : '',
    );
    setActionError(null);
  };

  const handleConfirmModerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    if (
      (targetStatus === 'REJECTED' || targetStatus === 'NEEDS_CORRECTION') &&
      (!moderationReason || moderationReason.trim().length === 0)
    ) {
      setActionError('A reason is required when rejecting or requesting correction of a report.');
      return;
    }
    moderateMutation.mutate({
      id: selectedReport.id,
      status: targetStatus,
      reason: moderationReason,
    });
  };

  if (!isStaff) {
    return (
      <div className="max-w-md mx-auto my-12 bg-surface border border-line-border rounded-3xl p-8 text-center space-y-4 shadow-card">
        <ShieldCheck className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-content-main">Access Restricted</h2>
        <p className="text-xs text-content-secondary">
          You must be an authorized Moderator or Administrator to access this dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-accent-gold-dark font-semibold text-xs tracking-wider uppercase">
            <ShieldCheck className="w-4 h-4" />
            <span>Platform Moderation & Trust Governance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-main tracking-tight">
            Moderator Control Center
          </h1>
          <p className="text-sm text-content-secondary mt-0.5">
            Review community price reports, inspect anomalies, verify unit conversions, and audit changes.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-surface-subtle border border-line-border p-1 rounded-2xl">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all touch-target ${
              activeTab === 'pending'
                ? 'bg-primary text-white shadow-sm'
                : 'text-content-secondary hover:text-content-main'
            }`}
          >
            Review Queue ({pendingReports?.length || 0})
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all touch-target ${
                activeTab === 'audit'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-content-secondary hover:text-content-main'
              }`}
            >
              Audit Trail
            </button>
          )}
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-amber-700 font-medium">Pending Review</span>
          <div className="text-2xl font-black text-amber-600 mt-1">
            {summary?.pendingReports ?? '—'}
          </div>
        </div>
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-emerald-700 font-medium">Approved Reports</span>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {summary?.approvedReports ?? '—'}
          </div>
        </div>
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-content-secondary font-medium">Active Markets</span>
          <div className="text-2xl font-black text-content-main mt-1">
            {summary?.activeMarkets ?? '—'}
          </div>
        </div>
        <div className="bg-surface border border-line-border rounded-2xl p-4 shadow-subtle">
          <span className="text-xs text-content-secondary font-medium">Active Contributors</span>
          <div className="text-2xl font-black text-content-main mt-1">
            {summary?.registeredContributors ?? '—'}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'pending' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-content-main">
              Incoming Reports Requiring Triage
            </h2>
            <span className="text-xs text-content-secondary">
              Ordered newest to oldest
            </span>
          </div>

          {reportsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-surface-subtle animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : pendingReports && pendingReports.length > 0 ? (
            <div className="space-y-4">
              {pendingReports.map((report) => {
                const hasAnomalyFlag = report.notes?.includes('[FLAG:');
                return (
                  <div
                    key={report.id}
                    className={`bg-surface border rounded-3xl p-5 shadow-subtle hover:shadow-card transition-all space-y-4 ${
                      hasAnomalyFlag
                        ? 'border-amber-300 bg-amber-50/20'
                        : 'border-line-border'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-content-main text-base">
                            {report.product.name}
                          </h3>
                          {report.status === 'NEEDS_CORRECTION' ? (
                            <Badge variant="correction">Correction Resubmitted</Badge>
                          ) : (
                            <Badge variant="pending">Pending Review</Badge>
                          )}
                          {hasAnomalyFlag && (
                            <Badge variant="sparse" className="flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              <span>Flagged by System</span>
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-content-secondary mt-1">
                          <span className="flex items-center gap-1 font-medium text-content-main">
                            <Store className="w-3.5 h-3.5 text-primary" />
                            {report.market.name}
                          </span>
                          <span>•</span>
                          <span>
                            Observed:{' '}
                            {new Date(report.observationDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          <span>•</span>
                          <span>Contributor: {report.contributor?.displayName}</span>
                        </div>
                      </div>

                      {/* Moderation Actions Button Group */}
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          onClick={() => handleOpenModerate(report, 'APPROVED')}
                          className="flex-1 sm:flex-none px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 touch-target"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => handleOpenModerate(report, 'NEEDS_CORRECTION')}
                          className="flex-1 sm:flex-none px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 touch-target"
                        >
                          <span>Request Correction</span>
                        </button>
                        <button
                          onClick={() => handleOpenModerate(report, 'REJECTED')}
                          className="flex-1 sm:flex-none px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 touch-target"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>

                    {/* Price Calculation Inspection Box */}
                    <div className="bg-surface-subtle rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-content-secondary">Reported Value</span>
                        <div className="text-base font-extrabold text-content-main mt-0.5">
                          {report.originalPrice.toFixed(2)} ETB
                        </div>
                        <span className="text-[11px] text-content-muted">
                          for {report.quantity} {report.originalUnit?.symbol} ({report.originalUnit?.name})
                        </span>
                      </div>

                      <div>
                        <span className="text-content-secondary">Normalized Rate</span>
                        <div className="text-base font-extrabold text-primary-dark mt-0.5">
                          {report.normalizedPrice
                            ? `${report.normalizedPrice.toFixed(2)} ETB`
                            : 'N/A'}
                        </div>
                        <span className="text-[11px] text-content-muted">
                          per 1 {report.product.canonicalUnit?.symbol} ({report.product.canonicalUnit?.name})
                        </span>
                      </div>

                      <div>
                        <span className="text-content-secondary">Observation Notes</span>
                        <p className="mt-0.5 text-content-main font-medium line-clamp-2">
                          {report.notes || 'No special contributor note provided.'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-surface border border-line-border rounded-3xl p-12 text-center space-y-3">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-base font-semibold text-content-main">Review queue is empty!</h3>
              <p className="text-xs text-content-secondary max-w-sm mx-auto">
                All submitted market observations have been reviewed. Great job maintaining community data quality!
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Audit Trail Tab */
        <div className="bg-surface border border-line-border rounded-3xl p-6 shadow-subtle space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-content-main">
              Immutable Platform Audit Log
            </h2>
          </div>

          {auditLoading ? (
            <div className="h-64 bg-surface-subtle animate-pulse rounded-2xl" />
          ) : auditLogs && auditLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-content-main">
                <thead className="bg-surface-subtle text-content-secondary uppercase font-semibold border-b border-line-border">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Entity</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-border">
                  {auditLogs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-surface-subtle/50 transition-colors">
                      <td className="py-3 px-4 font-mono text-[11px] text-content-secondary">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-bold text-primary-dark">{log.action}</td>
                      <td className="py-3 px-4">
                        {log.actor?.displayName || 'SYSTEM'} ({log.actor?.role || 'SYSTEM'})
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] bg-surface-subtle px-2 py-0.5 rounded border border-line-border">
                          {log.entityType}:{log.entityId.slice(0, 8)}...
                        </span>
                      </td>
                      <td className="py-3 px-4 text-content-secondary max-w-xs truncate">
                        {log.metadata ? JSON.stringify(log.metadata) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-content-secondary py-8 text-center">
              No audit records recorded yet.
            </p>
          )}
        </div>
      )}

      {/* Moderation Action Modal */}
      <Modal
        isOpen={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        title={`Moderate Report — ${selectedReport?.product?.name}`}
      >
        <form onSubmit={handleConfirmModerate} className="space-y-4">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
              {actionError}
            </div>
          )}

          <div className="bg-surface-subtle rounded-2xl p-4 text-xs space-y-1 border border-line-border">
            <p>
              <strong className="text-content-main">Market:</strong> {selectedReport?.market?.name}
            </p>
            <p>
              <strong className="text-content-main">Price:</strong>{' '}
              {selectedReport?.originalPrice.toFixed(2)} ETB for {selectedReport?.quantity}{' '}
              {selectedReport?.originalUnit?.symbol} (Normalized:{' '}
              {selectedReport?.normalizedPrice?.toFixed(2)} ETB/
              {selectedReport?.product?.canonicalUnit?.symbol})
            </p>
            <p>
              <strong className="text-content-main">Contributor:</strong>{' '}
              {selectedReport?.contributor?.displayName}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Moderation Decision
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTargetStatus('APPROVED')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                  targetStatus === 'APPROVED'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-surface-subtle border-line-border text-content-main'
                }`}
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => setTargetStatus('NEEDS_CORRECTION')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                  targetStatus === 'NEEDS_CORRECTION'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-surface-subtle border-line-border text-content-main'
                }`}
              >
                Need Fix
              </button>
              <button
                type="button"
                onClick={() => setTargetStatus('REJECTED')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                  targetStatus === 'REJECTED'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-surface-subtle border-line-border text-content-main'
                }`}
              >
                Reject
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Moderation Reason / Guidance{' '}
              {(targetStatus === 'REJECTED' || targetStatus === 'NEEDS_CORRECTION') && (
                <span className="text-rose-600">* Required</span>
              )}
            </label>
            <textarea
              rows={3}
              value={moderationReason}
              onChange={(e) => setModerationReason(e.target.value)}
              placeholder="Provide clear rationale for approval, rejection, or required clarification..."
              className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-xs text-content-main focus:bg-white resize-none"
              required={targetStatus !== 'APPROVED'}
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedReport(null)}
              className="flex-1 py-2.5 px-4 bg-surface-subtle hover:bg-line-border text-content-main rounded-xl text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={moderateMutation.isPending}
              className={`flex-1 py-2.5 px-4 text-white rounded-xl text-xs font-bold shadow-sm transition-colors ${
                targetStatus === 'APPROVED'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : targetStatus === 'NEEDS_CORRECTION'
                    ? 'bg-indigo-600 hover:bg-indigo-700'
                    : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {moderateMutation.isPending
                ? 'Saving Decision...'
                : `Confirm ${targetStatus === 'NEEDS_CORRECTION' ? 'Correction Request' : targetStatus}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
