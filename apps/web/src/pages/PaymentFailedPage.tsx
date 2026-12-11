import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { XCircle, AlertTriangle, ArrowLeft, RefreshCw, ShieldAlert } from 'lucide-react';

export const PaymentFailedPage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const reference = searchParams.get('reference') || searchParams.get('tx_ref');
  const status = searchParams.get('status') || 'FAILED';
  const reason = searchParams.get('reason') || 'The transaction could not be completed or was cancelled by the user.';

  return (
    <div className="min-h-[60vh] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full bg-white border border-[#E1E8E2] rounded-3xl p-8 sm:p-10 text-center shadow-sm">
        {/* Failed Icon */}
        <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto mb-6">
          <XCircle className="w-8 h-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100/60 text-red-700 text-xs font-bold mb-2">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>PAYMENT NOT COMPLETED</span>
        </div>

        <h1 className="text-2xl font-black text-[#17231D] tracking-tight">
          Payment Was Unsuccessful
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#65736A] leading-relaxed">
          We were unable to verify your payment through Chapa. Protected platform intelligence remains locked
          until an active, verified subscription is detected.
        </p>

        {/* Failure Details Card */}
        <div className="mt-6 p-4 rounded-xl bg-red-50/60 border border-red-200 text-left space-y-2">
          {reference && (
            <div className="text-xs">
              <span className="text-red-900 font-semibold block text-[10px] uppercase">Transaction Ref:</span>
              <span className="font-mono text-red-800 break-all">{reference}</span>
            </div>
          )}
          <div className="text-xs">
            <span className="text-red-900 font-semibold block text-[10px] uppercase">Reason:</span>
            <span className="text-red-700">{reason}</span>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-5 p-3 rounded-xl bg-[#F8FAF9] border border-[#E1E8E2] text-left flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-[#65736A] leading-snug">
            If you were debited by Telebirr, CBE Birr, or your bank, please keep your reference number
            and contact platform support. No subscription is activated without full gateway confirmation.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 space-y-3">
          <Link
            to="/subscribe"
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Payment Again (200 ETB)</span>
          </Link>

          <Link
            to="/"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-[#65736A] hover:text-[#17231D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sample Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

