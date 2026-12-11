import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Scale,
  ShieldCheck,
  TrendingUp,
  Users,
  Search,
  ChevronDown,
  BarChart2,
  Check,
  Clock,
  XCircle,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Lock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { SubscriptionModal } from '../components/common/SubscriptionModal';
import { HeroImageCarousel } from '../components/common/HeroImageCarousel';
import { RecommendedForYouSection } from '../components/recommendations/RecommendedForYouSection';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, hasActiveSubscription } = useAuth();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [modalDestination, setModalDestination] = useState<string>('/compare');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [market, setMarket] = useState('');
  const [selectedAddress, setSelectedAddress] = useState('');
  const [trendTab, setTrendTab] = useState<'7D' | '30D' | '3M' | '6M'>('3M');
  const handleProtectedNavigation = (destination: string) => {
    if (hasActiveSubscription) {
      navigate(destination);
    } else {
      setModalDestination(destination);
      setShowSubscriptionModal(true);
    }
  };

  // Queries
  const [selectedPriceItem, setSelectedPriceItem] = useState<any | null>(null);
  const { data: summary, refetch: refetchSummary } = useQuery({
    queryKey: ['platformSummary'],
    queryFn: () => api.getSummary(),
  });

  const { data: products } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.getCategories(),
  });

  const { data: markets } = useQuery({
    queryKey: ['markets'],
    queryFn: () => api.getMarkets(),
  });

  const { data: addressPicklist } = useQuery({
    queryKey: ['addressPicklist'],
    queryFn: () => api.getAddressPicklist(),
  });

  const { data: previewData, refetch: refetchReports } = useQuery({
    queryKey: ['priceReportsPreview'],
    queryFn: () => api.getPublicPreview({}),
  });

  const { data: adsPreviewData } = useQuery({
    queryKey: ['public-ads-preview'],
    queryFn: () => api.getMarketplaceAds({ limit: 12 }),
  });

  const { data: marketPulse } = useQuery({
    queryKey: ['marketPulseIndex'],
    queryFn: () => api.getMarketPulse(),
  });

  const { data: leaderboard } = useQuery({
    queryKey: ['communityLeaderboard'],
    queryFn: () => api.getCommunityLeaderboard(),
  });

  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [selectedQualityFilter, setSelectedQualityFilter] = useState<'APPROVED' | 'PENDING' | 'REJECTED' | null>(null);
  const [communityTab, setCommunityTab] = useState<'contributors' | 'quality'>('quality');

  const handleRefreshAll = () => {
    refetchSummary();
    refetchReports();
    setLastRefreshedAt(new Date());
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user && (search.trim() || category || market)) {
      api
        .trackBehavior({
          eventType: 'SEARCH',
          searchQuery: search.trim() || undefined,
          categoryId: category || undefined,
          marketId: market || undefined,
        })
        .catch(() => { });
    }
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('categoryId', category);
    if (market) params.set('marketId', market);
    navigate(`/compare?${params.toString()}`);
  };

  const getProductIcon = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('tomato')) return '🍅';
    if (lower.includes('onion')) return '🧅';
    if (lower.includes('potato')) return '🥔';
    if (lower.includes('teff') || lower.includes('flour') || lower.includes('rice')) return '🍚';
    if (lower.includes('oil')) return '🫒';
    if (lower.includes('banana')) return '🍌';
    return '🥬';
  };

  const miniChartData = [
    { date: 'Aug 1', price: 38 },
    { date: 'Aug 15', price: 44 },
    { date: 'Sep 1', price: 43 },
    { date: 'Sep 15', price: 52 },
    { date: 'Oct 1', price: 46 },
    { date: 'Oct 15', price: 40 },
    { date: 'Oct 28', price: 48 },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Welcome Banner Card */}
      <section className="bg-[#EBF7F0] rounded-3xl p-6 sm:p-8 relative overflow-hidden border border-[#D5EFE0]">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17231D] tracking-tight">
                Welcome to MarketLens ET
              </h1>
              <p className="text-sm text-[#105C3B] font-medium mt-1">
                Compare prices. Explore markets. Build a stronger community.
              </p>
            </div>

            {/* 4 Feature Pills in a row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <div className="flex items-center gap-2 bg-white/80 rounded-2xl p-2.5 shadow-xs border border-white/60">
                <div className="w-8 h-8 rounded-full bg-[#E7F4EE] flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4 text-[#178354]" />
                </div>
                <div className="text-[11px] leading-tight">
                  <span className="font-bold text-[#17231D] block">Real reports</span>
                  <span className="text-[#65736A] text-[10px]">from local markets</span>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-white/80 rounded-2xl p-2.5 shadow-xs border border-white/60">
                <div className="w-8 h-8 rounded-full bg-[#E7F4EE] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#178354]" />
                </div>
                <div className="text-[11px] leading-tight">
                  <span className="font-bold text-[#17231D] block">Verified by</span>
                  <span className="text-[#65736A] text-[10px]">our community</span>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-white/80 rounded-2xl p-2.5 shadow-xs border border-white/60">
                <div className="w-8 h-8 rounded-full bg-[#E7F4EE] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4 text-[#178354]" />
                </div>
                <div className="text-[11px] leading-tight">
                  <span className="font-bold text-[#17231D] block">Better decisions</span>
                  <span className="text-[#65736A] text-[10px]">for you</span>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-white/80 rounded-2xl p-2.5 shadow-xs border border-white/60">
                <div className="w-8 h-8 rounded-full bg-[#E7F4EE] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4 text-[#178354]" />
                </div>
                <div className="text-[11px] leading-tight">
                  <span className="font-bold text-[#17231D] block">Stronger local</span>
                  <span className="text-[#65736A] text-[10px]">communities</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right illustration / photo preview carousel */}
          <HeroImageCarousel />
        </div>
      </section>

      {/* 2. Filter Bar */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-white border border-[#E1E8E2] rounded-2xl p-2.5 sm:p-3 shadow-xs flex flex-col sm:flex-row items-center gap-3"
      >
        <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-transparent w-full">
          <Search className="w-4 h-4 text-[#8E9E94] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full text-xs text-[#17231D] placeholder:text-[#8E9E94] bg-transparent focus:outline-none"
          />
        </div>

        <div className="h-6 w-[1px] bg-[#E1E8E2] hidden sm:block" />

        <div className="w-full sm:w-48 px-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full text-xs text-[#17231D] bg-transparent focus:outline-none cursor-pointer py-1 font-medium"
          >
            <option value="">All Categories</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="h-6 w-[1px] bg-[#E1E8E2] hidden sm:block" />

        <div className="w-full sm:w-44 px-2">
          <select
            value={market}
            onChange={(e) => setMarket(e.target.value)}
            className="w-full text-xs text-[#17231D] bg-transparent focus:outline-none cursor-pointer py-1 font-medium"
          >
            <option value="">All Markets</option>
            {markets?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="h-6 w-[1px] bg-[#E1E8E2] hidden sm:block" />

        <div className="w-full sm:w-48 px-2">
          <select
            value={selectedAddress}
            onChange={(e) => setSelectedAddress(e.target.value)}
            className="w-full text-xs text-[#17231D] bg-transparent focus:outline-none cursor-pointer py-1 font-medium"
          >
            <option value="">All Addresses</option>
            {addressPicklist?.map((addr) => (
              <option key={addr.id} value={addr.label}>
                {addr.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto px-5 py-2.5 bg-[#178354] hover:bg-[#105C3B] text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 shrink-0 touch-target"
        >
          <BarChart2 className="w-4 h-4" />
          <span>View Compare</span>
        </button>
      </form>

      {/* 3. Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols wide on desktop) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recently Reported Prices Table */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#17231D]">Recently Reported Prices</h2>
                <p className="text-[10px] text-[#65736A]">Showing verified observations from local open markets</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRefreshAll}
                  className="p-1 rounded-lg border border-[#E1E8E2] hover:bg-[#F8FAF7] text-[#178354] transition-colors"
                  title="Refresh prices"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleProtectedNavigation('/compare')}
                  className="text-xs font-semibold text-[#178354] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E1E8E2] text-[#65736A] font-semibold">
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Market</th>
                    <th className="py-2.5 px-3">Price (ETB)</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3">Posted</th>
                    <th className="py-2.5 px-3 text-center">Reports</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {(() => {
                    const adRows = ((adsPreviewData as any)?.items || (adsPreviewData as any)?.data || (Array.isArray(adsPreviewData) ? adsPreviewData : [])).map((ad: any) => ({
                      id: `ad-${ad.id}`,
                      product: {
                        ...(ad.product || {}),
                        name: ad.title || ad.product?.name || 'Product',
                        categoryId: ad.product?.categoryId,
                        category: ad.product?.category,
                      },
                      market: ad.market || { name: ad.address || ad.vendorProfile?.address1 || 'Vendor Store', city: ad.address || '', region: '' },
                      originalPrice: ad.price,
                      originalUnit: { symbol: ad.stockType === 'BY_PIECE' ? 'piece' : 'unit' },
                      observationDate: ad.updatedAt || ad.createdAt,
                      reportCount: 1,
                      _ad: ad,
                    }));
                    const combinedPreview = [...(previewData?.data || []), ...adRows];
                    const filteredPreview = combinedPreview.filter((r: any) => {
                      if (search.trim() && !r.product?.name?.toLowerCase().includes(search.toLowerCase())) {
                        return false;
                      }
                      if (category && r.product?.category?.id !== category && r.product?.categoryId !== category) {
                        return false;
                      }
                      if (market && r.market?.id !== market) {
                        return false;
                      }
                      if (selectedAddress) {
                        const addrLower = selectedAddress.toLowerCase();
                        const mName = (r.market?.name || '').toLowerCase();
                        const mCity = (r.market?.city || '').toLowerCase();
                        const mRegion = (r.market?.region || '').toLowerCase();
                        if (!addrLower.includes(mCity) && !addrLower.includes(mName) && !mName.includes(addrLower) && !mRegion.includes(addrLower)) {
                          return false;
                        }
                      }
                      return true;
                    });
                    return filteredPreview.length > 0 ? (
                      filteredPreview.slice(0, 6).map((r: any) => (
                        <tr
                          key={r.id}
                          onClick={() => setSelectedPriceItem(r)}
                          className="hover:bg-surface-subtle/50 transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-3 flex items-center gap-2 font-semibold text-[#17231D]">
                            <span className="text-base">{getProductIcon(r.product?.name || '')}</span>
                            <span>{r.product?.name}</span>
                          </td>
                          <td className="py-3 px-3 text-[#65736A]">{r.market?.name}</td>
                          <td className="py-3 px-3 font-bold text-[#17231D]">
                            {r.originalPrice ? Number(r.originalPrice).toFixed(2) : '0.00'}
                          </td>
                          <td className="py-3 px-3 text-[#65736A]">{r.originalUnit?.symbol || 'kg'}</td>
                          <td className="py-3 px-3 text-[#65736A]">
                            {new Date(r.observationDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-3 text-center font-medium text-[#17231D]">
                            {r.quantity ? Math.round(r.quantity) : 1}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-[#65736A]">
                          No matching prices observed yet.
                        </td>
                      </tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>

            {/* Public Free Sample Notice & Subscription Prompt */}
            {!hasActiveSubscription && (
              <div className="bg-[#FFF8E7] border border-[#FFE8B2] rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs text-[#8C5300]">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Viewing free sample ({previewData?.data?.length || 0} of {previewData?.totalAvailable || 14}+ records). Subscribe to view full price archives and export data.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleProtectedNavigation('/compare')}
                  className="px-3.5 py-1.5 bg-[#178354] hover:bg-[#105C3B] text-white rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
                >
                  Unlock Full Access
                </button>
              </div>
            )}
          </div>

          {/* Balanced Analytics Row inside Left Column (Eliminates Empty Space) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Price Trend (Tomatoes) */}
            <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-[#17231D]">Price Trend (Tomatoes)</h2>
                <div className="flex gap-1 text-[10px]">
                  {(['7D', '30D', '3M', '6M'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTrendTab(t)}
                      className={`px-1.5 py-0.5 rounded font-semibold transition-colors cursor-pointer ${trendTab === t
                        ? 'bg-[#178354] text-white'
                        : 'text-[#65736A] hover:bg-surface-subtle'
                        }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-40 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={miniChartData}>
                    <defs>
                      <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#178354" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#178354" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="#8E9E94" fontSize={9} />
                    <YAxis stroke="#8E9E94" fontSize={9} domain={[0, 80]} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-white border border-[#E1E8E2] px-2 py-1 rounded shadow-xs text-[10px]">
                              <span className="font-bold text-[#178354]">
                                {payload[0].value} ETB
                              </span>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke="#178354"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#trendGradient)"
                      dot={{ r: 3, fill: '#178354' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <p className="text-[10px] text-[#65736A] text-center border-t border-[#E1E8E2] pt-2">
                Based on 5+ observations across markets
              </p>
            </div>

            {/* Market Pulse Index Card (7-day Weighted Staple Basket Trend) */}
            <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <h2 className="text-xs font-bold text-[#17231D] uppercase tracking-wide">
                      Market Pulse (7-Day)
                    </h2>
                  </div>
                  <p className="text-[10px] text-[#65736A] mt-0.5">
                    Weighted staple basket index
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-black text-[#105C3B]">
                    {marketPulse?.currentScore || 234.5} ETB
                  </span>
                  <span className="text-[10px] text-emerald-700 font-semibold block">
                    {marketPulse?.weeklyChangePercent || -2.4}% this week
                  </span>
                </div>
              </div>

              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={marketPulse?.data || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="pulseGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#105C3B" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#105C3B" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#65736A' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: '#65736A' }} axisLine={false} tickLine={false} domain={['dataMin - 5', 'dataMax + 5']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#17231D',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '11px',
                        border: 'none',
                      }}
                      formatter={(value: any) => [`${value} ETB`, 'Basket Index']}
                    />
                    <Area
                      type="monotone"
                      dataKey="basketIndex"
                      stroke="#105C3B"
                      strokeWidth={2.5}
                      fill="url(#pulseGradient)"
                      dot={{ r: 3, fill: '#105C3B' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <p className="text-[10px] text-[#2B4B38] bg-[#EBF7F0] p-2 rounded-xl text-center">
                {marketPulse?.trendSummary || 'Staple prices in Arba Minch markets decreased by 2.4% over the last 7 days.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col wide on desktop) */}
        <div className="space-y-6">
          {/* Popular Products */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#17231D]">Popular Products</h2>
              <button
                type="button"
                onClick={() => handleProtectedNavigation('/products')}
                className="text-xs font-semibold text-[#178354] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            <div className="space-y-3">
              {products?.slice(0, 5).map((p, idx) => (
                <Link
                  key={p.id}
                  to={`/compare?productId=${p.id}`}
                  className="flex items-center justify-between hover:bg-surface-subtle p-2 rounded-xl transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getProductIcon(p.name)}</span>
                    <div>
                      <h3 className="text-xs font-bold text-[#17231D] group-hover:text-[#178354] transition-colors">
                        {p.name}
                      </h3>
                      <span className="text-[10px] text-[#65736A]">
                        {12 - idx * 2} reports
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#65736A] font-semibold bg-[#F8FAF7] border border-[#E1E8E2] px-2 py-0.5 rounded-md">
                    {p.canonicalUnit?.symbol || 'kg'}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Community & Data Trust Tabbed Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex bg-[#F8FAF7] p-1 rounded-xl border border-[#E1E8E2]">
                <button
                  type="button"
                  onClick={() => setCommunityTab('quality')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${communityTab === 'quality'
                    ? 'bg-[#178354] text-white shadow-xs'
                    : 'text-[#65736A] hover:text-[#17231D]'
                    }`}
                >
                  Data Quality
                </button>
                <button
                  type="button"
                  onClick={() => setCommunityTab('contributors')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${communityTab === 'contributors'
                    ? 'bg-[#178354] text-white shadow-xs'
                    : 'text-[#65736A] hover:text-[#17231D]'
                    }`}
                >
                  Top Contributors
                </button>
              </div>
              <span className="text-[10px] text-[#65736A]">
                {communityTab === 'quality' ? 'Click card to inspect' : 'This Week'}
              </span>
            </div>

            {communityTab === 'contributors' ? (
              <div className="divide-y divide-[#F0F4F1]">
                {(leaderboard || []).slice(0, 5).map((u: any, idx: number) => (
                  <div key={u.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 text-[#105C3B] font-bold text-[10px] flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div>
                        <span className="font-bold text-[#17231D] block">{u.displayName}</span>
                        <span className="text-[9px] text-[#65736A]">{u.approvedReports} verified reports</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                        {u.badge}
                      </span>
                      <span className="text-[10px] text-[#65736A] font-mono block mt-0.5">
                        ⭐ {u.reputationScore} pts
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <button
                    type="button"
                    onClick={() => setSelectedQualityFilter('APPROVED')}
                    className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${selectedQualityFilter === 'APPROVED'
                      ? 'bg-[#E7F4EE] border-[#105C3B] ring-2 ring-[#105C3B]/20'
                      : 'bg-[#F8FAF7] border-[#E1E8E2] hover:border-[#105C3B]/40'
                      }`}
                  >
                    <div className="w-6 h-6 rounded-full bg-[#E7F4EE] text-[#178354] flex items-center justify-center mx-auto mb-1">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-lg font-black text-[#17231D]">
                      {summary?.approvedReports || 14}
                    </div>
                    <span className="text-[9px] text-[#65736A] font-semibold block">Approved</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedQualityFilter('PENDING')}
                    className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${selectedQualityFilter === 'PENDING'
                      ? 'bg-amber-100/60 border-amber-500 ring-2 ring-amber-500/20'
                      : 'bg-[#F8FAF7] border-[#E1E8E2] hover:border-amber-400'
                      }`}
                  >
                    <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-1">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-lg font-black text-[#17231D]">
                      {summary?.pendingReports || 2}
                    </div>
                    <span className="text-[9px] text-[#65736A] font-semibold block">Pending</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedQualityFilter('REJECTED')}
                    className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${selectedQualityFilter === 'REJECTED'
                      ? 'bg-rose-100/60 border-rose-500 ring-2 ring-rose-500/20'
                      : 'bg-[#F8FAF7] border-[#E1E8E2] hover:border-rose-400'
                      }`}
                  >
                    <div className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto mb-1">
                      <XCircle className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-lg font-black text-[#17231D]">
                      {summary?.rejectedReports || 1}
                    </div>
                    <span className="text-[9px] text-[#65736A] font-semibold block">Rejected</span>
                  </button>
                </div>

                {selectedQualityFilter && (
                  <div className="bg-[#FAFBF9] border border-[#D5E0D8] rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#17231D]">
                        {selectedQualityFilter === 'APPROVED' && 'Approved Reports Verification Log'}
                        {selectedQualityFilter === 'PENDING' && 'Pending Review Verification Queue'}
                        {selectedQualityFilter === 'REJECTED' && 'Rejected Reports Audit Log'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedQualityFilter(null)}
                        className="text-[10px] text-[#65736A] hover:text-[#17231D] font-bold"
                      >
                        Close &times;
                      </button>
                    </div>
                    <p className="text-[11px] text-[#65736A] leading-relaxed">
                      {selectedQualityFilter === 'APPROVED' &&
                        'Approved reports have passed unit normalization and anomaly standard deviation thresholds (±15%).'}
                      {selectedQualityFilter === 'PENDING' &&
                        'Currently pending moderation in the admin verification queue.'}
                      {selectedQualityFilter === 'REJECTED' &&
                        'Flagged for statistical deviation (>35% off market median) or invalid receipt proof.'}
                    </p>
                  </div>
                )}

                <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-2xl p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#105C3B] text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#178354]" />
                    <span>How we ensure reliable data</span>
                  </div>
                  <ul className="space-y-1 text-[10px] text-[#65736A]">
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-[#178354] shrink-0" />
                      <span>Moderated reports with outlier & duplicate checks</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-[#178354] shrink-0" />
                      <span>Prices normalized to canonical metric units</span>
                    </li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* AI-Powered Personalized "Recommended for You" Section */}
      <RecommendedForYouSection />

      {/* Subscription Paywall Modal */}
      <SubscriptionModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        destinationUrl={modalDestination}
      />

      {/* Product / Price Details Modal */}
      {selectedPriceItem && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelectedPriceItem(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#17231D]">
                  {selectedPriceItem.product?.name || 'Product Details'}
                </h3>
                <p className="text-xs text-[#65736A]">
                  {selectedPriceItem.product?.category?.name || 'General'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPriceItem(null)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold text-[#65736A] hover:bg-[#F2F6F3] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {Array.isArray(selectedPriceItem._ad?.images) && selectedPriceItem._ad.images.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {selectedPriceItem._ad.images.map((img: string, idx: number) => (
                  <img
                    key={idx}
                    src={img}
                    alt={selectedPriceItem.product?.name || 'Product'}
                    className="w-full h-40 object-cover rounded-2xl border border-[#E1E8E2]"
                  />
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAF9] p-4 rounded-2xl border border-[#E1E8E2]">
              <div>
                <span className="text-[#65736A] block">Price</span>
                <span className="font-extrabold text-[#105C3B] text-sm">
                  {selectedPriceItem.originalPrice ? Number(selectedPriceItem.originalPrice).toFixed(2) : '0.00'} ETB
                </span>
              </div>
              <div>
                <span className="text-[#65736A] block">Unit</span>
                <span className="font-bold text-[#17231D]">
                  {selectedPriceItem.originalUnit?.symbol || 'kg'}
                </span>
              </div>
              <div>
                <span className="text-[#65736A] block">Market / Address</span>
                <span className="font-semibold text-[#17231D]">
                  {selectedPriceItem._ad?.address || selectedPriceItem.market?.name || '—'}
                </span>
              </div>
              <div>
                <span className="text-[#65736A] block">Posted</span>
                <span className="font-semibold text-[#17231D]">
                  {selectedPriceItem.observationDate
                    ? new Date(selectedPriceItem.observationDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                    : '—'}
                </span>
              </div>
              {selectedPriceItem._ad && (
                <>
                  <div>
                    <span className="text-[#65736A] block">Trade Name</span>
                    <span className="font-semibold text-[#17231D]">
                      {selectedPriceItem._ad.tradeName || selectedPriceItem._ad.vendorProfile?.businessName || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#65736A] block">Stock</span>
                    <span className="font-semibold text-[#17231D]">
                      {selectedPriceItem._ad.availableQuantity}{' '}
                      {selectedPriceItem._ad.stockType === 'BY_PIECE' ? 'pieces (by piece)' : 'units (by quantity)'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#65736A] block">Grade</span>
                    <span className="font-semibold text-[#17231D]">
                      {selectedPriceItem._ad.customQualityLabel || selectedPriceItem._ad.qualityGrade || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#65736A] block">Condition</span>
                    <span className="font-semibold text-[#17231D]">
                      {selectedPriceItem._ad.customConditionLabel || selectedPriceItem._ad.condition || '—'}
                    </span>
                  </div>
                </>
              )}
            </div>

            {selectedPriceItem._ad?.description && (
              <div className="text-xs text-[#65736A] bg-white p-3 rounded-xl border border-[#E1E8E2]">
                <strong className="text-[#17231D] block mb-1">Description</strong>
                {selectedPriceItem._ad.description}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPriceItem(null)}
                className="px-4 py-2 rounded-xl bg-[#105C3B] text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
