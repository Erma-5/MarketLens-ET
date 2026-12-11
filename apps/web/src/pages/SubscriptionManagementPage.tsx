import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  ShieldCheck,
  Calendar,
  Clock,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  FileText,
  Zap,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const SubscriptionManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, refreshSubscription } = useAuth();

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [data, setData] = useState<any>(null);
  const [myPayments, setMyPayments] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadSubscription = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [subRes, paymentsRes] = await Promise.all([
        api.getMySubscription(),
        api.getMyPayments().catch(() => []),
      ]);
      setData(subRes);
      setMyPayments(paymentsRes || []);
      await refreshSubscription();
    } catch (err: any) {
      setError(err.message || 'Failed to load subscription information');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/my-subscription');
      return;
    }
    loadSubscription();
  }, [isAuthenticated]);

  const hasActive = data?.hasActiveSubscription;
  const currentSub = data?.subscription;
  const payments = myPayments.length > 0 ? myPayments : data?.paymentHistory || [];

  const pendingPayments = payments.filter((p: any) => p.status === 'PENDING');
  const rejectedPayments = payments.filter((p: any) => p.status === 'REJECTED');

  return (
    <div className="max-w-5xl mx-auto py-6 sm:py-10 px-4 sm:px-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#E1E8E2]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#17231D] tracking-tight">
            My Subscription & Billing
          </h1>
          <p className="text-xs sm:text-sm text-[#65736A] mt-1">
            View your current membership tier, manual payment requests, and verified Ethiopian payment transactions.
          </p>
        </div>

        <button
          onClick={loadSubscription}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E1E8E2] text-xs font-semibold text-[#17231D] hover:bg-gray-50 transition-colors shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Status</span>
        </button>
      </div>

      {error && (
        <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {/* Notifications Banner for Pending / Rejected */}
      {pendingPayments.length > 0 && (
        <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Pending Payment Verification</p>
            <p className="text-xs text-amber-800 mt-0.5">
              You have {pendingPayments.length} payment submission(s) currently awaiting administrator review. Your subscription will be activated automatically upon manual confirmation.
            </p>
          </div>
        </div>
      )}

      {rejectedPayments.length > 0 && (
        <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Rejected Payment Notice</p>
            <p className="text-xs text-red-800 mt-0.5">
              A recent payment submission was rejected. Reason:{' '}
              <em>"{rejectedPayments[0].rejectionReason || 'Transaction could not be verified'}"</em>. You can retry with a valid reference code from the Subscribe page.
            </p>
          </div>
        </div>
      )}

      {/* Subscription Status Card */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white border border-[#E1E8E2] rounded-2xl p-6 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#65736A]">
              Current Access Tier
            </span>
            {hasActive ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                ACTIVE PREMIUM SUBSCRIBER
              </span>
            ) : pendingPayments.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                <Clock className="w-3 h-3 text-amber-600" />
                PENDING VERIFICATION
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-[#65736A]">
                FREE PLAN (SAMPLE ACCESS)
              </span>
            )}
          </div>

          <div className="mt-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#17231D]">
              {hasActive
                ? currentSub?.plan?.name || 'Premium Access Active'
                : 'Free Account (Sample Intelligence)'}
            </h2>
            <p className="text-xs sm:text-sm text-[#65736A] mt-1">
              {hasActive
                ? 'You have unrestricted access to all real-time market records, price analytics, and historical series.'
                : 'You are currently viewing sample product listings and illustrative market data. Upgrade to unlock full access.'}
            </p>
          </div>

          {hasActive && currentSub && (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E1E8E2]">
              <div>
                <span className="text-[11px] font-medium text-[#65736A] block">Started Date</span>
                <span className="text-xs sm:text-sm font-bold text-[#17231D]">
                  {currentSub.startedAt ? new Date(currentSub.startedAt).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-[#65736A] block">Expiration Date</span>
                <span className="text-xs sm:text-sm font-bold text-[#17231D]">
                  {currentSub.expiresAt ? new Date(currentSub.expiresAt).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-[#65736A] block">Remaining Days</span>
                <span className="text-xs sm:text-sm font-black text-[#178354]">
                  {data?.daysRemaining ?? 0} days
                </span>
              </div>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-[#E1E8E2] flex items-center justify-between">
            <div className="text-xs text-[#65736A]">
              Current Plan:{' '}
              <strong>{currentSub?.plan?.name || 'Free Tier'}</strong>
            </div>
            {!hasActive ? (
              <Link
                to="/subscribe"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-colors shadow-2xs"
              >
                <Zap className="w-3.5 h-3.5 fill-white" />
                Upgrade to Premium
              </Link>
            ) : (
              <Link
                to="/subscribe"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#178354] hover:underline"
              >
                Extend / Renew Plan &rarr;
              </Link>
            )}
          </div>
        </div>

        {/* Security & Instructions Info */}
        <div className="bg-[#F8FAF9] border border-[#E1E8E2] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#178354]/10 text-[#178354] flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#17231D]">Supported Ethiopian Banks</h3>
            <p className="text-xs text-[#65736A] mt-1.5 leading-relaxed">
              Payments are supported across <strong>Telebirr, CBE, Bank of Abyssinia, Awash Bank</strong>, and <strong>Dashen Bank</strong>. Manual payments are verified and approved by system administrators.
            </p>
          </div>

          <div className="pt-4 border-t border-[#E1E8E2] text-[11px] text-[#65736A]">
            Questions regarding verification? Contact support@marketlens.et
          </div>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="mt-10 bg-white border border-[#E1E8E2] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-5 sm:p-6 border-b border-[#E1E8E2] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#17231D] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#178354]" />
              Payment History & Verification Status
            </h3>
            <p className="text-xs text-[#65736A] mt-0.5">
              History of manual bank submissions and Chapa transactions.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-gray-100 text-[#17231D]">
            {payments.length} Records
          </span>
        </div>

        {payments.length === 0 ? (
          <div className="p-8 text-center">
            <CreditCard className="w-8 h-8 text-[#8E9E94] mx-auto mb-2" />
            <p className="text-xs font-medium text-[#65736A]">No payment submissions found.</p>
            <Link
              to="/subscribe"
              className="inline-block mt-3 text-xs font-bold text-[#178354] hover:underline"
            >
              Subscribe now to unlock all market intelligence
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#65736A] uppercase font-bold border-b border-[#E1E8E2]">
                <tr>
                  <th className="px-5 py-3">Reference / Txn ID</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Submission Date</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E8E2]">
                {payments.map((p: any) => (
                  <tr key={p.id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-3.5 font-mono text-[11px] font-semibold text-[#17231D]">
                      {p.merchantReference}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#17231D]">
                      {p.amount} {p.currency}
                    </td>
                    <td className="px-5 py-3.5 text-[#65736A] capitalize">
                      {p.paymentMethod || 'Manual Transfer'}
                    </td>
                    <td className="px-5 py-3.5">
                      {p.status === 'SUCCESS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          ACTIVE / APPROVED
                        </span>
                      ) : p.status === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          PENDING VERIFICATION
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                          <XCircle className="w-3 h-3" />
                          {p.status}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#65736A]">
                      {new Date(p.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-[#65736A] text-[11px] max-w-xs truncate">
                      {p.rejectionReason ? (
                        <span className="text-red-600 font-semibold">Rejected: {p.rejectionReason}</span>
                      ) : (
                        p.notes || '-'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
