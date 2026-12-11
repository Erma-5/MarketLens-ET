import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ShieldCheck, Check, ArrowRight, X } from 'lucide-react';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  destinationUrl?: string;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  title = 'Unlock All Market Data',
  destinationUrl,
}) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleSubscribeNow = () => {
    onClose();
    if (destinationUrl) {
      navigate(`/subscribe?redirect=${encodeURIComponent(destinationUrl)}`);
    } else {
      navigate('/subscribe');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-[#E1E8E2] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Badge */}
        <div className="bg-gradient-to-r from-[#178354] to-[#105C3B] p-6 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>MarketLens ET Premium</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">{title}</h2>
          <p className="mt-1 text-xs sm:text-sm text-emerald-100 max-w-sm mx-auto">
            Get complete access to Ethiopian market prices, product listings, historical trends, and market comparisons.
          </p>
        </div>

        {/* Feature List */}
        <div className="p-6 sm:p-7 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#17231D] font-medium">
              <div className="w-6 h-6 rounded-full bg-emerald-50 text-[#178354] flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <span>Unlimited product browsing & catalog details</span>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#17231D] font-medium">
              <div className="w-6 h-6 rounded-full bg-emerald-50 text-[#178354] flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <span>All regional market listings across Ethiopia</span>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#17231D] font-medium">
              <div className="w-6 h-6 rounded-full bg-emerald-50 text-[#178354] flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <span>Complete market price comparisons & arbitrage calculations</span>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#17231D] font-medium">
              <div className="w-6 h-6 rounded-full bg-emerald-50 text-[#178354] flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <span>Historical price analytics & rolling 90-day trends</span>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#17231D] font-medium">
              <div className="w-6 h-6 rounded-full bg-emerald-50 text-[#178354] flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <span>Advanced market filters, insights & priority updates</span>
            </div>
          </div>

          <div className="pt-2 text-center text-xs text-[#65736A]">
            Support available via <strong>Telebirr, CBE, Bank of Abyssinia, Awash & Dashen</strong>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 space-y-2.5">
            <button
              onClick={handleSubscribeNow}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
            >
              <span>Subscribe Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[#65736A] hover:text-[#17231D] transition-colors cursor-pointer"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

