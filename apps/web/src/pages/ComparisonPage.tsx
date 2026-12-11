import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Scale,
  MapPin,
  AlertTriangle,
  Info,
  TrendingDown,
  TrendingUp,
  Tag,
  FileText,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Lock,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { SubscriptionModal } from '../components/common/SubscriptionModal';
import { RegisterPromptModal } from '../components/common/RegisterPromptModal';

const MARKET_COLORS = [
  '#105C3B',
  '#2563EB',
  '#F59E0B',
  '#9333EA',
  '#EF4444',
  '#0D9488',
];

const DATE_RANGE_DAYS: Record<string, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '180d': 180,
  all: 3650,
};

export const ComparisonPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hasActiveSubscription, isAuthenticated } = useAuth();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [registerPromptAction, setRegisterPromptAction] = useState<string | null>(null);

  const initialProductId = searchParams.get('productId') || '';
  const initialCategoryId = searchParams.get('categoryId') || 'all';
  const initialMarketId = searchParams.get('marketId') || 'all';
  const initialSearch = searchParams.get('search') || '';

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategoryId);
  const [selectedProductId, setSelectedProductId] = useState<string>(initialProductId);
  const [selectedMarketArea, setSelectedMarketArea] = useState<string>('all');
  const [selectedMarketId, setSelectedMarketId] = useState<string>(initialMarketId);
  const [selectedDateRange, setSelectedDateRange] = useState<string>('90d');
  const [distributionMode, setDistributionMode] = useState<'median' | 'average'>('median');
  const [showStatusGuide, setShowStatusGuide] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<{ title: string; text: string } | null>(null);

  // Catalog queries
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

  // Derive distinct Market Areas (cities/zones) from verified markets
  const marketAreas = useMemo(() => {
    if (!markets) return [];
    const set = new Set<string>();
    for (const m of markets) {
      if (m.city) set.add(m.city);
    }
    return Array.from(set).sort();
  }, [markets]);

  // Interconnected: Markets filtered by selectedMarketArea
  const filteredMarkets = useMemo(() => {
    if (!markets) return [];
    if (selectedMarketArea === 'all') return markets;
    return markets.filter((m) => m.city === selectedMarketArea);
  }, [markets, selectedMarketArea]);

  // Interconnected: Products filtered by selectedCategory
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    if (selectedCategory === 'all') return products;
    return products.filter(
      (p) => p.categoryId === selectedCategory || p.category?.id === selectedCategory,
    );
  }, [products, selectedCategory]);

  // Initialize selectedProductId from real products (or ?search= / ?productId=)
  useEffect(() => {
    if (!products || products.length === 0) return;

    if (initialSearch && !selectedProductId) {
      const matched = products.find((p) =>
        p.name.toLowerCase().includes(initialSearch.toLowerCase()),
      );
      if (matched) {
        setSelectedProductId(matched.id);
        return;
      }
    }

    if (!selectedProductId || !products.some((p) => p.id === selectedProductId)) {
      const first = filteredProducts[0] || products[0];
      if (first) setSelectedProductId(first.id);
    }
  }, [products, filteredProducts, selectedProductId, initialSearch]);

  // Cascade: when Category changes, ensure selectedProductId belongs to that category
  const handleCategoryChange = (catId: string) => {
    if (!isAuthenticated) {
      setRegisterPromptAction('filter and compare live market prices');
      return;
    }
    setSelectedCategory(catId);
    if (!products) return;
    const pool =
      catId === 'all'
        ? products
        : products.filter((p) => p.categoryId === catId || p.category?.id === catId);
    if (pool.length > 0 && !pool.some((p) => p.id === selectedProductId)) {
      handleProductChange(pool[0].id);
    }
  };

  // Cascade: when Market Area changes, ensure selectedMarketId belongs to that area
  const handleMarketAreaChange = (area: string) => {
    if (!isAuthenticated) {
      setRegisterPromptAction('filter markets by region or area');
      return;
    }
    setSelectedMarketArea(area);
    if (area === 'all' || !markets) return;
    const validIds = new Set(markets.filter((m) => m.city === area).map((m) => m.id));
    if (selectedMarketId !== 'all' && !validIds.has(selectedMarketId)) {
      setSelectedMarketId('all');
    }
  };

  const handleProductChange = (id: string) => {
    if (!isAuthenticated) {
      setRegisterPromptAction('compare specific products across markets');
      return;
    }
    setSelectedProductId(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set('productId', id);
      else next.delete('productId');
      return next;
    });
  };

  const handleResetFilters = () => {
    if (!isAuthenticated) {
      setRegisterPromptAction('customize comparison filters');
      return;
    }
    setSelectedCategory('all');
    setSelectedMarketArea('all');
    setSelectedMarketId('all');
    setSelectedDateRange('90d');
    if (products && products.length > 0) {
      handleProductChange(products[0].id);
    }
  };

  // Compute exact marketIds and date window for backend queries
  const activeMarketIds = useMemo(() => {
    if (selectedMarketId !== 'all') return [selectedMarketId];
    if (selectedMarketArea !== 'all') {
      return filteredMarkets.map((m) => m.id);
    }
    return undefined;
  }, [selectedMarketId, selectedMarketArea, filteredMarkets]);

  const dateWindow = useMemo(() => {
    const days = DATE_RANGE_DAYS[selectedDateRange] || 90;
    if (selectedDateRange === 'all') {
      return { days, startDate: undefined, endDate: undefined };
    }
    const end = new Date();
    const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return {
      days,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    };
  }, [selectedDateRange]);

  // Synchronized Comparison Query
  const {
    data: comparisonData,
    error: comparisonError,
    isFetching: isFetchingComparison,
    refetch: refetchComparison,
  } = useQuery({
    queryKey: [
      'comparison',
      selectedProductId,
      selectedMarketArea,
      selectedMarketId,
      selectedDateRange,
    ],
    queryFn: () =>
      api.comparePrices({
        productId: selectedProductId,
        marketIds: activeMarketIds,
        startDate: dateWindow.startDate,
        endDate: dateWindow.endDate,
      }),
    enabled: !!selectedProductId && hasActiveSubscription,
    retry: false,
  });

  // Synchronized Historical Price Trend Query
  const {
    data: priceHistoryData,
    isFetching: isFetchingHistory,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: [
      'comparison-history',
      selectedProductId,
      selectedMarketArea,
      selectedMarketId,
      selectedDateRange,
    ],
    queryFn: () =>
      api.getPriceHistory({
        productId: selectedProductId,
        marketId: selectedMarketId !== 'all' ? selectedMarketId : undefined,
        days: dateWindow.days,
      }),
    enabled: !!selectedProductId && hasActiveSubscription,
    retry: false,
  });

  const isSubscriptionLocked = useMemo(() => {
    if (!hasActiveSubscription) return true;
    const err = comparisonError as any;
    return Boolean(
      err &&
      (err?.statusCode === 403 ||
        err?.error === 'SubscriptionRequired' ||
        err?.message?.includes('subscription')),
    );
  }, [hasActiveSubscription, comparisonError]);

  // Build synchronized market rows from verified comparisonData
  const displayedMarkets = useMemo(() => {
    if (!comparisonData || !Array.isArray(comparisonData.markets)) return [];
    return comparisonData.markets.map((m: any) => ({
      id: m.marketId,
      name: m.marketName,
      zone: m.city || m.region || 'Ethiopia',
      price: m.medianPrice,
      unit: comparisonData.canonicalUnit?.symbol || 'kg',
      reports: m.reportCount,
      latestDate: new Date(m.latestObservationDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      median: m.medianPrice,
      average: m.averagePrice ?? (m.minPrice + m.maxPrice) / 2,
      range: `${Number(m.minPrice).toFixed(2)} – ${Number(m.maxPrice).toFixed(2)}`,
      status:
        m.verificationStatus === 'LOW_SAMPLE'
          ? 'Low Sample'
          : m.verificationStatus === 'LIMITED' || m.isSparse
            ? 'Limited'
            : 'Verified',
      statusExplanation: m.statusExplanation,
      slug: m.marketSlug || m.marketId,
      statusColor:
        m.verificationStatus === 'LOW_SAMPLE' || m.reportCount <= 1
          ? 'bg-[#FDE8E8] text-[#BC1C21]'
          : m.verificationStatus === 'LIMITED' || m.isSparse
            ? 'bg-[#FFF4E5] text-[#B76E00]'
            : 'bg-[#E7F4EE] text-[#105C3B]',
    }));
  }, [comparisonData]);

  // Build synchronized Price Trend Chart series from verified priceHistoryData
  const { trendChartData, trendMarketSeries } = useMemo(() => {
    const timeline = priceHistoryData?.timeline || [];
    if (!timeline.length) {
      return { trendChartData: [], trendMarketSeries: [] as Array<{ key: string; name: string; color: string }> };
    }

    const allowedIds = activeMarketIds ? new Set(activeMarketIds) : null;
    const marketNameMap = new Map<string, string>();

    const rows = timeline.map((point: any) => {
      const entry: Record<string, any> = {
        date: new Date(point.date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        median: Number(point.medianPrice),
      };

      for (const b of point.marketBreakdown || []) {
        if (allowedIds && !allowedIds.has(b.marketId)) continue;
        marketNameMap.set(b.marketId, b.marketName);
        entry[b.marketId] = Number(b.price);
      }
      return entry;
    });

    const series = Array.from(marketNameMap.entries())
      .slice(0, 5)
      .map(([id, name], idx) => ({
        key: id,
        name: name.replace(' Market', ''),
        color: MARKET_COLORS[idx % MARKET_COLORS.length],
      }));

    return { trendChartData: rows, trendMarketSeries: series };
  }, [priceHistoryData, activeMarketIds]);

  // Synchronized Price Distribution Chart data
  const distributionChartData = useMemo(() => {
    return displayedMarkets.map((m: any, index: number) => ({
      name: m.name.replace(' Market', ''),
      value: Number((distributionMode === 'median' ? m.median : m.average).toFixed(2)),
      color: MARKET_COLORS[index % MARKET_COLORS.length],
    }));
  }, [displayedMarkets, distributionMode]);

  // Synchronized Key Metrics Summary
  const summaryStats = useMemo(() => {
    const summary = comparisonData?.marketPriceSummary || {};
    const lowestPrice = summary.lowestPrice ?? comparisonData?.overallMin ?? 0;
    const highestPrice = summary.highestPrice ?? comparisonData?.overallMax ?? 0;
    const medianPrice = comparisonData?.overallMedian ?? 0;
    const variationPercent =
      medianPrice > 0
        ? Number((((highestPrice - lowestPrice) / medianPrice) * 100).toFixed(1))
        : 0;

    return {
      productName:
        comparisonData?.productName ||
        products?.find((p) => p.id === selectedProductId)?.name ||
        'Selected Product',
      canonicalUnit: comparisonData?.canonicalUnit?.symbol || 'kg',
      marketsCount: displayedMarkets.length,
      totalApproved: comparisonData?.totalObservations ?? 0,
      lowestPrice,
      lowestMarket: summary.lowestMarketName || displayedMarkets[0]?.name || 'N/A',
      lowestMarketSlug: summary.lowestMarketSlug || displayedMarkets[0]?.slug || '',
      highestPrice,
      highestMarket:
        summary.highestMarketName ||
        displayedMarkets[displayedMarkets.length - 1]?.name ||
        'N/A',
      highestMarketSlug:
        summary.highestMarketSlug ||
        displayedMarkets[displayedMarkets.length - 1]?.slug ||
        '',
      medianPrice,
      variationPercent,
      verifiedCount: displayedMarkets.filter((m: any) => m.status === 'Verified').length,
    };
  }, [comparisonData, displayedMarkets, products, selectedProductId]);

  const isRefreshing = isFetchingComparison || isFetchingHistory;

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#105C3B] flex items-center justify-center text-white shadow-xs shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">
              Market Price Comparison
            </h1>
            <p className="text-xs sm:text-sm text-[#65736A]">
              Interconnected verified price analysis across markets, categories, and date ranges.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveSubscription ? (
            <button
              type="button"
              onClick={() => {
                refetchComparison();
                refetchHistory();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E1E8E2] bg-white hover:bg-[#F8FAF7] text-xs font-bold text-[#105C3B] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Verified Data</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  setRegisterPromptAction('unlock verified market comparisons');
                  return;
                }
                setShowSubscriptionModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Unlock Verified Comparisons</span>
            </button>
          )}
        </div>
      </div>

      {/* Unregistered Sample Preview Banner */}
      {!isAuthenticated && (
        <div className="p-4 rounded-2xl bg-[#EBF7F0] border border-[#D5EFE0] text-[#105C3B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Viewing Sample Market Comparison</p>
              <p className="text-[11px] text-[#2B4B38] mt-0.5">
                Unregistered visitors can view sample data only. Register an account to filter, compare live products, or unlock verified analytics.
              </p>
            </div>
          </div>
          <Link
            to="/register?redirect=%2Fcompare"
            className="px-3.5 py-1.5 rounded-xl bg-[#105C3B] hover:bg-[#0D4A2F] text-white text-xs font-bold whitespace-nowrap self-start sm:self-auto"
          >
            Register Free
          </Link>
        </div>
      )}

      {/* Subscription Gate Banner */}
      {isSubscriptionLocked && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Active Subscription Required for Full Market Comparisons
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                MarketLens ET displays only verified market reports—no fabricated data. Subscribe to unlock live cross-market comparisons, price trends, and distribution charts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSubscriptionModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold whitespace-nowrap self-start sm:self-auto transition-colors cursor-pointer"
          >
            Subscribe Now (200 ETB)
          </button>
        </div>
      )}

      {/* Interconnected Filter Bar Strip */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          {/* Category Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] block">
              Product Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">All Categories</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Product Filter (Cascades from Category) */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] block">
              Product Name ({filteredProducts.length})
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              {filteredProducts.length === 0 && <option value="">No products in category</option>}
              {filteredProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Market Area (City/Zone) Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] block">
              Market Area
            </label>
            <select
              value={selectedMarketArea}
              onChange={(e) => handleMarketAreaChange(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">All Areas</option>
              {marketAreas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          {/* Specific Market Filter (Cascades from Market Area) */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] block">
              Specific Market ({filteredMarkets.length})
            </label>
            <select
              value={selectedMarketId}
              onChange={(e) => setSelectedMarketId(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">
                {selectedMarketArea === 'all' ? 'All Markets' : `All in ${selectedMarketArea}`}
              </option>
              {filteredMarkets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range + Reset */}
          <div className="flex items-end gap-2">
            <div className="space-y-1 flex-1">
              <label className="text-[11px] font-semibold text-[#65736A] block">
                Date Range
              </label>
              <select
                value={selectedDateRange}
                onChange={(e) => setSelectedDateRange(e.target.value)}
                className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 3 months</option>
                <option value="180d">Last 6 months</option>
                <option value="all">All Time</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset all filters"
              className="p-2 rounded-xl border border-[#E1E8E2] bg-[#F8FAF7] hover:bg-[#E7F4EE] text-[#105C3B] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Price Comparison Results Table */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F4F1]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#17231D]">
                  Verified Price Comparison — {summaryStats.productName}
                </span>
                {isRefreshing && (
                  <span className="text-[10px] font-semibold text-[#178354]">Updating...</span>
                )}
              </div>
              <span className="text-xs text-[#65736A]">
                {displayedMarkets.length} markets • {summaryStats.totalApproved} approved reports
              </span>
            </div>

            {isSubscriptionLocked ? (
              <div className="p-10 text-center space-y-3">
                <Lock className="w-8 h-8 text-amber-500 mx-auto" />
                <p className="text-sm font-bold text-[#17231D]">
                  Verified Cross-Market Data Locked
                </p>
                <p className="text-xs text-[#65736A] max-w-md mx-auto">
                  Activate your subscription to compare real-time verified prices, trends, and distributions for {summaryStats.productName}.
                </p>
                <button
                  type="button"
                  onClick={() => setShowSubscriptionModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold cursor-pointer"
                >
                  Unlock Full Access
                </button>
              </div>
            ) : displayedMarkets.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
                <p className="text-sm font-bold text-[#17231D]">
                  No Verified Reports Match Selected Filters
                </p>
                <p className="text-xs text-[#65736A] max-w-md mx-auto">
                  Try expanding the date range (e.g., Last 6 months or All Time) or selecting All Areas / All Markets.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 rounded-xl bg-[#E7F4EE] text-[#105C3B] text-xs font-bold hover:bg-[#D5EFE0] cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                      <th className="py-3 px-4">Market</th>
                      <th className="py-3 px-4">Median (ETB)</th>
                      <th className="py-3 px-3">Unit</th>
                      <th className="py-3 px-3">Reports</th>
                      <th className="py-3 px-4">Latest Date</th>
                      <th className="py-3 px-3">Average (ETB)</th>
                      <th className="py-3 px-4">Range (ETB)</th>
                      <th className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setShowStatusGuide(true)}
                          className="inline-flex items-center gap-1 hover:text-[#105C3B] underline underline-offset-2 cursor-pointer font-bold"
                        >
                          <span>Status</span>
                          <Info className="w-3 h-3 text-[#105C3B]" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F1]">
                    {displayedMarkets.map((m: any) => (
                      <tr key={m.id} className="hover:bg-[#F8FAF7] transition-colors group">
                        <td className="py-3.5 px-4 font-medium text-[#17231D]">
                          <Link
                            to={`/markets/${m.slug}`}
                            className="flex items-start gap-2 group-hover:text-[#105C3B] transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#105C3B] shrink-0 mt-0.5" />
                            <div>
                              <div className="font-semibold text-[#17231D] group-hover:text-[#105C3B] flex items-center gap-1">
                                <span>{m.name}</span>
                                <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-[10px] text-[#65736A]">{m.zone}</div>
                            </div>
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#17231D]">
                          {Number(m.median).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3 text-[#65736A]">{m.unit}</td>
                        <td className="py-3.5 px-3 text-[#17231D] font-medium">{m.reports}</td>
                        <td className="py-3.5 px-4 text-[#65736A]">{m.latestDate}</td>
                        <td className="py-3.5 px-3 font-semibold text-[#17231D]">
                          {Number(m.average).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-[#65736A]">{m.range}</td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveTooltip({
                                title: `${m.status} Status (${m.name})`,
                                text:
                                  m.statusExplanation ||
                                  'Verified from approved community price observations.',
                              })
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer ${m.statusColor}`}
                          >
                            <span>{m.status}</span>
                            <Info className="w-2.5 h-2.5 opacity-70" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="p-3 bg-[#F8FAF7] border-t border-[#E1E8E2] flex items-center gap-2 text-[11px] text-[#65736A]">
              <Info className="w-3.5 h-3.5 text-[#105C3B] shrink-0" />
              <span>
                All prices are normalized to <strong>{summaryStats.canonicalUnit}</strong> and include only approved observations within your selected filters.
              </span>
            </div>
          </div>

          {/* Synchronized Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Synchronized Price Trend Chart */}
            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">
                  Verified Price Trend ({summaryStats.productName})
                </h3>
                <span className="text-[10px] text-[#65736A] font-medium">
                  {selectedDateRange === 'all' ? 'All Time' : `Last ${dateWindow.days}d`}
                </span>
              </div>

              {trendChartData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-xs text-[#65736A] bg-[#FAFBF9] rounded-xl border border-dashed border-[#E1E8E2]">
                  {isSubscriptionLocked
                    ? 'Subscribe to view verified trend lines.'
                    : 'No historical observations in this date range.'}
                </div>
              ) : (
                <>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={trendChartData}
                        margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EBEFEA" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: '#8C9A90' }}
                          axisLine={{ stroke: '#E1E8E2' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={['auto', 'auto']}
                          tick={{ fontSize: 10, fill: '#8C9A90' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E1E8E2',
                            borderRadius: '8px',
                            fontSize: '11px',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="median"
                          stroke="#17231D"
                          strokeWidth={2}
                          strokeDasharray="4 2"
                          dot={{ r: 2.5, fill: '#17231D' }}
                          name="Overall Median"
                        />
                        {trendMarketSeries.map((s) => (
                          <Line
                            key={s.key}
                            type="monotone"
                            dataKey={s.key}
                            stroke={s.color}
                            strokeWidth={2}
                            connectNulls
                            dot={{ r: 3, fill: s.color }}
                            name={s.name}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-[10px] text-[#65736A]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#17231D]" />
                      <span>Median</span>
                    </div>
                    {trendMarketSeries.map((s) => (
                      <div key={s.key} className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        <span>{s.name}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Synchronized Price Distribution Chart */}
            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Price Distribution</h3>
                <div className="flex items-center bg-[#F8FAF7] border border-[#E1E8E2] p-0.5 rounded-lg text-[10px]">
                  <button
                    type="button"
                    onClick={() => setDistributionMode('median')}
                    className={`px-2 py-0.5 rounded-md font-medium transition-all cursor-pointer ${distributionMode === 'median'
                      ? 'bg-[#105C3B] text-white shadow-xs'
                      : 'text-[#65736A] hover:text-[#17231D]'
                      }`}
                  >
                    Median
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistributionMode('average')}
                    className={`px-2 py-0.5 rounded-md font-medium transition-all cursor-pointer ${distributionMode === 'average'
                      ? 'bg-[#105C3B] text-white shadow-xs'
                      : 'text-[#65736A] hover:text-[#17231D]'
                      }`}
                  >
                    Average
                  </button>
                </div>
              </div>

              {distributionChartData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-xs text-[#65736A] bg-[#FAFBF9] rounded-xl border border-dashed border-[#E1E8E2]">
                  {isSubscriptionLocked
                    ? 'Subscribe to view price distribution.'
                    : 'No market distribution data for current filters.'}
                </div>
              ) : (
                <>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={distributionChartData}
                        margin={{ top: 15, right: 10, left: -15, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EBEFEA" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 9, fill: '#8C9A90' }}
                          axisLine={{ stroke: '#E1E8E2' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 'auto']}
                          tick={{ fontSize: 10, fill: '#8C9A90' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(val: any) => [`${Number(val).toFixed(2)} ETB`, 'Price']}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E1E8E2',
                            borderRadius: '8px',
                            fontSize: '11px',
                          }}
                        />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          {distributionChartData.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-center text-[10px] text-[#65736A] pt-1 border-t border-[#F0F4F1]">
                    {distributionChartData.slice(0, 5).map((d: any, idx: number) => (
                      <div key={idx}>
                        <div className="font-bold text-[#17231D]">{Number(d.value).toFixed(2)}</div>
                        <div className="truncate text-[9px]">{d.name}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Synchronized Summary & Key Insights */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold text-[#17231D] flex items-center gap-2">
              <span className="text-[#105C3B]">ETB</span>
              <span>Synchronized Summary</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <Tag className="w-3.5 h-3.5" />
                  <span className="text-base font-bold text-[#17231D]">
                    {summaryStats.marketsCount}
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A]">Filtered Markets</div>
              </div>

              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <FileText className="w-3.5 h-3.5" />
                  <span className="text-base font-bold text-[#17231D]">
                    {summaryStats.totalApproved}
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A]">Approved Reports</div>
              </div>

              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <TrendingDown className="w-3.5 h-3.5 text-[#105C3B]" />
                  <span className="text-sm font-bold text-[#17231D]">
                    {summaryStats.lowestPrice > 0 ? `${summaryStats.lowestPrice.toFixed(2)} ETB` : '—'}
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A] truncate">
                  Lowest:{' '}
                  {summaryStats.lowestMarketSlug ? (
                    <Link
                      to={`/markets/${summaryStats.lowestMarketSlug}`}
                      className="font-semibold text-[#105C3B] hover:underline"
                    >
                      {summaryStats.lowestMarket}
                    </Link>
                  ) : (
                    summaryStats.lowestMarket
                  )}
                </div>
              </div>

              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <TrendingUp className="w-3.5 h-3.5 text-[#105C3B]" />
                  <span className="text-sm font-bold text-[#17231D]">
                    {summaryStats.highestPrice > 0 ? `${summaryStats.highestPrice.toFixed(2)} ETB` : '—'}
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A] truncate">
                  Highest:{' '}
                  {summaryStats.highestMarketSlug ? (
                    <Link
                      to={`/markets/${summaryStats.highestMarketSlug}`}
                      className="font-semibold text-[#105C3B] hover:underline"
                    >
                      {summaryStats.highestMarket}
                    </Link>
                  ) : (
                    summaryStats.highestMarket
                  )}
                </div>
              </div>
            </div>

            {displayedMarkets.some((m: any) => m.status !== 'Verified') && (
              <div className="bg-[#FFF8E7] border border-[#FFE8B2] rounded-xl p-3 flex items-start gap-2.5 text-xs">
                <AlertTriangle className="w-4 h-4 text-[#B76E00] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#8C5300] block text-[11px]">
                    Sample Size Notice
                  </span>
                  <p className="text-[10px] text-[#8C5300] mt-0.5 leading-relaxed">
                    Some filtered markets have fewer than 5 recent reports. Check each market’s Status badge for statistical reliability.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Key Insights Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Key Insights</h3>

            {displayedMarkets.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                  <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    <strong>{summaryStats.lowestMarket}</strong> has the lowest median price (
                    {summaryStats.lowestPrice.toFixed(2)} ETB/{summaryStats.canonicalUnit}).
                  </p>
                </div>

                <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                  <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    <strong>{summaryStats.highestMarket}</strong> has the highest median price (
                    {summaryStats.highestPrice.toFixed(2)} ETB/{summaryStats.canonicalUnit}).
                  </p>
                </div>

                <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                  <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    Cross-market price variation is{' '}
                    <strong>{summaryStats.variationPercent}%</strong> relative to the overall median (
                    {summaryStats.medianPrice.toFixed(2)} ETB).
                  </p>
                </div>

                <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                  <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    <strong>
                      {summaryStats.verifiedCount} out of {summaryStats.marketsCount} markets
                    </strong>{' '}
                    meet full Verified sample density.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#65736A]">
                Select an active subscription or broaden your filters to view live verified insights.
              </p>
            )}

            <div className="pt-2 border-t border-[#F0F4F1]">
              <button
                type="button"
                onClick={() => {
                  if (!hasActiveSubscription) {
                    setShowSubscriptionModal(true);
                  } else {
                    navigate(`/history?productId=${selectedProductId}`);
                  }
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#E7F4EE] hover:bg-[#D5EFE3] text-[#105C3B] rounded-xl text-xs font-semibold transition-all cursor-pointer"
              >
                <span>View Full Historical Trajectory</span>
                {!hasActiveSubscription && <Lock className="w-3 h-3 text-[#105C3B]" />}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Status Guide Modal */}
      {showStatusGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#E9E5DB] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E9E5DB] pb-3">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-[#105C3B]" />
                <h3 className="text-base font-bold text-[#17231D]">
                  Price Status Indicators Explained
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowStatusGuide(false)}
                className="text-xs text-[#8C9A90] hover:text-[#17231D] font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-[#E7F4EE]/60 border border-[#105C3B]/20 space-y-1">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                  Verified
                </span>
                <p className="text-[11px] text-[#244937] leading-relaxed">
                  5 or more approved observations within the last 14 days.
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF4E5]/60 border border-[#B76E00]/20 space-y-1">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF4E5] text-[#B76E00]">
                  Limited
                </span>
                <p className="text-[11px] text-[#7A4900] leading-relaxed">
                  2 to 4 approved observations. Useful directional benchmark.
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#FDE8E8]/60 border border-[#BC1C21]/20 space-y-1">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FDE8E8] text-[#BC1C21]">
                  Low Sample
                </span>
                <p className="text-[11px] text-[#801216] leading-relaxed">
                  Only 1 observation or most recent report older than 14 days.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowStatusGuide(false)}
              className="w-full py-2.5 bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      )}

      {/* Single Status Tooltip Modal */}
      {activeTooltip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#E9E5DB] rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-3">
            <h4 className="text-sm font-bold text-[#17231D] flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#105C3B]" />
              {activeTooltip.title}
            </h4>
            <p className="text-xs text-[#65736A] leading-relaxed">{activeTooltip.text}</p>
            <button
              type="button"
              onClick={() => setActiveTooltip(null)}
              className="w-full py-2 bg-[#17231D] hover:bg-black text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <SubscriptionModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        title="Unlock All Ethiopian Market Data"
        destinationUrl="/compare"
      />
      <RegisterPromptModal
        isOpen={Boolean(registerPromptAction)}
        onClose={() => setRegisterPromptAction(null)}
        actionLabel={registerPromptAction || undefined}
      />
    </div>
  );
};

export default ComparisonPage;
