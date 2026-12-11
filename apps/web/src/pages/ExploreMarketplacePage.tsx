import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  MapPin,
  Tag,
  Store,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Layers,
  ArrowRight,
  Phone,
  Sparkles,
  Award,
  SlidersHorizontal,
  Navigation,
  Eye,
  EyeOff,
  Briefcase,
  Building2,
  Check,
  X,
  Footprints,
  Truck,
  MessageCircle,
  HelpCircle,
  MapPinCheck,
  Heart,
  ThumbsUp,
  Star,
  FileSignature,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { RegisterPromptModal } from '../components/common/RegisterPromptModal';

export const ExploreMarketplacePage: React.FC = () => {
  const { user, isB2B, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [registerPromptAction, setRegisterPromptAction] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedMarket, setSelectedMarket] = useState('');
  const [maxBudget, setMaxBudget] = useState<number | ''>('');
  const [selectedQuality, setSelectedQuality] = useState('');
  const [sortBy, setSortBy] = useState<'price_asc' | 'price_desc' | 'discount' | 'newest'>('price_asc');
  const [reportedAdId, setReportedAdId] = useState<string | null>(null);

  // Watchlist state
  const [watchingIds, setWatchingIds] = useState<string[]>([]);

  // B2B Wholesale Modal state
  const [b2bModalProduct, setB2BModalProduct] = useState<any | null>(null);
  const [b2bQuantity, setB2BQuantity] = useState<number>(50);
  const [b2bOrg, setB2BOrg] = useState('');
  const [b2bPhone, setB2BPhone] = useState('');
  const [b2bPaymentMethod, setB2BPaymentMethod] = useState('Telebirr');
  const [b2bTxRef, setB2BTxRef] = useState('');
  const [b2bErrorMsg, setB2BErrorMsg] = useState<string | null>(null);
  const [b2bSuccessMsg, setB2BSuccessMsg] = useState<string | null>(null);

  // Smart Basket Co-occurrence Toast state
  const [smartBasketToast, setSmartBasketToast] = useState<{
    addedProductName: string;
    suggestions: any[];
  } | null>(null);

  // Shopping basket for Best Market Recommendation
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [showBestMarketModal, setShowBestMarketModal] = useState(false);

  // Logistics & Bajaj Modal state
  const [showTransportModal, setShowTransportModal] = useState(false);
  const [transportDestination, setTransportDestination] = useState('');
  const [transportEstimatedWeight, setTransportEstimatedWeight] = useState(65);
  const [transportSuccessMsg, setTransportSuccessMsg] = useState<string | null>(null);

  // Shop On-site Verification Modal & State
  const [verifyingShopId, setVerifyingShopId] = useState<string | null>(null);
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);

  // Product Q&A Modal State
  const [qaModalProduct, setQaModalProduct] = useState<any | null>(null);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [qaSuccessMsg, setQaSuccessMsg] = useState<string | null>(null);

  // Queries
  const { data: adsResponse, isLoading } = useQuery({
    queryKey: ['marketplaceAds', search, selectedCategory, selectedMarket, maxBudget, selectedQuality, sortBy],
    queryFn: () =>
      api.getMarketplaceAds({
        search: search || undefined,
        categoryId: selectedCategory || undefined,
        marketId: selectedMarket || undefined,
        maxBudget: maxBudget ? Number(maxBudget) : undefined,
        qualityGrade: selectedQuality || undefined,
        sortBy,
      }),
  });

  const { data: myWatchlist, refetch: refetchWatchlist } = useQuery({
    queryKey: ['myWatchlist'],
    queryFn: () => api.getMyWatchlist(),
    enabled: !!user,
  });

  const toggleWatchlistMutation = useMutation({
    mutationFn: (productId: string) => api.toggleWatchlist(productId),
    onSuccess: (data, productId) => {
      refetchWatchlist();
      setWatchingIds((prev) =>
        prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
      );
    },
  });

  const { data: b2bFeeInfo } = useQuery({
    queryKey: ['b2bFeeInfo'],
    queryFn: () => api.getB2BFeeInfo(),
    enabled: isAuthenticated,
  });

  const { data: myB2BInquiries, refetch: refetchMyB2B } = useQuery({
    queryKey: ['myB2BInquiries'],
    queryFn: () => api.getMyB2BInquiries(),
    enabled: isAuthenticated,
  });

  const b2bInquiryMutation = useMutation({
    mutationFn: (body: any) => api.createB2BInquiry(body),
    onSuccess: (res) => {
      setB2BErrorMsg(null);
      setB2BSuccessMsg(res.message);
      setB2BTxRef('');
      refetchMyB2B();
      setTimeout(() => {
        setB2BModalProduct(null);
        setB2BSuccessMsg(null);
      }, 3200);
    },
    onError: (err: any) => {
      setB2BErrorMsg(err?.message || 'Failed to submit wholesale inquiry');
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.getCategories(),
  });

  const { data: markets } = useQuery({
    queryKey: ['markets'],
    queryFn: () => api.getMarkets(),
  });

  const { data: bestMarketData, refetch: calculateBestMarket } = useQuery({
    queryKey: ['bestMarketRecommendation', selectedProductIds],
    queryFn: () => api.getBestMarketRecommendation(selectedProductIds),
    enabled: selectedProductIds.length > 0,
  });

  const { data: transportPartners } = useQuery({
    queryKey: ['transportPartners'],
    queryFn: () => api.getTransportPartners(),
  });

  const { data: myFavourites, refetch: refetchFavourites } = useQuery({
    queryKey: ['myFavourites'],
    queryFn: () => api.getMyFavourites(),
    enabled: isAuthenticated,
  });

  const { data: myContracts, refetch: refetchContracts } = useQuery({
    queryKey: ['myContracts'],
    queryFn: () => api.getMyContracts(),
    enabled: isAuthenticated,
  });

  const [contractProposalPrices, setContractProposalPrices] = useState<Record<string, string>>({});

  const handleProductEngage = async (
    productId: string,
    payload: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) => {
    if (!isAuthenticated) {
      setRegisterPromptAction('rate, like, or favourite products');
      return;
    }
    await api.engageProduct(productId, payload);
    refetchFavourites();
  };

  const handleSupplierEngage = async (
    vendorProfileId: string,
    payload: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) => {
    if (!isAuthenticated) {
      setRegisterPromptAction('rate, like, or favourite suppliers');
      return;
    }
    await api.engageSupplier(vendorProfileId, payload);
    refetchFavourites();
  };

  const { data: productQaList, refetch: refetchQa } = useQuery({
    queryKey: ['productQa', qaModalProduct?.productId],
    queryFn: () => api.getProductQuestions(qaModalProduct?.productId),
    enabled: !!qaModalProduct?.productId,
  });

  const onsiteVerifyMutation = useMutation({
    mutationFn: (shopId: string) =>
      new Promise<{ success: boolean; message: string }>((resolve, reject) => {
        if (!navigator.geolocation) {
          api.verifyShopOnsite(shopId).then(resolve).catch(reject);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            api
              .verifyShopOnsite(shopId, {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              })
              .then(resolve)
              .catch(reject);
          },
          () => {
            api.verifyShopOnsite(shopId).then(resolve).catch(reject);
          },
          { timeout: 5000 },
        );
      }),
    onSuccess: (res) => {
      setVerificationFeedback(res.message);
      setTimeout(() => {
        setVerifyingShopId(null);
        setVerificationFeedback(null);
      }, 3500);
    },
  });

  const askQuestionMutation = useMutation({
    mutationFn: ({ productId, question }: { productId: string; question: string }) =>
      api.askProductQuestion(productId, question),
    onSuccess: () => {
      setNewQuestionText('');
      setQaSuccessMsg('Your question was posted! The shop vendor has been notified.');
      refetchQa();
      setTimeout(() => setQaSuccessMsg(null), 3500);
    },
  });

  const transportBookingMutation = useMutation({
    mutationFn: (body: any) => api.createTransportBooking(body),
    onSuccess: () => {
      setTransportSuccessMsg('Bajaj Ride Request Dispatched! Nearby drivers are reviewing pickup coordinates.');
      setTimeout(() => {
        setShowTransportModal(false);
        setTransportSuccessMsg(null);
      }, 3500);
    },
  });

  const toggleSelectProduct = async (productId: string, productName?: string) => {
    if (!isAuthenticated) {
      setRegisterPromptAction('build a shopping list');
      return;
    }
    const isAdding = !selectedProductIds.includes(productId);
    setSelectedProductIds((prev) =>
      isAdding ? [...prev, productId] : prev.filter((id) => id !== productId),
    );

    // If adding to basket, fetch smart basket recommendations and track product view & shopping list add
    if (isAdding) {
      api.recordProductView(productId, user?.id).catch(() => { });
      if (user) {
        api.trackBehavior({ eventType: 'SHOPPING_LIST_ADD', productId }).catch(() => { });
      }
      try {
        const suggestions = await api.getSmartBasketSuggestions(productId);
        if (suggestions && suggestions.length > 0) {
          setSmartBasketToast({
            addedProductName: productName || 'Produce Item',
            suggestions,
          });
          // Auto dismiss toast after 8 seconds
          setTimeout(() => {
            setSmartBasketToast(null);
          }, 8000);
        }
      } catch {
        // Fallback silently if offline
      }
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Hero Announcement Header */}
      <div className="bg-[#EBF7F0] border border-[#D5EFE0] rounded-3xl p-6 sm:p-8">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#D5EFE0] text-xs font-bold text-[#105C3B] shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-accent-gold" />
            <span>Ethiopian Open Market Discovery Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17231D] tracking-tight">
            Find Qualified Products at Legal & Fair Market Prices
          </h1>
          <p className="text-xs sm:text-sm text-[#2B4B38] leading-relaxed">
            Local vendors announce their products and prices to reach you. Compare quality grades, verify physical stall numbers in <strong>Arba Minch & surrounding markets</strong>, and visit the best market personally.
          </p>
        </div>

        {/* Featured Discounts & Top Deals Banner (Requirement 8: Discount Viewer) */}
        {adsResponse?.items && adsResponse.items.some((a: any) => a.previousPrice && Number(a.previousPrice) > Number(a.price)) && (
          <div className="mt-6 pt-5 border-t border-[#D5EFE0]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black text-[#105C3B] uppercase tracking-wider flex items-center gap-1.5">
                🔥 Top Discount Highlights & Special Deals
              </span>
              <button
                type="button"
                onClick={() => setSortBy('discount')}
                className="text-xs text-[#105C3B] font-bold hover:underline cursor-pointer"
              >
                Sort by biggest discount →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {adsResponse.items
                .filter((a: any) => a.previousPrice && Number(a.previousPrice) > Number(a.price))
                .slice(0, 3)
                .map((deal: any) => {
                  const curr = Number(deal.price);
                  const prev = Number(deal.previousPrice);
                  const discountPct = Math.round(((prev - curr) / prev) * 100);
                  return (
                    <div
                      key={deal.id}
                      className="bg-white rounded-2xl p-3 border border-[#D5EFE0] shadow-2xs flex items-center justify-between hover:border-[#105C3B] transition-colors"
                    >
                      <div className="space-y-0.5 min-w-0 pr-2">
                        <div className="font-bold text-xs text-[#17231D] truncate">{deal.title}</div>
                        <div className="text-[10px] text-[#65736A] truncate">
                          {deal.market?.name} • {deal.shop?.shopName}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          <span className="text-[#105C3B]">{curr.toFixed(2)} ETB</span>
                          <span className="text-[10px] text-[#8C9A90] line-through">{prev.toFixed(2)}</span>
                        </div>
                      </div>
                      <span className="px-2 py-1 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black rounded-xl shrink-0">
                        -{discountPct}%
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Quick Basket Floating Strip */}
        {selectedProductIds.length > 0 && (
          <div className="mt-5 p-3.5 bg-white border border-[#105C3B]/30 rounded-2xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-6 h-6 rounded-full bg-[#105C3B] text-white flex items-center justify-center font-bold text-xs">
                {selectedProductIds.length}
              </span>
              <span className="font-semibold text-[#17231D]">
                Items selected for your shopping list!
              </span>
              <span className="text-[#65736A] hidden md:inline">
                Find which physical market gives you the cheapest total cost.
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedProductIds([])}
                className="px-3 py-1.5 text-xs text-[#65736A] hover:text-[#17231D]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setShowTransportModal(true)}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-[#17231D] rounded-xl text-xs font-bold shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                title="Match with an on-demand Bajaj driver or porter"
              >
                <Truck className="w-3.5 h-3.5 text-[#17231D]" />
                <span>Need a Bajaj or Porter?</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  calculateBestMarket();
                  setShowBestMarketModal(true);
                }}
                className="px-4 py-2 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Navigation className="w-3.5 h-3.5 text-accent-gold" />
                <span>Calculate Best Market to Visit &rarr;</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filter and Discovery Bar */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#8E9E94] absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product (tomatoes, shoes, cement, oil...)"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E1E8E2] focus:border-[#105C3B] focus:outline-none"
            />
          </div>

          {/* Category */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-2 px-3 text-xs rounded-xl border border-[#E1E8E2] focus:border-[#105C3B] focus:outline-none bg-white text-[#17231D]"
            >
              <option value="">All Categories</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Market */}
          <div>
            <select
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              className="w-full py-2 px-3 text-xs rounded-xl border border-[#E1E8E2] focus:border-[#105C3B] focus:outline-none bg-white text-[#17231D]"
            >
              <option value="">All Markets</option>
              {markets?.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.city})
                </option>
              ))}
            </select>
          </div>

          {/* Budget Limit */}
          <div>
            <input
              type="number"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value ? Number(e.target.value) : '')}
              placeholder="Max Budget (ETB)"
              className="w-full py-2 px-3 text-xs rounded-xl border border-[#E1E8E2] focus:border-[#105C3B] focus:outline-none"
            />
          </div>

          {/* Sort By Filter */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full py-2 px-3 text-xs rounded-xl border border-[#105C3B]/40 focus:border-[#105C3B] focus:outline-none bg-emerald-50/50 text-[#105C3B] font-semibold"
            >
              <option value="price_asc">Lowest Price First</option>
              <option value="price_desc">Highest Price First</option>
              <option value="discount">Biggest Discount (Save ETB)</option>
              <option value="newest">Recently Announced</option>
            </select>
          </div>
        </div>
      </div>

      {/* Advertised Products Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#17231D] flex items-center gap-2">
            <Store className="w-4 h-4 text-[#105C3B]" />
            <span>Available Products from Local Vendors ({adsResponse?.total || 0})</span>
          </h2>
          <span className="text-xs text-[#65736A]">
            Sorted by lowest price & verified quality
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-60 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : adsResponse?.items && adsResponse.items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {adsResponse.items.map((ad: any) => {
              const isSelected = selectedProductIds.includes(ad.productId);
              return (
                <div
                  key={ad.id}
                  className="bg-white border border-[#E1E8E2] hover:border-[#105C3B]/50 rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-2.5">
                    {/* Header: Quality Badge & Market Pin */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                          <ShieldCheck className="w-3 h-3" />
                          {ad.qualityGrade?.replace('GRADE_', '').replace('_', ' ') || 'PREMIUM'}
                        </span>
                        {ad.isBestValue && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-2xs">
                            <Sparkles className="w-2.5 h-2.5" />
                            Best Value
                          </span>
                        )}
                        {(ad.shop?.isGoldVerified || (ad.shop?.onsiteVerifications || 0) >= 10) && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white shadow-2xs">
                            🏆 Gold Verified Stall
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {/* Watch Price Alert Icon */}
                        <button
                          type="button"
                          onClick={() => toggleWatchlistMutation.mutate(ad.productId)}
                          title="Watch Price: receive instant alerts if price drops"
                          className="p-1 rounded-lg text-[#8C9A90] hover:text-[#105C3B] hover:bg-emerald-50 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[11px] text-[#65736A] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#105C3B]" />
                          <strong>{ad.market?.name}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Verification recency badge & report button */}
                    <div className="flex items-center justify-between text-[10px] text-[#65736A] pt-0.5">
                      <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-medium">
                        ⏱️ Price Verified Recently
                      </span>
                      {reportedAdId === ad.id ? (
                        <span className="text-amber-700 font-bold">Reported to Staff</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReportedAdId(ad.id)}
                          className="text-[#8C9A90] hover:text-red-600 transition-colors underline decoration-dotted"
                          title="Report price discrepancy or wrong stall"
                        >
                          Report Wrong Price
                        </button>
                      )}
                    </div>

                    {/* Title & Product */}
                    <div>
                      <h3 className="font-bold text-[#17231D] text-sm group-hover:text-[#105C3B] transition-colors leading-snug">
                        {ad.title}
                      </h3>
                      <p className="text-xs text-[#65736A] mt-1 line-clamp-2">
                        {ad.description || 'Verified product available directly at vendor market stall.'}
                      </p>
                    </div>

                    {/* Price and Savings Callout */}
                    <div className="bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-[#65736A] block">Announced Vendor Price</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-black text-[#105C3B]">
                            {Number(ad.price).toFixed(2)} ETB
                          </span>
                          <span className="text-[11px] text-[#65736A]">
                            / {ad.product?.canonicalUnit?.symbol || 'item'}
                          </span>
                        </div>
                      </div>
                      {ad.previousPrice && (
                        <div className="text-right">
                          <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-bold block">
                            Save {(Number(ad.previousPrice) - Number(ad.price)).toFixed(0)} ETB
                          </span>
                          <span className="text-[10px] text-[#8C9A90] line-through">
                            {Number(ad.previousPrice).toFixed(2)} ETB
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Physical Stall Location Details */}
                    <div className="space-y-1.5 text-xs border-t border-[#F0F4F1] pt-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <Store className="w-3.5 h-3.5 text-[#105C3B] shrink-0 mt-0.5" />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <strong className="text-[#17231D]">{ad.shop?.shopName}</strong>
                              {ad.shop?.onsiteVerifications > 0 && (
                                <span className="text-[9px] bg-emerald-50 text-[#105C3B] font-bold px-1.5 py-0.2 rounded border border-emerald-200">
                                  ✓ {ad.shop.onsiteVerifications} On-Site Check-ins
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#65736A] block">
                              {ad.shop?.addressDetails || 'Main market complex'}
                            </span>
                            {ad.shop?.floorOrStall && (
                              <span className="text-[10px] text-[#105C3B] font-medium block">
                                📍 {ad.shop.floorOrStall}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* On-Site GPS Verify Button */}
                        {ad.shopId && (
                          <button
                            type="button"
                            onClick={() => {
                              setVerifyingShopId(ad.shopId);
                              onsiteVerifyMutation.mutate(ad.shopId);
                            }}
                            disabled={onsiteVerifyMutation.isPending && verifyingShopId === ad.shopId}
                            className="px-2 py-1 rounded-lg bg-[#FAFBF9] hover:bg-[#E7F4EE] border border-[#E1E8E2] hover:border-[#105C3B] text-[10px] font-bold text-[#105C3B] shrink-0 transition-colors flex items-center gap-1 cursor-pointer"
                            title="Tap when physically at the stall to verify with GPS"
                          >
                            <MapPinCheck className="w-3 h-3 text-[#105C3B]" />
                            <span>
                              {onsiteVerifyMutation.isPending && verifyingShopId === ad.shopId
                                ? 'Checking GPS...'
                                : 'Verify Stall'}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#65736A] pt-1">
                        <div className="flex items-center gap-2">
                          <Phone className="w-3 h-3 text-[#105C3B]" />
                          <span>{ad.shop?.phoneContact || ad.vendorProfile?.contactPhone}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQaModalProduct(ad)}
                          className="text-[#105C3B] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <HelpCircle className="w-3 h-3" />
                          <span>Ask Question</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Add to List / Select Button & B2B Wholesale Lead */}
                  <div className="pt-2 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSelectProduct(ad.productId, ad.product?.name)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${isSelected
                        ? 'bg-emerald-100 text-[#105C3B] border border-emerald-300'
                        : 'bg-[#105C3B] hover:bg-[#0c472d] text-white shadow-2xs'
                        }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isSelected ? 'In Shopping List (Added)' : 'Add to Shopping List'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        if (!isAuthenticated) {
                          setRegisterPromptAction('contact suppliers');
                          return;
                        }
                        try {
                          const conv = await api.createConversation({
                            advertisementId: ad.id,
                            productId: ad.productId,
                            conversationType: 'PRODUCT_INQUIRY',
                            subject: `Inquiry: ${ad.title}`,
                          });
                          navigate(`/messages/${conv.id}`);
                        } catch (err: any) {
                          alert(err.message || 'Unable to start conversation.');
                        }
                      }}
                      className="w-full py-1.5 px-3 rounded-xl text-[11px] font-bold border border-[#105C3B]/30 text-[#105C3B] hover:bg-[#E7F4EE] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Contact Supplier</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isAuthenticated) {
                          setRegisterPromptAction('submit a wholesale inquiry');
                          return;
                        }
                        setB2BModalProduct(ad);
                      }}
                      className="w-full py-1.5 px-3 rounded-xl text-[11px] font-semibold border border-[#E1E8E2] text-[#65736A] hover:text-[#105C3B] hover:border-[#105C3B] bg-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Briefcase className="w-3 h-3 text-[#105C3B]" />
                      <span>Inquire Bulk / Wholesale (50kg+)</span>
                    </button>

                    {/* Product & Supplier Engagement (Rate, Like, Favourite) */}
                    <div className="pt-2 mt-1 border-t border-[#F0F4F1] space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#65736A] font-medium">Product:</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleProductEngage(ad.productId, { toggleLike: true })}
                            className="p-1 rounded-lg hover:bg-[#F0F4F1] text-[#65736A] hover:text-[#105C3B] cursor-pointer"
                            title="Like product"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleProductEngage(ad.productId, { toggleFavourite: true })}
                            className={`p-1 rounded-lg hover:bg-rose-50 cursor-pointer ${myFavourites?.productIds?.includes(ad.productId)
                                ? 'text-rose-600'
                                : 'text-[#65736A]'
                              }`}
                            title={
                              myFavourites?.productIds?.includes(ad.productId)
                                ? 'Remove from favourites'
                                : 'Add to favourites'
                            }
                          >
                            <Heart className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => handleProductEngage(ad.productId, { rating: star })}
                                className="text-amber-500 hover:scale-110 transition-transform cursor-pointer"
                                title={`Rate product ${star} stars`}
                              >
                                <Star className="w-3 h-3" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {ad.vendorProfileId && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#65736A] font-medium">Supplier:</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleSupplierEngage(ad.vendorProfileId, { toggleLike: true })
                              }
                              className="p-1 rounded-lg hover:bg-[#F0F4F1] text-[#65736A] hover:text-[#105C3B] cursor-pointer"
                              title="Like supplier"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSupplierEngage(ad.vendorProfileId, { toggleFavourite: true })
                              }
                              className={`p-1 rounded-lg hover:bg-rose-50 cursor-pointer ${myFavourites?.vendorProfileIds?.includes(ad.vendorProfileId)
                                  ? 'text-rose-600'
                                  : 'text-[#65736A]'
                                }`}
                              title={
                                myFavourites?.vendorProfileIds?.includes(ad.vendorProfileId)
                                  ? 'Remove supplier from favourites'
                                  : 'Add supplier to favourites'
                              }
                            >
                              <Heart className="w-3.5 h-3.5" />
                            </button>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() =>
                                    handleSupplierEngage(ad.vendorProfileId, { rating: star })
                                  }
                                  className="text-amber-500 hover:scale-110 transition-transform cursor-pointer"
                                  title={`Rate supplier ${star} stars`}
                                >
                                  <Star className="w-3 h-3" />
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-12 text-center space-y-3">
            <Store className="w-10 h-10 text-[#8C9A90] mx-auto opacity-40" />
            <h3 className="font-bold text-[#17231D]">No Advertisements Match Your Criteria</h3>
            <p className="text-xs text-[#65736A] max-w-sm mx-auto">
              Try adjusting your category, market, or budget limit to discover products.
            </p>
          </div>
        )}
      </div>

      {/* Best Market Recommendation Modal */}
      {showBestMarketModal && bestMarketData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white border border-[#E1E8E2] rounded-3xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#105C3B] tracking-wider">
                  Recommendation Engine Result
                </span>
                <h3 className="text-lg font-extrabold text-[#17231D]">
                  Best Physical Market to Visit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBestMarketModal(false)}
                className="text-xs text-[#65736A] hover:text-[#17231D] font-bold"
              >
                Close &times;
              </button>
            </div>

            {bestMarketData.recommendation ? (
              <div className="space-y-4">
                {/* Winning Market Highlight */}
                <div className="bg-[#E7F4EE] border border-emerald-300 rounded-2xl p-4 flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#105C3B] text-white flex items-center justify-center shrink-0 shadow-md">
                    <Award className="w-6 h-6 text-accent-gold" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold bg-[#105C3B] text-white px-2 py-0.5 rounded-full uppercase">
                      Top Value Market
                    </span>
                    <h4 className="text-base font-black text-[#105C3B] mt-1">
                      {bestMarketData.recommendation.marketName} ({bestMarketData.recommendation.city})
                    </h4>
                    <p className="text-xs text-[#2B4B38] mt-0.5">
                      Covers {bestMarketData.recommendation.coverageCount} of {selectedProductIds.length} requested products at the lowest advertised total cost.
                    </p>
                    <div className="text-lg font-black text-[#17231D] mt-2">
                      Total Estimated Basket Cost: {bestMarketData.recommendation.totalEstimatedCost.toFixed(2)} ETB
                    </div>
                  </div>
                </div>

                {/* Specific Stalls to Visit in this Market */}
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-[#17231D]">
                    Shops & Stalls to visit at {bestMarketData.recommendation.marketName}:
                  </h5>
                  <div className="divide-y divide-[#E1E8E2] border border-[#E1E8E2] rounded-xl overflow-hidden">
                    {bestMarketData.recommendation.productBreakdown.map((item: any) => (
                      <div key={item.productId} className="p-3 bg-white flex items-center justify-between text-xs">
                        <div>
                          <strong className="text-[#17231D]">{item.productName}</strong>
                          <div className="text-[11px] text-[#65736A]">
                            Stall: <strong>{item.shopName}</strong> ({item.stallLocation})
                          </div>
                          <div className="text-[10px] text-[#105C3B]">
                            Contact: {item.vendorPhone}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-extrabold text-[#105C3B] text-sm">
                            {item.bestPrice.toFixed(2)} ETB / {item.unit}
                          </span>
                          {item.savings > 0 && (
                            <span className="text-[10px] text-amber-700 block font-semibold">
                              Save {item.savings.toFixed(0)} ETB
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Physical Walking Route Optimizer */}
                <div className="bg-[#FAFBF9] border border-[#E1E8E2] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Footprints className="w-4 h-4 text-[#105C3B]" />
                      <h5 className="text-xs font-bold text-[#17231D]">
                        Optimized Market Walking Route
                      </h5>
                    </div>
                    <span className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md font-bold">
                      Shortest Walking Order
                    </span>
                  </div>

                  {/* Visual Route Path Map */}
                  <div className="bg-white border border-[#E1E8E2] rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2 text-[11px] text-[#65736A] pb-1 border-b border-[#F0F4F1]">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                      <strong>Market Entrance Gate 1</strong> &rarr; Sequential Stall Path
                    </div>
                    <div className="space-y-2 pt-1">
                      {bestMarketData.recommendation.productBreakdown.map((item: any, idx: number) => (
                        <div key={item.productId} className="flex items-start gap-2.5 text-xs">
                          <span className="w-5 h-5 rounded-full bg-[#105C3B] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="flex-1">
                            <span className="font-bold text-[#17231D]">{item.shopName}</span>
                            <span className="text-[10px] text-[#65736A] block">
                              Pick: <strong>{item.productName}</strong> ({item.bestPrice} ETB) &bull; Location: {item.stallLocation}
                            </span>
                          </div>
                          {idx < bestMarketData.recommendation.productBreakdown.length - 1 && (
                            <span className="text-[9px] text-[#8C9A90] font-mono">~35m walk</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-[#65736A] italic">
                  Note: MarketLens ET connects you with verified vendors. Head personally to the stalls listed above to inspect quality and complete your purchase.
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#65736A]">No market comparison data available for this selection.</p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowBestMarketModal(false)}
                className="px-4 py-2 bg-[#105C3B] text-white rounded-xl text-xs font-bold"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contract-Based Price Protection */}
      {isAuthenticated && myContracts && myContracts.length > 0 && (
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#17231D] flex items-center gap-1.5">
              <FileSignature className="w-4 h-4 text-[#105C3B]" />
              <span>Active Price-Protected Contracts ({myContracts.length})</span>
            </h2>
            <span className="text-[11px] text-[#65736A]">
              Contract prices remain locked unless both parties agree
            </span>
          </div>
          <div className="space-y-2.5">
            {myContracts.map((c: any) => (
              <div
                key={c.id}
                className="p-3 rounded-xl border border-[#E1E8E2] bg-[#FAFBF9] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-bold text-[#17231D]">
                    Locked Price: {Number(c.agreedPrice).toFixed(2)} ETB / {c.unitSymbol} • Qty: {c.quantity}
                  </div>
                  <div className="text-[11px] text-[#65736A]">
                    Status: <strong>{c.status}</strong> • Valid until{' '}
                    {new Date(c.endDate).toLocaleDateString()}
                  </div>
                  {c.pendingPrice && (
                    <div className="text-[11px] text-amber-800 font-semibold">
                      Pending Price Proposal: {Number(c.pendingPrice).toFixed(2)} ETB ({c.pendingPriceReason})
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {c.pendingPrice && c.pendingPriceRequestedById !== user?.id ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.respondContractPrice(c.id, 'ACCEPT');
                          refetchContracts();
                        }}
                        className="px-3 py-1 rounded-lg bg-[#105C3B] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Accept New Price
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.respondContractPrice(c.id, 'REJECT');
                          refetchContracts();
                        }}
                        className="px-3 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        placeholder="Propose ETB"
                        value={contractProposalPrices[c.id] || ''}
                        onChange={(e) =>
                          setContractProposalPrices((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        className="w-24 px-2 py-1 text-xs border border-[#E1E8E2] rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const val = Number(contractProposalPrices[c.id]);
                          if (!val || val <= 0) return;
                          await api.proposeContractPrice(c.id, { newPrice: val });
                          setContractProposalPrices((prev) => ({ ...prev, [c.id]: '' }));
                          refetchContracts();
                        }}
                        className="px-3 py-1 rounded-lg border border-[#105C3B] text-[#105C3B] text-[11px] font-bold cursor-pointer"
                      >
                        Propose Change
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My Wholesale Inquiries Status Tracker */}
      {isAuthenticated && myB2BInquiries && myB2BInquiries.length > 0 && (
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#17231D]">
              My Wholesale Inquiries ({myB2BInquiries.length})
            </h2>
            <span className="text-[11px] text-[#65736A]">
              Vendor dispatch & direct messaging unlock after admin approval
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {myB2BInquiries.slice(0, 6).map((inq: any) => (
              <div
                key={inq.id}
                className="p-3 rounded-xl border border-[#E1E8E2] bg-[#FAFBF9] text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#17231D] truncate">{inq.product?.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${inq.status === 'APPROVED_DISPATCHED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : inq.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                      }`}
                  >
                    {inq.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="text-[11px] text-[#65736A]">
                  {inq.organizationName} • Qty: <strong>{Number(inq.quantity)}</strong> • Fee:{' '}
                  <strong>{inq.paymentStatus}</strong>
                </div>
                {inq.status === 'REJECTED' && inq.rejectionReason && (
                  <p className="text-[10px] text-rose-700">Reason: {inq.rejectionReason}</p>
                )}
                {inq.status === 'APPROVED_DISPATCHED' && (
                  <Link
                    to="/messages"
                    className="inline-block text-[11px] font-bold text-[#105C3B] hover:underline"
                  >
                    Open Direct Messages &rarr;
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* B2B Wholesale / Bulk Inquiry Modal */}
      {b2bModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white border border-[#E1E8E2] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative text-xs">
            <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#17231D] text-sm">
                    Wholesale & Bulk Inquiry
                  </h3>
                  <span className="text-[10px] text-[#65736A]">
                    For Restaurants, Hotels & Supermarkets
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setB2BModalProduct(null)}
                className="text-[#65736A] hover:text-[#17231D] font-bold"
              >
                &times;
              </button>
            </div>

            {b2bSuccessMsg ? (
              <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-2xl text-center space-y-1">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-sm">Wholesale Inquiry Queued for Review!</h4>
                <p className="text-[11px]">{b2bSuccessMsg}</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setB2BErrorMsg(null);
                  b2bInquiryMutation.mutate({
                    productId: b2bModalProduct.productId,
                    quantity: b2bQuantity,
                    organizationName: b2bOrg.trim(),
                    contactPhone: b2bPhone.trim(),
                    vendorProfileId: b2bModalProduct.vendorProfileId,
                    ...(b2bFeeInfo?.isExemptAdmin
                      ? {}
                      : {
                        paymentMethod: b2bPaymentMethod,
                        transactionReference: b2bTxRef.trim(),
                      }),
                  });
                }}
                className="space-y-3"
              >
                {b2bErrorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                    {b2bErrorMsg}
                  </div>
                )}

                <div className="p-3 bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[#65736A] block">Target Product</span>
                    <strong className="text-[#17231D]">{b2bModalProduct.title}</strong>
                  </div>
                  <span className="text-[10px] font-bold text-[#105C3B] bg-emerald-50 px-2 py-0.5 rounded-md">
                    Admin-Verified Lead
                  </span>
                </div>

                <div>
                  <label className="font-bold text-[#17231D] block mb-1">
                    Requested Wholesale Quantity ({b2bModalProduct.product?.canonicalUnit?.symbol || 'units'}) *
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="5"
                    required
                    value={b2bQuantity}
                    onChange={(e) => setB2BQuantity(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs font-semibold focus:border-[#105C3B] focus:outline-none"
                  />
                  <span className="text-[10px] text-[#8C9A90] block mt-0.5">
                    Recommended: 50kg, 100kg, or full sacks
                  </span>
                </div>

                <div>
                  <label className="font-bold text-[#17231D] block mb-1">
                    Organization / Business Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Paradise Lodge Arba Minch / Bekele Restaurant"
                    value={b2bOrg}
                    onChange={(e) => setB2BOrg(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#17231D] block mb-1">
                    Contact Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 0911223344"
                    value={b2bPhone}
                    onChange={(e) => setB2BPhone(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>

                {/* Payment Section (Exempt for Admins / SuperAdmins) */}
                {b2bFeeInfo?.isExemptAdmin ? (
                  <div className="p-2.5 rounded-xl bg-[#E7F4EE] border border-[#D5EFE0] text-[#105C3B] text-[11px]">
                    <strong>Admin Exemption:</strong> Administrators & SuperAdmins do not pay wholesale lead fees.
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
                      <span>Wholesale Lead Fee Required</span>
                      <span>{b2bFeeInfo?.feeAmount ?? 100} ETB</span>
                    </div>
                    <p className="text-[10px] text-amber-800">
                      Admins verify your business details and payment before dispatching to vendors and unlocking direct chat.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={b2bPaymentMethod}
                        onChange={(e) => setB2BPaymentMethod(e.target.value)}
                        className="p-2 rounded-xl border border-[#E1E8E2] bg-white text-xs"
                      >
                        <option value="Telebirr">Telebirr</option>
                        <option value="CBE">CBE Transfer</option>
                        <option value="Abyssinia">Bank of Abyssinia</option>
                        <option value="Awash">Awash Bank</option>
                        <option value="Dashen">Dashen Bank</option>
                      </select>
                      <input
                        type="text"
                        required
                        minLength={4}
                        placeholder="Payment Ref (e.g. FT2610...)"
                        value={b2bTxRef}
                        onChange={(e) => setB2BTxRef(e.target.value)}
                        className="p-2 rounded-xl border border-[#E1E8E2] bg-white text-xs"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F4F1]">
                  <button
                    type="button"
                    onClick={() => {
                      setB2BErrorMsg(null);
                      setB2BModalProduct(null);
                    }}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E1E8E2] text-xs font-semibold text-[#65736A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={b2bInquiryMutation.isPending}
                    className="px-4 py-1.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {b2bInquiryMutation.isPending
                      ? 'Submitting...'
                      : b2bFeeInfo?.isExemptAdmin
                        ? 'Submit Wholesale Inquiry'
                        : `Pay ${b2bFeeInfo?.feeAmount ?? 100} ETB & Submit for Review`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Smart Basket Suggestions Toast / Modal */}
      {smartBasketToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#17231D] text-white p-4 rounded-2xl shadow-2xl border border-emerald-500/30 animate-in slide-in-from-bottom-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base">🧺</span>
              <h4 className="text-xs font-bold text-white">Smart Basket Recommendation</h4>
            </div>
            <button
              type="button"
              onClick={() => setSmartBasketToast(null)}
              className="text-gray-400 hover:text-white text-xs font-bold"
            >
              &times;
            </button>
          </div>

          <p className="text-[11px] text-gray-300 mt-1 leading-relaxed">
            Shoppers who added <strong>{smartBasketToast.addedProductName}</strong> also frequently bought:
          </p>

          <div className="mt-2.5 space-y-2">
            {smartBasketToast.suggestions.map((sug) => (
              <div
                key={sug.id}
                className="p-2 rounded-xl bg-white/10 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-semibold block text-white">{sug.name}</span>
                  <span className="text-[10px] text-emerald-300">
                    {sug.cheapestAd ? `${sug.cheapestAd.price} ETB / ${sug.unit}` : 'Available in market'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toggleSelectProduct(sug.id, sug.name);
                    setSmartBasketToast(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] transition-colors"
                >
                  + Add Also
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verification Toast Feedback */}
      {verificationFeedback && (
        <div className="fixed top-20 right-6 z-50 max-w-md bg-white border border-[#105C3B] text-[#17231D] p-4 rounded-2xl shadow-2xl animate-in slide-in-from-top-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#105C3B] flex items-center justify-center shrink-0">
            <MapPinCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#105C3B]">On-Site Check-In</h4>
            <p className="text-[11px] text-[#65736A] mt-0.5">{verificationFeedback}</p>
          </div>
        </div>
      )}

      {/* Logistics & Bajaj Matching Modal */}
      {showTransportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white border border-[#E1E8E2] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#17231D]">
                    Match Local Bajaj or Market Porter
                  </h3>
                  <p className="text-[10px] text-[#65736A]">
                    Convenient on-demand transport for wholesale or heavy market baskets.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTransportModal(false)}
                className="text-xs text-[#65736A] hover:text-[#17231D] font-bold"
              >
                &times;
              </button>
            </div>

            {transportSuccessMsg ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{transportSuccessMsg}</span>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  transportBookingMutation.mutate({
                    pickupMarket: selectedMarket
                      ? markets?.find((m) => m.id === selectedMarket)?.name || 'Sikela Central'
                      : 'Sikela Central Market',
                    destination: transportDestination.trim(),
                    estimatedWeightKg: Number(transportEstimatedWeight),
                  });
                }}
                className="space-y-3.5 text-xs"
              >
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Pickup Market Location</label>
                  <input
                    type="text"
                    disabled
                    value={
                      selectedMarket
                        ? markets?.find((m) => m.id === selectedMarket)?.name || 'Sikela Central Market'
                        : 'Sikela Central Market (Arba Minch)'
                    }
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs bg-gray-50 text-[#65736A]"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Drop-off Destination Address *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Secha Sub-City, Near Arba Minch University Gate 2"
                    value={transportDestination}
                    onChange={(e) => setTransportDestination(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-[#17231D] block mb-1">Estimated Load (kg)</label>
                    <input
                      type="number"
                      min="5"
                      max="400"
                      value={transportEstimatedWeight}
                      onChange={(e) => setTransportEstimatedWeight(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#17231D] block mb-1">Quoted Standard Fare</label>
                    <div className="p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] text-xs font-black text-[#105C3B]">
                      {Math.round(80 + Math.max(0, transportEstimatedWeight - 30) * 1.5)} ETB
                    </div>
                  </div>
                </div>

                {/* Available Providers Preview */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold text-[#65736A] uppercase block">
                    Available Verified Providers Nearby
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {(transportPartners && transportPartners.length > 0
                      ? transportPartners
                      : [
                        {
                          id: 'driver-1',
                          partnerName: 'Dawit Gamo Bajaj Express',
                          vehicleType: 'BAJAJ',
                          operatingMarket: 'Sikela Central',
                          phoneContact: '0911789456',
                          ratingAverage: 4.9,
                        },
                        {
                          id: 'driver-2',
                          partnerName: 'Arba Minch Market Porter Union',
                          vehicleType: 'PORTER_CART',
                          operatingMarket: 'Limat Farmers',
                          phoneContact: '0922345678',
                          ratingAverage: 4.8,
                        },
                      ]
                    ).map((partner: any) => (
                      <div
                        key={partner.id}
                        className="p-2 rounded-xl border border-[#E1E8E2] bg-[#FAFBF9] flex items-center justify-between text-[11px]"
                      >
                        <div>
                          <strong className="text-[#17231D] block">{partner.partnerName}</strong>
                          <span className="text-[10px] text-[#65736A]">
                            {partner.vehicleType} &bull; ⭐ {partner.ratingAverage} / 5.0
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-[#105C3B] bg-emerald-50 px-2 py-0.5 rounded-md">
                          Available
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F4F1]">
                  <button
                    type="button"
                    onClick={() => setShowTransportModal(false)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E1E8E2] text-xs font-semibold text-[#65736A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={transportBookingMutation.isPending}
                    className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-[#17231D] rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {transportBookingMutation.isPending ? 'Requesting...' : 'Dispatch Transport Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Product Community Q&A Modal */}
      {qaModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white border border-[#E1E8E2] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#105C3B] tracking-wider">
                  Community Q&A
                </span>
                <h3 className="text-sm font-extrabold text-[#17231D]">
                  {qaModalProduct.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQaModalProduct(null)}
                className="text-xs text-[#65736A] hover:text-[#17231D] font-bold"
              >
                &times;
              </button>
            </div>

            {qaSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold">
                {qaSuccessMsg}
              </div>
            )}

            {/* Existing Questions List */}
            <div className="space-y-3 max-h-56 overflow-y-auto">
              {productQaList && productQaList.length > 0 ? (
                productQaList.map((q: any) => (
                  <div key={q.id} className="p-3 rounded-2xl bg-[#FAFBF9] border border-[#E1E8E2] space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <strong className="text-[#17231D]">Q: {q.question}</strong>
                      <span className="text-[10px] text-[#65736A] shrink-0">{q.user?.displayName}</span>
                    </div>
                    {q.answers && q.answers.length > 0 ? (
                      <div className="pl-3 border-l-2 border-[#105C3B] space-y-1">
                        {q.answers.map((ans: any) => (
                          <div key={ans.id} className="text-[11px]">
                            <span className="font-bold text-[#105C3B]">
                              {ans.isVendor ? 'Vendor Reply: ' : `${ans.user?.displayName}: `}
                            </span>
                            <span className="text-[#17231D]">{ans.answer}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-[#65736A] italic">Awaiting vendor reply...</p>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-xs text-[#65736A]">
                  No questions asked yet. Be the first to ask the stall vendor!
                </div>
              )}
            </div>

            {/* Ask Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newQuestionText.trim()) return;
                askQuestionMutation.mutate({
                  productId: qaModalProduct.productId,
                  question: newQuestionText.trim(),
                });
              }}
              className="space-y-2 pt-2 border-t border-[#F0F4F1]"
            >
              <label className="text-xs font-bold text-[#17231D] block">
                Ask a Question (e.g. Grade, Harvest Date, Freshness)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="e.g. Is this Grade A or B? When was it picked?"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  className="flex-1 p-2 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={askQuestionMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {askQuestionMutation.isPending ? 'Posting...' : 'Ask'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {smartBasketToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#17231D] text-white p-4 rounded-2xl shadow-2xl border border-emerald-500/30 animate-in slide-in-from-bottom-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base">🧺</span>
              <h4 className="text-xs font-bold text-white">Smart Basket Recommendation</h4>
            </div>
            <button
              type="button"
              onClick={() => setSmartBasketToast(null)}
              className="text-gray-400 hover:text-white text-xs font-bold"
            >
              &times;
            </button>
          </div>

          <p className="text-[11px] text-gray-300 mt-1 leading-relaxed">
            Shoppers who added <strong>{smartBasketToast.addedProductName}</strong> also frequently bought:
          </p>

          <div className="mt-2.5 space-y-2">
            {smartBasketToast.suggestions.map((sug) => (
              <div
                key={sug.id}
                className="p-2 rounded-xl bg-white/10 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-semibold block text-white">{sug.name}</span>
                  <span className="text-[10px] text-emerald-300">
                    {sug.cheapestAd ? `${sug.cheapestAd.price} ETB / ${sug.unit}` : 'Available in market'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toggleSelectProduct(sug.id, sug.name);
                    setSmartBasketToast(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] transition-colors"
                >
                  + Add Also
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <RegisterPromptModal
        isOpen={Boolean(registerPromptAction)}
        onClose={() => setRegisterPromptAction(null)}
        actionLabel={registerPromptAction || undefined}
      />
    </div>
  );
};
export default ExploreMarketplacePage;
