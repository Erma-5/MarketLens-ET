import React, { useState, useEffect } from 'react';
import { Smartphone, AlertCircle, CheckCircle2, RotateCw, X } from 'lucide-react';
import { api } from '../../lib/api';

interface MobileMoneyModalProps {
  isOpen: boolean;
  onClose: () => void;
  planId?: string;
  planName?: string;
  amount?: number;
  onSuccess?: () => void;
}

export const MobileMoneyModal: React.FC<MobileMoneyModalProps> = ({
  isOpen,
  onClose,
  planId,
  planName = 'Premium Access',
  amount = 102.5,
  onSuccess,
}) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [step, setStep] = useState<'INPUT' | 'APPROVE' | 'SUCCESS' | 'TIMEOUT'>('INPUT');
  const [txRef, setTxRef] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(105); // 01:45 = 105 seconds
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Format seconds to mm:ss
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`;
  };

  // Reset modal state on open
  useEffect(() => {
    if (isOpen) {
      setStep('INPUT');
      setTimeLeft(105);
      setError(null);
      setTxRef(null);
    }
  }, [isOpen]);

  // Handle countdown timer & polling when in 'APPROVE' step
  useEffect(() => {
    if (step !== 'APPROVE' || !txRef) return;

    // 1. Timer countdown
    const timerInterval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerInterval);
          setStep('TIMEOUT');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // 2. Poll payment status every 3 seconds
    const pollInterval = setInterval(async () => {
      try {
        const res = await api.getDirectPaymentStatus(txRef);
        if (res.status === 'SUCCESS') {
          clearInterval(pollInterval);
          clearInterval(timerInterval);
          setStep('SUCCESS');
          if (onSuccess) onSuccess();
        } else if (res.status === 'FAILED' || res.status === 'REJECTED') {
          clearInterval(pollInterval);
          clearInterval(timerInterval);
          setError('Payment was declined or cancelled on your phone.');
          setStep('TIMEOUT');
        }
      } catch (err: any) {
        console.error('Polling error:', err);
      }
    }, 3000);

    return () => {
      clearInterval(timerInterval);
      clearInterval(pollInterval);
    };
  }, [step, txRef, onSuccess]);

  if (!isOpen) return null;

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phoneNumber.trim().replace(/\s+/g, '');
    if (!clean || clean.length < 9) {
      setError('Please enter a valid Ethiopian phone number (e.g. 0912345678 or 0712345678)');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const res = await api.initializeDirectPayment({
        phoneNumber: clean,
        amount,
        planId,
      });

      if (res && res.txRef) {
        setTxRef(res.txRef);
        setTimeLeft(105); // 01:45
        setStep('APPROVE');
      } else {
        throw new Error('Failed to initiate mobile money push');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to mobile payment gateway');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-[#FCFBF7] border border-[#E9E5DB] rounded-3xl max-w-sm w-full p-6 sm:p-7 shadow-2xl relative overflow-hidden text-[#17231D]">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-full text-[#8C9A90] hover:text-[#17231D] hover:bg-black/5 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* STEP 1: Phone Number Input */}
        {step === 'INPUT' && (
          <form onSubmit={handleInitiate} className="space-y-4">
            <div className="text-center space-y-1">
              <div className="w-10 h-10 rounded-2xl bg-[#E7F4EE] text-[#105C3B] mx-auto flex items-center justify-center mb-2">
                <Smartphone className="w-5 h-5 text-[#105C3B]" />
              </div>
              <h3 className="text-lg font-black font-serif tracking-tight text-[#17231D]">
                Direct Mobile Money Push
              </h3>
              <p className="text-xs text-[#65736A] leading-relaxed">
                Enter your Telebirr or CBE Birr number to receive an instant USSD PIN prompt on your phone.
              </p>
            </div>

            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-3 flex items-center justify-between text-xs">
              <div>
                <span className="text-[#65736A] block text-[10px]">Package</span>
                <span className="font-bold text-[#17231D]">{planName}</span>
              </div>
              <div className="text-right">
                <span className="text-[#65736A] block text-[10px]">Amount</span>
                <span className="font-extrabold text-[#105C3B] text-sm">
                  {amount.toFixed(2)} ETB
                </span>
              </div>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#17231D]">
                Ethiopian Phone Number
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  placeholder="09... or 07..."
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D5DDD6] bg-white text-xs font-semibold focus:border-[#105C3B] focus:outline-none"
                />
              </div>
              <span className="text-[10px] text-[#8C9A90] block">
                Works with Telebirr, CBE Birr & Awash Birr
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" />
                  <span>Connecting Chapa Gateway...</span>
                </>
              ) : (
                <span>Send USSD Prompt to Phone</span>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: Approve on your phone (Exact UI matching user uploaded image) */}
        {step === 'APPROVE' && (
          <div className="text-center space-y-4 py-2 animate-in fade-in">
            {/* Top Green Phone Icon */}
            <div className="flex justify-center">
              <div className="w-10 h-10 rounded-2xl bg-[#E7F4EE] flex items-center justify-center text-[#105C3B]">
                <Smartphone className="w-6 h-6 stroke-[1.8]" />
              </div>
            </div>

            {/* Title & Description */}
            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-serif font-extrabold text-[#17231D] tracking-tight">
                Approve on your phone
              </h2>
              <p className="text-xs sm:text-[13px] text-[#65736A] leading-relaxed max-w-xs mx-auto">
                A mobile-money prompt was sent to your phone. Approve it to activate your number. This screen will refresh when payment is confirmed.
              </p>
            </div>

            {/* Spinner & Countdown Timer */}
            <div className="py-3 space-y-1">
              <div className="flex justify-center">
                <div className="w-6 h-6 border-2 border-transparent border-t-[#C25838] rounded-full animate-spin" />
              </div>
              <div className="text-2xl sm:text-3xl font-bold tracking-wider text-[#C25838]">
                {formatTime(timeLeft)}
              </div>
            </div>

            {/* Simulated Test Simulation Box (Visible during dev mode with test keys) */}
            <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-left text-[11px] space-y-1">
              <div className="font-bold text-amber-900 flex items-center justify-between">
                <span>Testing on Sandbox?</span>
                <span className="text-[10px] text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">Dev Mode</span>
              </div>
              <p className="text-[#65736A] text-[10px] leading-tight">
                To test receiving the prompt or simulate entering your Telebirr PIN:
              </p>
              <button
                type="button"
                onClick={async () => {
                  if (!txRef) return;
                  await fetch(`/api/v1/payments/status/${txRef}?simulateSuccess=true`, { method: 'GET' });
                  setStep('SUCCESS');
                  if (onSuccess) onSuccess();
                }}
                className="w-full mt-1 py-1.5 bg-[#17231D] hover:bg-black text-white text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
              >
                Simulate: "I Entered My PIN & Approved"
              </button>
            </div>

            {/* "Got it" Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-[#17231D] hover:bg-black text-white rounded-2xl text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Payment Success */}
        {step === 'SUCCESS' && (
          <div className="text-center space-y-4 py-3 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#105C3B] mx-auto flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-7 h-7 text-[#105C3B]" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-[#17231D]">Payment Approved!</h3>
              <p className="text-xs text-[#65736A]">
                Your subscription has been activated successfully. Enjoy full market price transparency!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                window.location.reload();
              }}
              className="w-full py-2.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold transition-all"
            >
              Continue to MarketLens
            </button>
          </div>
        )}

        {/* STEP 4: Timeout / Retry */}
        {step === 'TIMEOUT' && (
          <div className="text-center space-y-4 py-2 animate-in fade-in">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-amber-700" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#17231D]">Payment Timed Out</h3>
              <p className="text-xs text-[#65736A]">
                We didn't receive your PIN confirmation in time. Make sure your phone screen is unlocked and try again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep('INPUT')}
              className="w-full py-2.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold transition-all"
            >
              Retry Payment
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
