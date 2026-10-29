import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Scale,
  Search,
  MapPin,
  Calendar,
  AlertTriangle,
  Info,
  TrendingDown,
  TrendingUp,
  Tag,
  FileText,
  CheckCircle2,
  RefreshCw,
  PlusCircle,
  ArrowRight,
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

// Realistic fallback market comparisons matching Screenshot 3 & 4
const DEMO_MARKETS_DATA: Record<string, any> = {
  tomatoes: {
    productName: 'Tomatoes',
    canonicalUnit: 'kg',
    totalApproved: 12,
    marketsCount: 5,
    lowestPrice: 47.0,
    lowestMarket: 'Gamo Gofa Market',
    highestPrice: 62.0,
    highestMarket: 'Chencha Market',
    medianPrice: 50.0,
    variationPercent: 20.0,
    verifiedCount: 4,
    markets: [
      {
        id: 'm1',
        name: 'Arba Minch Market',
        zone: 'Arba Minch',
        price: 50.0,
        unit: 'kg',
        reports: 5,
        latestDate: 'Oct 28, 2025',
        median: 50.0,
        average: 50.5,
        range: '45.00 – 58.00',
        status: 'Verified',
        statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
      },
      {
        id: 'm2',
        name: 'Chencha Market',
        zone: 'Gamo Zone',
        price: 52.5,
        unit: 'kg',
        reports: 3,
        latestDate: 'Oct 27, 2025',
        median: 52.5,
        average: 53.0,
        range: '50.00 – 55.00',
        status: 'Verified',
        statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
      },
      {
        id: 'm3',
        name: 'Dilla Market',
        zone: 'Gedeo Zone',
        price: 48.0,
        unit: 'kg',
        reports: 2,
        latestDate: 'Oct 26, 2025',
        median: 48.0,
        average: 48.0,
        range: '45.00 – 51.00',
        status: 'Limited',
        statusColor: 'bg-[#FFF4E5] text-[#B76E00]',
      },
      {
        id: 'm4',
        name: 'Bonga Market',
        zone: 'Keffa Zone',
        price: 60.0,
        unit: 'kg',
        reports: 4,
        latestDate: 'Oct 25, 2025',
        median: 60.0,
        average: 59.5,
        range: '55.00 – 68.00',
        status: 'Verified',
        statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
      },
      {
        id: 'm5',
        name: 'Hawassa Market',
        zone: 'SNNP',
        price: 42.0,
        unit: 'kg',
        reports: 1,
        latestDate: 'Oct 24, 2025',
        median: 42.0,
        average: 42.0,
        range: 'N/A',
        status: 'Low Sample',
        statusColor: 'bg-[#FDE8E8] text-[#BC1C21]',
      },
    ],
    trendData: [
      { date: 'Sep 29', arbaMinch: 52, zeway: 48, chencha: 54, gamoGofa: 45, bonga: 58, hawassa: 40 },
      { date: 'Oct 03', arbaMinch: 54, zeway: 50, chencha: 55, gamoGofa: 46, bonga: 60, hawassa: 41 },
      { date: 'Oct 07', arbaMinch: 53, zeway: 49, chencha: 54, gamoGofa: 44, bonga: 59, hawassa: 39 },
      { date: 'Oct 11', arbaMinch: 55, zeway: 51, chencha: 56, gamoGofa: 47, bonga: 61, hawassa: 42 },
      { date: 'Oct 15', arbaMinch: 54, zeway: 50, chencha: 57, gamoGofa: 48, bonga: 62, hawassa: 42 },
      { date: 'Oct 19', arbaMinch: 53, zeway: 49, chencha: 55, gamoGofa: 46, bonga: 61, hawassa: 41 },
      { date: 'Oct 23', arbaMinch: 51, zeway: 48, chencha: 53, gamoGofa: 45, bonga: 60, hawassa: 41 },
      { date: 'Oct 27', arbaMinch: 50, zeway: 48, chencha: 52.5, gamoGofa: 47, bonga: 60, hawassa: 42 },
    ],
  },
};

const MARKET_COLORS = [
  '#105C3B', // Arba Minch (forest green)
  '#2563EB', // Chencha (blue)
  '#F59E0B', // Dilla (amber/yellow)
  '#9333EA', // Bonga (purple)
  '#EF4444', // Hawassa (red)
];

export const ComparisonPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedProductId, setSelectedProductId] = useState<string>(
    searchParams.get('productId') || 'tomatoes',
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMarketId, setSelectedMarketId] = useState<string>('all');
  const [selectedDateRange, setSelectedDateRange] = useState<string>('30d');
  const [distributionMode, setDistributionMode] = useState<'median' | 'average'>('median');

  // Backend queries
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

  const { data: comparisonData } = useQuery({
    queryKey: ['comparison', selectedProductId, selectedMarketId],
    queryFn: () =>
      api.comparePrices({
        productId: selectedProductId,
        marketIds: selectedMarketId !== 'all' ? [selectedMarketId] : undefined,
      }),
    enabled: !!selectedProductId && selectedProductId !== 'tomatoes',
  });

  // Automatically update search param when selected product changes
  const handleProductChange = (id: string) => {
    setSelectedProductId(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('productId', id);
      return next;
    });
  };

  // Compile view data: combines live backend data if available, or rich reference demo dataset
  const currentViewData = useMemo(() => {
    const fallback = DEMO_MARKETS_DATA.tomatoes;

    if (comparisonData && comparisonData.markets?.length > 0) {
      const mappedMarkets = comparisonData.markets.map((m: any, index: number) => ({
        id: m.marketId,
        name: m.marketName,
        zone: m.city || 'Southern Ethiopia',
        price: m.medianPrice,
        unit: comparisonData.canonicalUnit?.symbol || 'kg',
        reports: m.reportCount,
        latestDate: new Date(m.latestObservationDate).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        median: m.medianPrice,
        average: (m.minPrice + m.maxPrice) / 2,
        range: `${m.minPrice.toFixed(2)} – ${m.maxPrice.toFixed(2)}`,
        status: m.isSparse ? 'Limited' : 'Verified',
        statusColor: m.isSparse ? 'bg-[#FFF4E5] text-[#B76E00]' : 'bg-[#E7F4EE] text-[#105C3B]',
      }));

      return {
        productName: comparisonData.productName,
        canonicalUnit: comparisonData.canonicalUnit?.symbol || 'kg',
        totalApproved: comparisonData.totalObservations,
        marketsCount: mappedMarkets.length,
        lowestPrice: comparisonData.overallMin,
        highestPrice: comparisonData.overallMax,
        medianPrice: comparisonData.overallMedian,
        variationPercent: Number(
          (
            ((comparisonData.overallMax - comparisonData.overallMin) /
              (comparisonData.overallMedian || 1)) *
            100
          ).toFixed(1),
        ),
        verifiedCount: mappedMarkets.filter((m: any) => m.status === 'Verified').length,
        markets: mappedMarkets,
        trendData: fallback.trendData,
      };
    }

    return fallback;
  }, [comparisonData]);

  // Filter markets by dropdown selection
  const displayedMarkets = useMemo(() => {
    if (selectedMarketId === 'all') return currentViewData.markets;
    return currentViewData.markets.filter(
      (m: any) => m.id === selectedMarketId || m.name.toLowerCase().includes(selectedMarketId.toLowerCase()),
    );
  }, [currentViewData, selectedMarketId]);

  // Distribution chart data
  const distributionChartData = useMemo(() => {
    return displayedMarkets.map((m: any, index: number) => ({
      name: m.name.replace(' Market', ''),
      value: distributionMode === 'median' ? m.median : m.average,
      color: MARKET_COLORS[index % MARKET_COLORS.length],
    }));
  }, [displayedMarkets, distributionMode]);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#105C3B] flex items-center justify-center text-white shadow-xs">
          <Scale className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">
            Market Price Comparison
          </h1>
          <p className="text-xs sm:text-sm text-[#65736A]">
            Compare prices across markets. See the latest reports, median values and ranges.
          </p>
        </div>
      </div>

      {/* Filter Bar Strip */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-3 sm:p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          {/* Product Dropdown */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] flex items-center gap-1.5">
              <span>Product</span>
            </label>
            <div className="relative">
              <select
                value={selectedProductId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full appearance-none bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
              >
                <option value="tomatoes">🍅 Tomatoes</option>
                <option value="onions">🧅 Onions</option>
                <option value="potatoes">🥔 Potatoes</option>
                <option value="rice">🌾 Rice</option>
                <option value="cooking-oil">🛢️ Cooking Oil</option>
                {products?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Dropdown */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] flex items-center gap-1.5">
              <span>Category</span>
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">All Categories</option>
              <option value="vegetables">Vegetables</option>
              <option value="grains">Grains & Pulses</option>
              <option value="oils">Cooking Essentials</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Market Dropdown */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] flex items-center gap-1.5">
              <span>Market</span>
            </label>
            <select
              value={selectedMarketId}
              onChange={(e) => setSelectedMarketId(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">All Markets</option>
              <option value="Arba Minch">Arba Minch Market</option>
              <option value="Chencha">Chencha Market</option>
              <option value="Dilla">Dilla Market</option>
              <option value="Bonga">Bonga Market</option>
              <option value="Hawassa">Hawassa Market</option>
              {markets?.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Dropdown */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] flex items-center gap-1.5">
              <span>Date Range</span>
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
            </select>
          </div>

          {/* Search / Update Button */}
          <div>
            <button
              onClick={() => {}}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-semibold transition-all shadow-xs"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Data & Trends (approx 68%) + Right Summary & Insights (approx 32%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (Table + Line Chart + Bar Distribution) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Price Comparison Results Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#F0F4F1]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#17231D]">
                  Price Comparison Results
                </span>
              </div>
              <span className="text-xs text-[#65736A]">
                Showing {displayedMarkets.length} markets • {currentViewData.totalApproved} approved reports
              </span>
            </div>

            {/* Results Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-3 px-4">Market</th>
                    <th className="py-3 px-4">Price (ETB)</th>
                    <th className="py-3 px-3">Unit</th>
                    <th className="py-3 px-3">Reports</th>
                    <th className="py-3 px-4">Latest Date</th>
                    <th className="py-3 px-3">Median (ETB)</th>
                    <th className="py-3 px-4">Range (ETB)</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {displayedMarkets.map((m: any) => (
                    <tr key={m.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-[#17231D]">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#105C3B] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold text-[#17231D]">{m.name}</div>
                            <div className="text-[10px] text-[#65736A]">{m.zone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#17231D]">
                        {Number(m.price).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-[#65736A]">{m.unit}</td>
                      <td className="py-3.5 px-3 text-[#17231D] font-medium">{m.reports}</td>
                      <td className="py-3.5 px-4 text-[#65736A]">{m.latestDate}</td>
                      <td className="py-3.5 px-3 font-semibold text-[#17231D]">
                        {Number(m.median).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-[#65736A]">{m.range}</td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${m.statusColor}`}
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Explanatory Banner at bottom of table */}
            <div className="p-3 bg-[#F8FAF7] border-t border-[#E1E8E2] flex items-center gap-2 text-[11px] text-[#65736A]">
              <Info className="w-3.5 h-3.5 text-[#105C3B] shrink-0" />
              <span>
                Prices are normalized to the same unit ({currentViewData.canonicalUnit}) and only
                include approved reports. Median is used for comparison when there are enough
                observations (≥ 3).
              </span>
            </div>
          </div>

          {/* Bottom Grid: Price Trend Chart & Price Distribution Bar Chart */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Price Trend Chart */}
            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">
                  Price Trend ({currentViewData.productName})
                </h3>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={currentViewData.trendData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EBEFEA" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: '#8C9A90' }}
                      axisLine={{ stroke: '#E1E8E2' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[30, 70]}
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
                        boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="arbaMinch"
                      stroke="#105C3B"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#105C3B' }}
                      name="Arba Minch"
                    />
                    <Line
                      type="monotone"
                      dataKey="chencha"
                      stroke="#2563EB"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#2563EB' }}
                      name="Chencha"
                    />
                    <Line
                      type="monotone"
                      dataKey="gamoGofa"
                      stroke="#F59E0B"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#F59E0B' }}
                      name="Dilla"
                    />
                    <Line
                      type="monotone"
                      dataKey="bonga"
                      stroke="#9333EA"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#9333EA' }}
                      name="Bonga"
                    />
                    <Line
                      type="monotone"
                      dataKey="hawassa"
                      stroke="#EF4444"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#EF4444' }}
                      name="Hawassa"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Chart Legend */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-[10px] text-[#65736A]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#105C3B]" />
                  <span>Arba Minch</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                  <span>Chencha</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  <span>Dilla</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#9333EA]" />
                  <span>Bonga</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                  <span>Hawassa</span>
                </div>
              </div>
            </div>

            {/* Price Distribution Bar Chart (Image 4) */}
            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Price Distribution</h3>
                <div className="flex items-center bg-[#F8FAF7] border border-[#E1E8E2] p-0.5 rounded-lg text-[10px]">
                  <button
                    onClick={() => setDistributionMode('median')}
                    className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                      distributionMode === 'median'
                        ? 'bg-[#105C3B] text-white shadow-xs'
                        : 'text-[#65736A] hover:text-[#17231D]'
                    }`}
                  >
                    Median
                  </button>
                  <button
                    onClick={() => setDistributionMode('average')}
                    className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                      distributionMode === 'average'
                        ? 'bg-[#105C3B] text-white shadow-xs'
                        : 'text-[#65736A] hover:text-[#17231D]'
                    }`}
                  >
                    Average
                  </button>
                </div>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={distributionChartData}
                    margin={{ top: 20, right: 10, left: -25, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EBEFEA" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 9, fill: '#8C9A90' }}
                      axisLine={{ stroke: '#E1E8E2' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 80]}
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

              {/* Value Pills Bar */}
              <div className="grid grid-cols-5 gap-1 text-center text-[10px] text-[#65736A] pt-1 border-t border-[#F0F4F1]">
                {distributionChartData.map((d: any, idx: number) => (
                  <div key={idx}>
                    <div className="font-bold text-[#17231D]">{Number(d.value).toFixed(2)}</div>
                    <div className="truncate text-[9px]">{d.name}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (Summary Stats & Key Insights) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Summary 4-KPI Grid (Image 4) */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold text-[#17231D] flex items-center gap-2">
              <span className="text-[#105C3B]">$</span>
              <span>Summary</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {/* Markets count */}
              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <Tag className="w-3.5 h-3.5" />
                  <span className="text-base font-bold text-[#17231D]">
                    {currentViewData.marketsCount}
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A]">Markets</div>
              </div>

              {/* Approved Reports count */}
              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <FileText className="w-3.5 h-3.5" />
                  <span className="text-base font-bold text-[#17231D]">
                    {currentViewData.totalApproved}
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A]">Approved Reports</div>
              </div>

              {/* Lowest Price */}
              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <TrendingDown className="w-3.5 h-3.5 text-[#105C3B]" />
                  <span className="text-sm font-bold text-[#17231D]">
                    {currentViewData.lowestPrice.toFixed(2)} ETB
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A]">
                  Lowest Price (per {currentViewData.canonicalUnit})
                </div>
              </div>

              {/* Highest Price */}
              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[#105C3B]">
                  <TrendingUp className="w-3.5 h-3.5 text-[#105C3B]" />
                  <span className="text-sm font-bold text-[#17231D]">
                    {currentViewData.highestPrice.toFixed(2)} ETB
                  </span>
                </div>
                <div className="text-[10px] text-[#65736A]">
                  Highest Price (per {currentViewData.canonicalUnit})
                </div>
              </div>
            </div>

            {/* Limited Data Warning Box */}
            <div className="bg-[#FFF8E7] border border-[#FFE8B2] rounded-xl p-3 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-[#B76E00] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#8C5300] block text-[11px]">Limited data</span>
                <p className="text-[10px] text-[#8C5300] mt-0.5 leading-relaxed">
                  Some markets have fewer than 3 reports. Treat these prices as indicative, not
                  definitive.
                </p>
              </div>
            </div>
          </div>

          {/* Key Insights Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold text-[#17231D] flex items-center gap-2">
              <span className="text-[#105C3B]">💡</span>
              <span>Key Insights</span>
            </h3>

            <div className="space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                <p className="leading-snug">
                  <strong>Arba Minch</strong> has the lowest median price (
                  {currentViewData.lowestPrice.toFixed(2)} ETB/{currentViewData.canonicalUnit}).
                </p>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                <p className="leading-snug">
                  <strong>Bonga Market</strong> has the highest median price (
                  {currentViewData.highestPrice.toFixed(2)} ETB/{currentViewData.canonicalUnit}).
                </p>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                <p className="leading-snug">
                  Price variation across markets is{' '}
                  <strong>{currentViewData.variationPercent}%</strong> (based on median).
                </p>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-[#17231D]">
                <CheckCircle2 className="w-4 h-4 text-[#105C3B] shrink-0 mt-0.5" />
                <p className="leading-snug">
                  Data is considered verified for{' '}
                  <strong>
                    {currentViewData.verifiedCount} out of {currentViewData.marketsCount} markets
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#F0F4F1]">
              <Link
                to={`/history?productId=${selectedProductId}`}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#E7F4EE] hover:bg-[#D5EFE3] text-[#105C3B] rounded-xl text-xs font-semibold transition-all"
              >
                <span>View Historical Trajectory</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonPage;
