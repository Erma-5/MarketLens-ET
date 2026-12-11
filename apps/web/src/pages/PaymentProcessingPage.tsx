import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, AlertCircle, RefreshCw, ArrowLeft, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const PaymentProcessingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshSubscription } = useAuth();

  // Chapa redirects with `?trx_ref=...` or `?tx_ref=...`
  const txRef = searchParams.get('tx_ref') || searchParams.get('trx_ref') || searchParams.get('reference');

  const [status, setStatus] = useState<'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'EXPIRED'>('PENDING');
  const [message, setMessage] = useState<string>('Verifying transaction with Chapa payment gateway...');
  const [pollCount, setPollCount] = useState<number>(0);
  const [isPolling, setIsPolling] = useState<boolean>(true);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const checkStatus = async () => {
    if (!txRef) {
      setStatus('FAILED');
      setMessage('Missing payment transaction reference. Unable to verify payment.');
      setIsPolling(false);
      return;
    }

    try {
      const data = await api.getPaymentStatus(txRef);
      setStatus(data.status);
      setMessage(data.message || 'Payment status updated.');

      if (data.status === 'SUCCESS') {
        setIsPolling(false);
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        await refreshSubscription();
        // Redirect to success page with ref
        setTimeout(() => {
          navigate(`/payment/success?reference=${encodeURIComponent(txRef)}`, { replace: true });
        }, 1200);
      } else if (data.status === 'FAILED' || data.status === 'CANCELLED' || data.status === 'EXPIRED') {
        setIsPolling(false);
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        setTimeout(() => {
          navigate(
            `/payment/failed?reference=${encodeURIComponent(txRef)}&status=${data.status}&reason=${encodeURIComponent(
              data.message || 'Payment was not completed',
            )}`,
            { replace: true },
          );
        }, 1200);
      }
    } catch (err: any) {
      // If error occurs during verification call
      if (pollCount > 15) {
        setIsPolling(false);
        setMessage(err.message || 'Verification timed out. Please check your transaction reference.');
      }
    }
  };

  useEffect(() => {
    if (!txRef) {
      setStatus('FAILED');
      setMessage('No transaction reference found in request URL.');
      setIsPolling(false);
      return;
    }

    // Immediate initial check
    checkStatus();

    // Start polling every 2.5 seconds (up to 30 attempts = ~75s)
    pollIntervalRef.current = setInterval(() => {
      setPollCount((prev) => {
        if (prev >= 30) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setIsPolling(false);
          setMessage('Transaction verification took longer than expected. Please verify via status check or retry.');
          return prev;
        }
        checkStatus();
        return prev + 1;
      });
    }, 2500);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [txRef]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full bg-white border border-[#E1E8E2] rounded-2xl p-8 text-center shadow-sm">
        {/* Animated Brand Pulse */}
        <div className="w-16 h-16 rounded-2xl bg-[#178354]/10 text-[#178354] flex items-center justify-center mx-auto mb-6 relative">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>

        <h1 className="text-xl font-black text-[#17231D] tracking-tight">
          Verifying Chapa Payment
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#65736A] leading-relaxed">
          Please wait while our server verifies the financial transaction with the Chapa API gateway.
        </p>

        {txRef && (
          <div className="mt-5 p-3 rounded-xl bg-[#F8FAF9] border border-[#E1E8E2] text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#65736A] block">
              Reference Code
            </span>
            <span className="text-xs font-mono font-semibold text-[#17231D] break-all">
              {txRef}
            </span>
          </div>
        )}

        {/* Status progress pill */}
        <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-medium border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5 text-[#178354]" />
          <span>{message}</span>
        </div>

        {!isPolling && status === 'PENDING' && (
          <div className="mt-6 pt-4 border-t border-[#E1E8E2] space-y-3">
            <button
              onClick={() => {
                setIsPolling(true);
                setPollCount(0);
                checkStatus();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Check Status Again
            </button>
            <Link
              to="/subscribe"
              className="inline-flex items-center gap-1.5 text-xs text-[#65736A] hover:text-[#17231D] font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Subscription Options
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

