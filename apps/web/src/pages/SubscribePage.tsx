import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldCheck,
  Zap,
  TrendingUp,
  BarChart3,
  FileSpreadsheet,
  ArrowRight,
  Lock,
  ArrowLeft,
  AlertCircle,
  Clock,
  Sparkles,
  CreditCard,
  Building,
  Upload,
  Copy,
  Check,
  Smartphone,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { MobileMoneyModal } from '../components/payment/MobileMoneyModal';

export const SubscribePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, hasActiveSubscription } = useAuth();

  const [plans, setPlans] = useState<any[]>([]);
  const [manualAccounts, setManualAccounts] = useState<any[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [selectedAccountMethod, setSelectedAccountMethod] = useState<string>('telebirr');
  const [paymentMode, setPaymentMode] = useState<'PUSH' | 'MANUAL' | 'CHAPA'>('PUSH');
  const [isMobileMoneyModalOpen, setIsMobileMoneyModalOpen] = useState(false);

  // Manual payment submission state
  const [transactionReference, setTransactionReference] = useState<string>('');
  const [depositorNotes, setDepositorNotes] = useState<string>('');
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const queryParams = new URLSearchParams(location.search);
  const reason = queryParams.get('reason');
  const redirectTarget = queryParams.get('redirect') || '/';

  useEffect(() => {
    let mounted = true;
    Promise.all([api.getSubscriptionPlans(), api.getPaymentMethods()])
      .then(([plansData, methodsData]) => {
        if (!mounted) return;
        const activePlans = (plansData || []).filter((p: any) => p.isActive);
        setPlans(activePlans);
        if (activePlans.length > 0) {
          const defaultPlan = activePlans.find((p: any) => p.durationDays === 30) || activePlans[0];
          setSelectedPlanId(defaultPlan.id);
        }
        if (methodsData && methodsData.manualAccounts) {
          setManualAccounts(methodsData.manualAccounts);
          if (methodsData.manualAccounts.length > 0) {
            setSelectedAccountMethod(methodsData.manualAccounts[0].id);
          }
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message || 'Failed to load subscription details');
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleCopyAccount = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Receipt file size must be less than 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate(`/login?redirect=/subscribe?redirect=${encodeURIComponent(redirectTarget)}`);
      return;
    }

    if (!transactionReference.trim()) {
      setError('Please provide the transaction reference or SMS code from your payment confirmation.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const res = await api.submitManualPayment({
        planId: selectedPlanId,
        paymentMethod: selectedAccountMethod,
        transactionReference: transactionReference.trim(),
        receiptUrl: receiptUrl || undefined,
        notes: depositorNotes.trim() || undefined,
      });

      setSubmissionSuccess(
        res.message ||
        'Your payment has been submitted successfully. Your subscription will be activated after administrator verification.',
      );
      setTransactionReference('');
      setReceiptUrl('');
      setDepositorNotes('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit payment verification request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChapaCheckout = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=/subscribe?redirect=${encodeURIComponent(redirectTarget)}`);
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const res = await api.createCheckoutSession({ planId: selectedPlanId || undefined });
      if (res && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      } else {
        throw new Error('Failed to retrieve checkout URL from payment gateway');
      }
    } catch (err: any) {
      setError(err.message || 'Payment initialization failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0] || {
    name: 'Monthly Subscription',
    price: 200,
    currency: 'ETB',
    durationDays: 30,
  };

  const currentManualAccount =
    manualAccounts.find((m) => m.id === selectedAccountMethod) ||
    manualAccounts[0] || {
      id: 'telebirr',
      name: 'Telebirr',
      accountNumber: '0964257718',
      accountName: 'MarketLens ET',
      instructions: 'Send money to Telebirr number 0964257718.',
    };

  return (
    <div className="max-w-6xl mx-auto py-6 sm:py-10 px-4 sm:px-6">
      {/* Return to sample / dashboard bar */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          to={redirectTarget}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#178354] hover:text-[#105C3B] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Previous Screen
        </Link>
        {hasActiveSubscription && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Premium Access Active
          </span>
        )}
      </div>

      {/* Hero Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#178354]/10 text-[#178354] text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>MARKETLENS ET SUBSCRIPTION</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[#17231D] tracking-tight">
          Choose Your Market Intelligence Plan
        </h1>
        <p className="mt-3 text-xs sm:text-sm text-[#65736A] leading-relaxed">
          Free users can explore sample listings and price records. Premium members unlock all Ethiopian regional
          market price reports, 90-day trend analytics, and unlimited price comparisons.
        </p>

        {reason === 'premium' && (
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm text-left">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>The content you requested is part of our full platform intelligence. Please choose a subscription plan below.</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-8 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-3 max-w-3xl mx-auto">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Notice</p>
            <p className="text-xs text-red-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {submissionSuccess && (
        <div className="mb-8 p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center max-w-2xl mx-auto shadow-sm">
          <CheckCircle2 className="w-10 h-10 text-[#178354] mx-auto mb-3" />
          <h3 className="text-base font-black text-[#17231D]">Payment Submitted Successfully</h3>
          <p className="text-xs text-[#65736A] mt-1.5 leading-relaxed">{submissionSuccess}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/my-subscription"
              className="px-4 py-2 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-colors"
            >
              Check My Subscription Status
            </Link>
            {redirectTarget && redirectTarget !== '/' && (
              <Link
                to={redirectTarget}
                className="px-4 py-2 rounded-xl bg-white border border-[#178354] text-xs font-bold text-[#178354] hover:bg-[#F2F6F3]"
              >
                Continue to Previous Page
              </Link>
            )}
            <Link
              to="/"
              className="px-4 py-2 rounded-xl bg-white border border-[#E1E8E2] text-xs font-semibold text-[#17231D] hover:bg-gray-50"
            >
              Return Home
            </Link>
          </div>
        </div>
      )}

      {/* Step 1: Select Plan Tier (Grid of 4 Configurable Plans) */}
      <div className="mb-10">
        <h2 className="text-base font-bold text-[#17231D] mb-4 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#178354] text-white text-xs font-bold flex items-center justify-center">
            1
          </span>
          Select Subscription Duration
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((p) => {
            const isSelected = p.id === selectedPlanId;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPlanId(p.id)}
                className={`p-5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${isSelected
                  ? 'border-[#178354] bg-[#F8FAF7] shadow-sm'
                  : 'border-[#E1E8E2] bg-white hover:border-[#178354]/40'
                  }`}
              >
                {isSelected && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#178354] text-white flex items-center justify-center text-[10px]">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div>
                  <h3 className="font-bold text-sm text-[#17231D]">{p.name}</h3>
                  <p className="text-[11px] text-[#65736A] mt-0.5">{p.durationDays} Days Unrestricted Access</p>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-[#178354]">{p.price}</span>
                    <span className="text-xs font-bold text-[#17231D]">{p.currency}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E1E8E2] text-[10px] text-[#65736A] space-y-1">
                  <div>&bull; All Ethiopian regional markets</div>
                  <div>&bull; Unlimited price comparisons</div>
                  <div>&bull; Full historical trends</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 2: Payment Method and Submission Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Ethiopian Payment Instructions Card */}
        <div className="lg:col-span-6 bg-white border border-[#E1E8E2] rounded-2xl p-6 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#17231D] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#178354] text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              Select Payment Method
            </h2>
            <div className="flex bg-[#F0F4F1] p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setPaymentMode('PUSH')}
                className={`px-2.5 py-1 rounded-md font-bold text-[11px] transition-colors cursor-pointer ${paymentMode === 'PUSH'
                    ? 'bg-[#105C3B] text-white shadow-2xs'
                    : 'text-[#65736A] hover:text-[#17231D]'
                  }`}
              >
                Instant Mobile Push
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode('MANUAL')}
                className={`px-2.5 py-1 rounded-md font-bold text-[11px] transition-colors cursor-pointer ${paymentMode === 'MANUAL'
                    ? 'bg-[#105C3B] text-white shadow-2xs'
                    : 'text-[#65736A] hover:text-[#17231D]'
                  }`}
              >
                Bank Transfer / Slip
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode('CHAPA')}
                className={`px-2.5 py-1 rounded-md font-bold text-[11px] transition-colors cursor-pointer ${paymentMode === 'CHAPA'
                    ? 'bg-[#105C3B] text-white shadow-2xs'
                    : 'text-[#65736A] hover:text-[#17231D]'
                  }`}
              >
                Web Checkout
              </button>
            </div>
          </div>

          {paymentMode === 'PUSH' ? (
            <div className="space-y-4 py-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center mx-auto mb-1">
                <Smartphone className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-[#17231D]">
                  Direct Mobile Money Push (USSD PIN Prompt)
                </h3>
                <p className="text-xs text-[#65736A] max-w-sm mx-auto leading-relaxed">
                  Triggers an instant payment prompt on your phone via Chapa. Enter your mobile money PIN to activate immediately without uploading receipts!
                </p>
              </div>

              <div className="bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl p-3.5 flex items-center justify-between text-xs max-w-sm mx-auto">
                <div className="text-left">
                  <span className="text-[10px] text-[#65736A] block">Selected Plan</span>
                  <span className="font-bold text-[#17231D]">{selectedPlan?.name || 'Monthly Access'}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#65736A] block">Amount</span>
                  <span className="text-base font-black text-[#105C3B]">
                    {selectedPlan?.price || 102.5} {selectedPlan?.currency || 'ETB'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMobileMoneyModalOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-emerald-300" />
                <span>Upgrade with Mobile Money Push ({selectedPlan?.price || 102.5} ETB)</span>
              </button>
            </div>
          ) : paymentMode === 'MANUAL' ? (
            <div className="space-y-4">
              {/* Account Selector Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {manualAccounts.map((acc) => {
                  const isSelected = acc.id === selectedAccountMethod;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setSelectedAccountMethod(acc.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                        ? 'border-[#178354] bg-[#E7F4EE] text-[#105C3B] font-bold shadow-2xs'
                        : 'border-[#E1E8E2] bg-white text-[#17231D] hover:bg-gray-50'
                        }`}
                    >
                      <span className="text-xs block truncate">{acc.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Account Detail Card */}
              <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#E1E8E2] space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#E1E8E2]">
                  <span className="text-[11px] font-semibold text-[#65736A]">Account Institution</span>
                  <span className="text-xs font-bold text-[#17231D]">{currentManualAccount.name}</span>
                </div>

                <div className="flex items-center justify-between pb-2 border-b border-[#E1E8E2]">
                  <span className="text-[11px] font-semibold text-[#65736A]">Account / Phone Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-[#178354]">
                      {currentManualAccount.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(currentManualAccount.accountNumber, currentManualAccount.id)}
                      className="p-1 rounded bg-white border border-[#E1E8E2] hover:bg-gray-100 text-[#65736A] cursor-pointer"
                      title="Copy account number"
                    >
                      {copiedKey === currentManualAccount.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pb-2 border-b border-[#E1E8E2]">
                  <span className="text-[11px] font-semibold text-[#65736A]">Account Name</span>
                  <span className="text-xs font-semibold text-[#17231D]">
                    {currentManualAccount.accountName || 'MarketLens ET'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#65736A]">Exact Amount to Deposit</span>
                  <span className="text-sm font-black text-[#17231D]">
                    {selectedPlan.price} {selectedPlan.currency}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-[11px] text-amber-900 leading-relaxed">
                <strong>Instruction:</strong> {currentManualAccount.instructions}
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#178354]/10 text-[#178354] flex items-center justify-center mx-auto mb-2">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[#17231D]">Chapa Online Payment Gateway</h3>
              <p className="text-xs text-[#65736A] max-w-sm mx-auto">
                Pay securely using Telebirr or local bank transfer via Chapa hosted checkout with direct verification.
              </p>
              <button
                type="button"
                onClick={handleChapaCheckout}
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>Pay {selectedPlan.price} ETB via Chapa Gateway</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Payment Reference & Receipt Submission Form */}
        <div className="lg:col-span-6 bg-white border border-[#E1E8E2] rounded-2xl p-6 sm:p-7 shadow-sm">
          <h2 className="text-base font-bold text-[#17231D] mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#178354] text-white text-xs font-bold flex items-center justify-center">
              3
            </span>
            Submit Payment for Verification
          </h2>

          <form onSubmit={handleSubmitManualPayment} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#17231D] block mb-1">
                Transaction Reference / SMS Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={transactionReference}
                onChange={(e) => setTransactionReference(e.target.value)}
                placeholder="e.g. FT25039A18B or Telebirr Txn ID"
                required
                className="w-full text-xs p-3 rounded-xl border border-[#E1E8E2] focus:border-[#178354] focus:ring-1 focus:ring-[#178354] focus:outline-none font-mono"
              />
              <span className="text-[10px] text-[#65736A] mt-1 block">
                Found on your SMS receipt or bank transaction confirmation.
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#17231D] block mb-1">
                Upload Receipt Screenshot <span className="text-[#65736A] font-normal">(Optional)</span>
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F8FAF9] border border-[#E1E8E2] hover:bg-gray-100 text-xs font-semibold text-[#17231D] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#178354]" />
                  <span>Choose Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptUpload}
                    className="hidden"
                  />
                </label>
                {receiptUrl && (
                  <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Receipt attached
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#17231D] block mb-1">
                Depositor Name or Notes <span className="text-[#65736A] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={depositorNotes}
                onChange={(e) => setDepositorNotes(e.target.value)}
                placeholder="Name on bank account or phone number used"
                className="w-full text-xs p-2.5 rounded-xl border border-[#E1E8E2] focus:border-[#178354] focus:outline-none"
              />
            </div>

            <div className="p-3 bg-[#F8FAF9] border border-[#E1E8E2] rounded-xl text-[11px] text-[#65736A] space-y-1">
              <div className="font-semibold text-[#17231D]">Verification Policy:</div>
              <div>
                Subscriptions are activated following manual administrator confirmation of bank statement or gateway credit.
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-[#178354] hover:bg-[#105C3B] disabled:bg-[#178354]/50 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Submitting Verification...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit Payment for Verification ({selectedPlan.price} ETB)</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Direct Mobile Money Push Modal */}
      <MobileMoneyModal
        isOpen={isMobileMoneyModalOpen}
        onClose={() => setIsMobileMoneyModalOpen(false)}
        planId={selectedPlan?.id}
        planName={selectedPlan?.name}
        amount={selectedPlan ? Number(selectedPlan.price) : 102.5}
        onSuccess={() => {
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        }}
      />
    </div>
  );
};
