import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, ArrowRight, Calendar, CreditCard, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const PaymentSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshSubscription } = useAuth();

  const reference = searchParams.get('reference') || searchParams.get('tx_ref');
  const [details, setDetails] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    refreshSubscription();

    if (reference) {
      api
        .getPaymentStatus(reference)
        .then((data) => {
          if (mounted) setDetails(data);
        })
        .catch(() => {})
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }

    return () => {
      mounted = false;
    };
  }, [reference]);

  return (
    <div className="min-h-[65vh] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-lg w-full bg-white border border-[#E1E8E2] rounded-3xl p-8 sm:p-10 text-center shadow-md">
        {/* Success Icon */}
        <div className="w-20 h-20 rounded-3xl bg-emerald-50 border border-emerald-200 text-[#178354] flex items-center justify-center mx-auto mb-6 shadow-sm">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#178354]/10 text-[#178354] text-xs font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>PAYMENT VERIFIED & ACTIVE</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-[#17231D] tracking-tight">
          Welcome to Premium Access!
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#65736A] leading-relaxed">
          Your payment of <strong>200 ETB</strong> has been successfully processed and verified by the
          Chapa payment gateway. Your account now has unrestricted access to all MarketLens ET intelligence.
        </p>

        {/* Transaction summary card */}
        <div className="mt-6 bg-[#F8FAF9] border border-[#E1E8E2] rounded-2xl p-5 text-left space-y-3">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E1E8E2]">
            <span className="text-[#65736A] font-medium flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#178354]" />
              Amount Paid
            </span>
            <span className="font-bold text-[#17231D]">200.00 ETB</span>
          </div>

          {reference && (
            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E1E8E2]">
              <span className="text-[#65736A] font-medium">Reference</span>
              <span className="font-mono font-semibold text-[#17231D] text-[11px] truncate max-w-[200px]">
                {reference}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E1E8E2]">
            <span className="text-[#65736A] font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#178354]" />
              Subscription Status
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              ACTIVE
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-[#65736A] font-medium flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#178354]" />
              Valid Duration
            </span>
            <span className="font-semibold text-[#17231D]">
              {details?.expiresAt ? new Date(details.expiresAt).toLocaleDateString() : '30 Days Access'}
            </span>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="mt-8 space-y-3">
          <Link
            to="/compare"
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
          >
            <span>Explore Price Comparisons</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            to="/"
            className="w-full block py-2.5 px-4 rounded-xl text-xs font-bold text-[#65736A] hover:text-[#17231D] hover:bg-gray-100 transition-colors"
          >
            Go to Full Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

