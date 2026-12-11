import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  TrendingUp,
  RefreshCw,
  Info,
  AlertTriangle,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Area,
  ComposedChart,
} from 'recharts';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { SubscriptionModal } from '../components/common/SubscriptionModal';

// Realistic 6-month historical timeline data matching Screenshot 5
const HISTORY_TIMELINE_DATA = [
  { date: 'May 1', arbaMinch: 51, zeway: 41, chencha: 36, forecast: null, lower: null, upper: null },
  { date: 'May 15', arbaMinch: 63, zeway: 49, chencha: 42, forecast: null, lower: null, upper: null },
  { date: 'Jun 1', arbaMinch: 58, zeway: 51, chencha: 39, forecast: null, lower: null, upper: null },
  { date: 'Jun 15', arbaMinch: 60, zeway: 51, chencha: 44, forecast: null, lower: null, upper: null },
  { date: 'Jul 1', arbaMinch: 66, zeway: 53, chencha: 41, forecast: null, lower: null, upper: null },
  { date: 'Jul 15', arbaMinch: 65, zeway: 53, chencha: 46, forecast: null, lower: null, upper: null },
  { date: 'Aug 1', arbaMinch: 70, zeway: 57, chencha: 49, forecast: null, lower: null, upper: null },
  { date: 'Aug 15', arbaMinch: 73, zeway: 58, chencha: 52, forecast: null, lower: null, upper: null },
  { date: 'Sep 1', arbaMinch: 68, zeway: 60, chencha: 48, forecast: null, lower: null, upper: null },
  { date: 'Sep 15', arbaMinch: 77, zeway: 61, chencha: 53, forecast: null, lower: null, upper: null },
  { date: 'Oct 1', arbaMinch: 74, zeway: 61, chencha: 52, forecast: null, lower: null, upper: null },
  { date: 'Oct 15', arbaMinch: 67, zeway: 61, chencha: 52, forecast: null, lower: null, upper: null },
  { date: 'Oct 28', arbaMinch: 73, zeway: 65, chencha: 56, forecast: 73, lower: 70, upper: 76 },
  { date: 'Nov 05', arbaMinch: null, zeway: null, chencha: null, forecast: 75, lower: 71, upper: 79 },
  { date: 'Nov 12', arbaMinch: null, zeway: null, chencha: null, forecast: 77, lower: 72, upper: 82 },
];

const RAW_OBSERVATIONS = [
  {
    id: 'obs-1',
    date: 'Oct 28, 2025',
    market: 'Arba Minch',
    price: 50.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user11',
  },
  {
    id: 'obs-2',
    date: 'Oct 24, 2025',
    market: 'Arba Minch',
    price: 62.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user7',
  },
  {
    id: 'obs-3',
    date: 'Oct 20, 2025',
    market: 'Zeway',
    price: 55.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user5',
  },
  {
    id: 'obs-4',
    date: 'Oct 16, 2025',
    market: 'Arba Minch',
    price: 70.0,
    unit: 'kg',
    quantity: 1,
    status: 'Needs Correction',
    statusColor: 'bg-[#FFF4E5] text-[#B76E00]',
    contributor: 'user3',
  },
  {
    id: 'obs-5',
    date: 'Oct 10, 2025',
    market: 'Chencha',
    price: 48.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user8',
  },
  {
    id: 'obs-6',
    date: 'Oct 05, 2025',
    market: 'Arba Minch',
    price: 85.0,
    unit: 'kg',
    quantity: 1,
    status: 'Rejected',
    statusColor: 'bg-[#FDE8E8] text-[#BC1C21]',
    contributor: 'user6',
  },
  {
    id: 'obs-7',
    date: 'Sep 28, 2025',
    market: 'Arba Minch',
    price: 52.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user9',
  },
  {
    id: 'obs-8',
    date: 'Sep 21, 2025',
    market: 'Zeway',
    price: 58.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user2',
  },
  {
    id: 'obs-9',
    date: 'Sep 14, 2025',
    market: 'Arba Minch',
    price: 47.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user1',
  },
  {
    id: 'obs-10',
    date: 'Sep 02, 2025',
    market: 'Chencha',
    price: 46.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user10',
  },
  {
    id: 'obs-11',
    date: 'Aug 25, 2025',
    market: 'Arba Minch',
    price: 68.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user4',
  },
  {
    id: 'obs-12',
    date: 'Aug 10, 2025',
    market: 'Arba Minch',
    price: 72.0,
    unit: 'kg',
    quantity: 1,
    status: 'Approved',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    contributor: 'user12',
  },
];

export const HistoryPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { hasActiveSubscription } = useAuth();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  const [productId, setProductId] = useState<string>(searchParams.get('productId') || 'tomatoes');
  const [marketId, setMarketId] = useState<string>(searchParams.get('marketId') || 'arba-minch');
  const [timeRange, setTimeRange] = useState<string>('6m');
  const [chartMode, setChartMode] = useState<'line' | 'forecast'>('line');
  const [activeTab, setActiveTab] = useState<'observations' | 'forecast'>('observations');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Queries
  const { data: products } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: markets } = useQuery({
    queryKey: ['markets'],
    queryFn: () => api.getMarkets(),
  });

  const { data: historyData, error: historyError } = useQuery({
    queryKey: ['priceHistory', productId, marketId, timeRange],
    queryFn: () =>
      api.getPriceHistory({
        productId,
        marketId: marketId !== 'all' ? marketId : undefined,
        days: timeRange === '6m' ? 180 : 30,
      }),
    enabled: !!productId && productId !== 'tomatoes',
    retry: false,
  });

  // Handle 403 / Subscription Required from backend
  useEffect(() => {
    if (historyError) {
      const err = historyError as any;
      if (err?.statusCode === 403 || err?.error === 'SubscriptionRequired' || err?.message?.includes('subscription')) {
        setShowSubscriptionModal(true);
      }
    }
  }, [historyError]);

  // Observations pagination
  const pageSize = 6;
  const totalObservations = RAW_OBSERVATIONS.length;
  const paginatedObservations = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return RAW_OBSERVATIONS.slice(start, start + pageSize);
  }, [currentPage]);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Top Breadcrumb Link */}
      <div>
        <Link
          to={`/compare?productId=${productId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#105C3B] hover:text-[#0c472d] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Comparison</span>
        </Link>
      </div>

      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] flex items-center justify-center text-2xl shadow-xs">
            🍅
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">
              Tomatoes – Price History
            </h1>
            <p className="text-xs sm:text-sm text-[#65736A]">
              Track price changes over time for a specific product and market.
            </p>
          </div>
        </div>

        {!hasActiveSubscription && (
          <button
            onClick={() => setShowSubscriptionModal(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Unlock 180-Day History</span>
          </button>
        )}
      </div>

      {/* Free Plan / Sample Data Notice Banner */}
      {!hasActiveSubscription && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Sample Historical Trajectory
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                You are viewing sample historical data. An active subscription is required to inspect real-time observations, predictive forecasts, and complete analytics.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowSubscriptionModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold whitespace-nowrap self-start sm:self-auto transition-colors cursor-pointer"
          >
            Subscribe Now (200 ETB)
          </button>
        </div>
      )}

      {/* Filter Controls Strip */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-3 sm:p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          {/* Product Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] flex items-center gap-1">
              <span>Product</span>
              <span className="text-red-500">*</span>
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="tomatoes">🍅 Tomatoes</option>
              <option value="onions">🧅 Onions</option>
              <option value="potatoes">🥔 Potatoes</option>
              <option value="rice">🌾 Rice</option>
              {products?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Market Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] flex items-center gap-1">
              <span>Market</span>
              <span className="text-red-500">*</span>
            </label>
            <select
              value={marketId}
              onChange={(e) => setMarketId(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="arba-minch">📍 Arba Minch Market</option>
              <option value="zeway">📍 Zeway Market</option>
              <option value="chencha">📍 Chencha Market</option>
              <option value="bonga">📍 Bonga Market</option>
              {markets?.map((m) => (
                <option key={m.id} value={m.id}>
                  📍 {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Time Range Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#65736A] flex items-center gap-1">
              <span>Time Range</span>
              <span className="text-red-500">*</span>
            </label>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-full bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl px-3 py-2 text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="30d">Last 30 days</option>
              <option value="3m">Last 3 months</option>
              <option value="6m">Last 6 months</option>
              <option value="1y">Last 1 year</option>
            </select>
          </div>

          {/* Update Button */}
          <div>
            <button
              onClick={() => {}}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-semibold transition-all shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Update</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Chart + Observations (approx 68%), Right Summary & Insights (approx 32%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Price Trend Chart Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Price Trend (Tomatoes)</h3>
              <div className="flex items-center bg-[#F8FAF7] border border-[#E1E8E2] p-0.5 rounded-lg text-[10px]">
                <button
                  onClick={() => setChartMode('line')}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    chartMode === 'line'
                      ? 'bg-[#105C3B] text-white shadow-xs'
                      : 'text-[#65736A] hover:text-[#17231D]'
                  }`}
                >
                  Line
                </button>
                <button
                  onClick={() => setChartMode('forecast')}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    chartMode === 'forecast'
                      ? 'bg-[#105C3B] text-white shadow-xs'
                      : 'text-[#65736A] hover:text-[#17231D]'
                  }`}
                >
                  Forecast
                </button>
              </div>
            </div>

            {/* Chart Area */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={HISTORY_TIMELINE_DATA}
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
                    domain={[20, 100]}
                    tick={{ fontSize: 10, fill: '#8C9A90' }}
                    axisLine={false}
                    tickLine={false}
                    unit=""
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
                  {/* Historical lines */}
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
                    dataKey="zeway"
                    stroke="#2563EB"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#2563EB' }}
                    name="Zeway"
                  />
                  <Line
                    type="monotone"
                    dataKey="chencha"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#F59E0B' }}
                    name="Chencha"
                  />

                  {/* Forecast band & projection when in forecast mode */}
                  {chartMode === 'forecast' && (
                    <>
                      <Area
                        type="monotone"
                        dataKey="upper"
                        stroke="none"
                        fill="#105C3B"
                        fillOpacity={0.12}
                        name="Upper Bound"
                      />
                      <Line
                        type="monotone"
                        dataKey="forecast"
                        stroke="#105C3B"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 4, fill: '#105C3B' }}
                        name="Forecast Projection"
                      />
                    </>
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Chart Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-[#65736A]">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#105C3B]" />
                <span>Arba Minch</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                <span>Zeway</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                <span>Chencha</span>
              </div>
              {chartMode === 'forecast' && (
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 border-b-2 border-dashed border-[#105C3B]" />
                  <span className="font-semibold text-[#105C3B]">Forecast Projection (±5%)</span>
                </div>
              )}
            </div>
          </div>

          {/* Underlying Observations Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
            {/* Header with Tabs */}
            <div className="p-4 sm:p-5 border-b border-[#F0F4F1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">
                  Underlying Observations
                </h3>
                {!hasActiveSubscription && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    <Lock className="w-2.5 h-2.5" />
                    SAMPLE PREVIEW
                  </span>
                )}
              </div>
              <div className="flex items-center bg-[#F8FAF7] border border-[#E1E8E2] p-0.5 rounded-lg text-xs">
                <button
                  onClick={() => setActiveTab('observations')}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    activeTab === 'observations'
                      ? 'bg-white text-[#105C3B] font-semibold shadow-xs'
                      : 'text-[#65736A] hover:text-[#17231D]'
                  }`}
                >
                  Observations
                </button>
                <button
                  onClick={() => setActiveTab('forecast')}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    activeTab === 'forecast'
                      ? 'bg-white text-[#105C3B] font-semibold shadow-xs'
                      : 'text-[#65736A] hover:text-[#17231D]'
                  }`}
                >
                  Forecast
                </button>
              </div>
            </div>

            {/* Tab 1: Observations Table */}
            {activeTab === 'observations' ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Market</th>
                        <th className="py-3 px-4">Price (ETB)</th>
                        <th className="py-3 px-3">Unit</th>
                        <th className="py-3 px-3">Quantity</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Contributor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F4F1]">
                      {paginatedObservations.map((obs) => (
                        <tr key={obs.id} className="hover:bg-[#F8FAF7] transition-colors">
                          <td className="py-3 px-4 text-[#17231D] font-medium">{obs.date}</td>
                          <td className="py-3 px-4 text-[#17231D]">{obs.market}</td>
                          <td className="py-3 px-4 font-bold text-[#17231D]">
                            {obs.price.toFixed(2)}
                          </td>
                          <td className="py-3 px-3 text-[#65736A]">{obs.unit}</td>
                          <td className="py-3 px-3 text-[#65736A]">{obs.quantity}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${obs.statusColor}`}
                            >
                              {obs.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[11px] text-[#65736A]">
                            {obs.contributor}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="p-3 sm:p-4 bg-[#FAFBF9] border-t border-[#E1E8E2] flex items-center justify-between text-xs text-[#65736A]">
                  <span>
                    Showing {paginatedObservations.length} of {totalObservations} observations
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 rounded-lg border border-[#E1E8E2] bg-white text-[#17231D] disabled:opacity-40 hover:bg-[#F0F4F1] transition-all"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(1)}
                      className={`w-7 h-7 rounded-lg text-xs font-semibold ${
                        currentPage === 1
                          ? 'bg-[#105C3B] text-white shadow-xs'
                          : 'bg-white border border-[#E1E8E2] text-[#17231D]'
                      }`}
                    >
                      1
                    </button>
                    <button
                      onClick={() => setCurrentPage(2)}
                      className={`w-7 h-7 rounded-lg text-xs font-semibold ${
                        currentPage === 2
                          ? 'bg-[#105C3B] text-white shadow-xs'
                          : 'bg-white border border-[#E1E8E2] text-[#17231D]'
                      }`}
                    >
                      2
                    </button>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(p + 1, 2))}
                      disabled={currentPage === 2}
                      className="p-1.5 rounded-lg border border-[#E1E8E2] bg-white text-[#17231D] disabled:opacity-40 hover:bg-[#F0F4F1] transition-all"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Tab 2: Forecast Projections Details */
              <div className="p-5 space-y-4">
                <div className="bg-[#E7F4EE] border border-[#C5E8D6] rounded-xl p-4 flex items-start gap-3">
                  <TrendingUp className="w-5 h-5 text-[#105C3B] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-[#105C3B]">
                      Predictive Price Forecast Model
                    </h4>
                    <p className="text-[11px] text-[#2B4B38] leading-relaxed">
                      Based on seasonality, harvest windows in the Gamo Highlands, and recent 30-day
                      moving median trends. Model confidence is <strong>88%</strong>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3">
                    <div className="text-[10px] text-[#65736A]">Next 7 Days Projected</div>
                    <div className="text-lg font-bold text-[#17231D] mt-0.5">75.00 ETB</div>
                    <div className="text-[10px] text-[#105C3B] font-medium">+2.7% expected change</div>
                  </div>
                  <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3">
                    <div className="text-[10px] text-[#65736A]">Next 14 Days Projected</div>
                    <div className="text-lg font-bold text-[#17231D] mt-0.5">77.00 ETB</div>
                    <div className="text-[10px] text-[#105C3B] font-medium">+5.4% expected change</div>
                  </div>
                  <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3">
                    <div className="text-[10px] text-[#65736A]">Confidence Interval</div>
                    <div className="text-lg font-bold text-[#17231D] mt-0.5">± 4.50 ETB</div>
                    <div className="text-[10px] text-[#65736A]">p &lt; 0.05 statistical confidence</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Price Summary & Key Insights */}
        <div className="lg:col-span-4 space-y-6">
          {/* Price Summary Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-5">
            <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">
              Price Summary (Tomatoes)
            </h3>

            {/* Market & Verified badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">🍅</span>
                <span className="font-semibold text-xs sm:text-sm text-[#17231D]">
                  Arba Minch Market
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                Verified
              </span>
            </div>

            {/* Median Price Large Stat */}
            <div className="border-t border-[#F0F4F1] pt-3">
              <span className="text-[10px] uppercase font-semibold text-[#65736A]">Median Price</span>
              <div className="text-2xl font-black text-[#105C3B] mt-0.5">62.00 ETB/kg</div>
            </div>

            {/* Lowest & Highest Price Row */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <span className="text-[10px] uppercase font-semibold text-[#65736A]">Lowest Price</span>
                <div className="font-bold text-xs text-[#17231D] mt-0.5">47.00 ETB/kg</div>
                <div className="text-[9px] text-[#65736A]">(Sep 14, 2025)</div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-[#65736A]">Highest Price</span>
                <div className="font-bold text-xs text-[#17231D] mt-0.5">85.00 ETB/kg</div>
                <div className="text-[9px] text-[#65736A]">(Jun 08, 2025)</div>
              </div>
            </div>

            {/* 3 Metric Pills */}
            <div className="grid grid-cols-3 gap-2 border-t border-[#F0F4F1] pt-3 text-center">
              <div>
                <span className="text-[9px] text-[#65736A] block">Total Reports</span>
                <span className="font-bold text-xs text-[#17231D]">12</span>
              </div>
              <div className="border-x border-[#F0F4F1]">
                <span className="text-[9px] text-[#65736A] block">Markets</span>
                <span className="font-bold text-xs text-[#17231D]">3</span>
              </div>
              <div>
                <span className="text-[9px] text-[#65736A] block">Latest Obs.</span>
                <span className="font-bold text-xs text-[#17231D]">Oct 28, 2025</span>
              </div>
            </div>

            {/* Informational Note */}
            <div className="p-3 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl flex items-start gap-2 text-[10px] text-[#65736A] leading-relaxed">
              <Info className="w-3.5 h-3.5 text-[#105C3B] shrink-0 mt-0.5" />
              <span>
                Prices are normalized to the product's canonical unit (kg). Only approved reports
                are included in the comparison.
              </span>
            </div>
          </div>

          {/* Key Insights Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold text-[#17231D] flex items-center gap-2">
              <span className="text-[#105C3B]">💡</span>
              <span>Key Insights</span>
            </h3>

            <div className="space-y-3.5 text-xs">
              {/* Insight 1: General trend */}
              <div className="flex items-start gap-2.5">
                <div className="w-6 h-6 rounded-full bg-[#E7F4EE] flex items-center justify-center text-[#105C3B] shrink-0 mt-0.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-bold text-[#17231D] block text-xs">General trend</span>
                  <p className="text-[11px] text-[#65736A] mt-0.5 leading-snug">
                    Prices have increased by <strong>12%</strong> over the last 6 months in Arba
                    Minch.
                  </p>
                </div>
              </div>

              {/* Insight 2: Best time to buy */}
              <div className="flex items-start gap-2.5">
                <div className="w-6 h-6 rounded-full bg-[#E7F4EE] flex items-center justify-center text-[#105C3B] shrink-0 mt-0.5">
                  <BarChart2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-bold text-[#17231D] block text-xs">Best time to buy</span>
                  <p className="text-[11px] text-[#65736A] mt-0.5 leading-snug">
                    Prices are usually lowest in <strong>September and October</strong>.
                  </p>
                </div>
              </div>

              {/* Insight 3: Data quality */}
              <div className="flex items-start gap-2.5">
                <div className="w-6 h-6 rounded-full bg-[#FFF4E5] flex items-center justify-center text-[#B76E00] shrink-0 mt-0.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-bold text-[#17231D] block text-xs">Data quality</span>
                  <p className="text-[11px] text-[#65736A] mt-0.5 leading-snug">
                    2 reports are pending review and 1 report was rejected. Consider the sample size
                    (12 reports) when making decisions.
                  </p>
                </div>
              </div>

              {/* Insight 4: Forecast */}
              <div className="flex items-start gap-2.5">
                <div className="w-6 h-6 rounded-full bg-[#E7F4EE] flex items-center justify-center text-[#105C3B] shrink-0 mt-0.5">
                  <Info className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-bold text-[#17231D] block text-xs">
                    Forecast (next 2 weeks)
                  </span>
                  <p className="text-[11px] text-[#65736A] mt-0.5 leading-snug">
                    The model predicts a slight increase in price (approximately 3–5%).
                  </p>
                  <button
                    onClick={() => {
                      setChartMode('forecast');
                      setActiveTab('forecast');
                    }}
                    className="text-[11px] font-semibold text-[#105C3B] hover:underline mt-1 block"
                  >
                    View forecast details →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <SubscriptionModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        title="Unlock All Historical Trajectories"
        destinationUrl={`/history?productId=${productId}`}
      />
    </div>
  );
};

export default HistoryPage;
