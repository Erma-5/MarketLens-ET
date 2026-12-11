import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Store,
  TrendingDown,
  SlidersHorizontal,
  RotateCcw,
  ShieldCheck,
  MapPin,
  MessageCircle,
  X,
  CheckCircle2,
  EyeOff,
  Eye,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export const RecommendedForYouSection: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState<string | null>(null);

  const { data: forYou, isLoading, refetch } = useQuery({
    queryKey: ['forYouRecommendations', user?.id],
    queryFn: () => api.getForYouRecommendations(6),
  });

  const { data: profile, refetch: refetchProfile } = useQuery({
    queryKey: ['personalizationProfile', user?.id],
    queryFn: () => api.getPersonalizationProfile(),
    enabled: isAuthenticated && showPrivacyModal,
  });

  const handleProductClick = (item: any) => {
    if (isAuthenticated) {
      api
        .trackBehavior({
          eventType: 'CLICK',
          advertisementId: item.id,
          productId: item.productId,
          categoryId: item.categoryId,
          marketId: item.marketId,
        })
        .catch(() => {});
    }
    navigate(`/compare?productId=${item.productId}`);
  };

  const handleContactSupplier = async (item: any) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    api
      .trackBehavior({
        eventType: 'MESSAGE_SENT',
        advertisementId: item.id,
        productId: item.productId,
        categoryId: item.categoryId,
        marketId: item.marketId,
      })
      .catch(() => {});

    try {
      const conv = await api.createConversation({
        advertisementId: item.id,
        productId: item.productId,
        conversationType: 'PRODUCT_INQUIRY',
        subject: `Inquiry: ${item.title}`,
      });
      navigate(`/messages/${conv.id}`);
    } catch {
      navigate('/marketplace');
    }
  };

  const handleTogglePersonalization = async (enabled: boolean) => {
    await api.setPersonalizationPrivacy(enabled);
    setPrivacyFeedback(
      enabled
        ? 'Personalized recommendations enabled.'
        : 'Personalization paused. Showing popular verified listings.',
    );
    refetchProfile();
    refetch();
  };

  const handleResetHistory = async () => {
    await api.resetRecommendationHistory();
    setPrivacyFeedback('Recommendation history and learned interests have been reset.');
    refetchProfile();
    refetch();
    queryClient.invalidateQueries({ queryKey: ['personalizedRecommendations'] });
  };

  if (isLoading) {
    return (
      <div className="bg-white border border-[#E1E8E2] rounded-3xl p-6 animate-pulse space-y-4">
        <div className="h-5 w-56 bg-gray-200 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-gray-100 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!forYou || (forYou.recommendedProducts.length === 0 && forYou.recommendedSuppliers.length === 0)) {
    return null;
  }

  return (
    <section className="bg-white border border-[#E1E8E2] rounded-3xl p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F0F4F1] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="text-base sm:text-lg font-black text-[#17231D]">
              Recommended for You
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B]">
              {forYou.isColdStart ? 'Trending' : 'AI Personalized'}
            </span>
          </div>
          <p className="text-xs text-[#65736A]">{forYou.strategyLabel}</p>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                setPrivacyFeedback(null);
                setShowPrivacyModal(true);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#E1E8E2] hover:bg-[#FAFBF9] text-xs font-semibold text-[#17231D] flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#105C3B]" />
              <span>Personalization & Privacy</span>
            </button>
          )}
          <Link
            to="/marketplace"
            className="px-3 py-1.5 rounded-xl bg-[#EBF7F0] hover:bg-[#D5EFE0] text-[#105C3B] text-xs font-bold"
          >
            Explore All →
          </Link>
        </div>
      </div>

      {/* Recommended Products Grid */}
      {forYou.recommendedProducts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {forYou.recommendedProducts.map((item: any) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl border border-[#E1E8E2] hover:border-[#105C3B]/60 bg-[#FAFBF9] hover:bg-white transition-all flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                    {item.categoryName}
                  </span>
                  {item.isGoldVerified && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      🏆 Gold Verified
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleProductClick(item)}
                  className="text-left w-full group cursor-pointer"
                >
                  <h3 className="text-sm font-bold text-[#17231D] group-hover:text-[#105C3B] line-clamp-1">
                    {item.title}
                  </h3>
                  <div className="text-[11px] text-[#65736A] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-[#105C3B]" />
                    <span>
                      {item.marketName} • {item.vendorName}
                    </span>
                  </div>
                </button>

                <div className="flex items-baseline gap-2">
                  <span className="text-base font-black text-[#105C3B]">
                    {Number(item.price).toFixed(2)} ETB
                  </span>
                  <span className="text-[11px] text-[#65736A]">/ {item.unit}</span>
                  {item.previousPrice && Number(item.previousPrice) > Number(item.price) && (
                    <span className="text-[10px] text-[#8C9A90] line-through">
                      {Number(item.previousPrice).toFixed(2)}
                    </span>
                  )}
                </div>

                {/* Transparent Reason Tag */}
                {item.reasons && item.reasons.length > 0 && (
                  <div className="text-[10px] text-[#2B4B38] bg-[#EBF7F0] px-2.5 py-1 rounded-lg font-medium truncate">
                    ✨ {item.reasons[0]}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleProductClick(item)}
                  className="flex-1 py-1.5 px-2.5 rounded-xl border border-[#E1E8E2] bg-white hover:border-[#105C3B] text-[11px] font-bold text-[#17231D] cursor-pointer"
                >
                  Compare Prices
                </button>
                <button
                  type="button"
                  onClick={() => handleContactSupplier(item)}
                  className="flex-1 py-1.5 px-2.5 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>Contact</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Row: Recommended Suppliers & Market Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#F0F4F1]">
        {/* Recommended Suppliers */}
        {forYou.recommendedSuppliers.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-[#17231D] uppercase tracking-wide flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#105C3B]" />
              <span>Recommended Verified Suppliers</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {forYou.recommendedSuppliers.map((sup: any) => (
                <Link
                  key={sup.id}
                  to="/marketplace"
                  className="p-3 rounded-2xl border border-[#E1E8E2] hover:border-[#105C3B] bg-[#FAFBF9] transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#17231D] truncate">
                      {sup.businessName}
                    </span>
                    <span className="text-[10px] font-bold text-[#105C3B] shrink-0">
                      ★ {sup.ratingAverage.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#65736A] truncate">
                    {sup.marketName} ({sup.city}) • {sup.activeAdsCount} listings
                  </div>
                  <div className="text-[10px] text-[#105C3B] font-semibold truncate">
                    {sup.reason}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Market Opportunities */}
        {forYou.marketOpportunities.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-[#17231D] uppercase tracking-wide flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-[#105C3B]" />
              <span>Market Opportunities & Deals</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {forYou.marketOpportunities.map((opp: any) => (
                <Link
                  key={opp.id}
                  to={`/markets/${opp.marketSlug}`}
                  className="p-3 rounded-2xl border border-[#E1E8E2] hover:border-[#105C3B] bg-[#FAFBF9] transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#17231D] truncate">
                      {opp.productName}
                    </div>
                    <div className="text-[10px] text-[#65736A] truncate">
                      {opp.marketName} • {opp.price.toFixed(2)} ETB
                    </div>
                  </div>
                  {opp.discountPercent > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-black shrink-0">
                      -{opp.discountPercent}%
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Personalization & Privacy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E1E8E2] pb-3">
              <h3 className="text-base font-bold text-[#17231D] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#105C3B]" />
                <span>Personalization & Privacy Controls</span>
              </h3>
              <button type="button" onClick={() => setShowPrivacyModal(false)}>
                <X className="w-4 h-4 text-[#65736A]" />
              </button>
            </div>

            {privacyFeedback && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#105C3B] text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{privacyFeedback}</span>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-[#FAFBF9] border border-[#E1E8E2] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#17231D]">
                  Behavior-Based Personalization
                </div>
                <p className="text-[11px] text-[#65736A]">
                  Learn from your searches, views, favorites, and inquiries to tailor recommendations.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleTogglePersonalization(!(profile?.personalizationEnabled ?? true))
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                  profile?.personalizationEnabled ?? true
                    ? 'bg-[#105C3B] text-white'
                    : 'bg-gray-200 text-[#17231D]'
                }`}
              >
                {profile?.personalizationEnabled ?? true ? (
                  <>
                    <Eye className="w-3.5 h-3.5" /> Enabled
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" /> Paused
                  </>
                )}
              </button>
            </div>

            {profile && (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between text-[#65736A]">
                  <span>Learned Signals Recorded:</span>
                  <strong className="text-[#17231D]">{profile.totalInteractions}</strong>
                </div>

                {profile.topCategories?.length > 0 && (
                  <div>
                    <div className="font-bold text-[#17231D] mb-1">Top Learned Categories</div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.topCategories.map((c) => (
                        <span
                          key={c.id}
                          className="px-2 py-0.5 rounded-full bg-[#E7F4EE] text-[#105C3B] text-[10px] font-bold"
                        >
                          {c.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {profile.topKeywords?.length > 0 && (
                  <div>
                    <div className="font-bold text-[#17231D] mb-1">Recent Interest Keywords</div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.topKeywords.map((k) => (
                        <span
                          key={k.keyword}
                          className="px-2 py-0.5 rounded-full bg-[#FAFBF9] border border-[#E1E8E2] text-[10px]"
                        >
                          {k.keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-[#E1E8E2] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleResetHistory}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Recommendation History</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="px-4 py-2 rounded-xl bg-[#17231D] text-white text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
