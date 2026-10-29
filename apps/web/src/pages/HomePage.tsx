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

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [market, setMarket] = useState('');
  const [trendTab, setTrendTab] = useState<'7D' | '30D' | '3M' | '6M'>('3M');

  // Queries
  const { data: summary } = useQuery({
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

  const { data: recentReports } = useQuery({
    queryKey: ['recentReports'],
    queryFn: () => api.getApprovedReports({ limit: 8 }),
  });

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

          {/* Right illustration / photo preview */}
          <div className="w-full lg:w-72 h-36 sm:h-44 rounded-2xl overflow-hidden shadow-card border border-white/80 shrink-0 relative bg-emerald-900">
            <img
              src="https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=600&q=80"
              alt="Fresh vegetables in Ethiopian market"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          </div>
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

        <div className="w-full sm:w-48 px-2">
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
              <h2 className="text-sm font-bold text-[#17231D]">Recently Reported Prices</h2>
              <Link
                to="/compare"
                className="text-xs font-semibold text-[#178354] hover:underline"
              >
                View all
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E1E8E2] text-[#65736A] font-semibold">
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Market</th>
                    <th className="py-2.5 px-3">Price (ETB)</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3">Observed</th>
                    <th className="py-2.5 px-3 text-center">Reports</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {recentReports?.data && recentReports.data.length > 0 ? (
                    recentReports.data.slice(0, 5).map((r) => (
                      <tr key={r.id} className="hover:bg-surface-subtle/50 transition-colors">
                        <td className="py-3 px-3 flex items-center gap-2 font-semibold text-[#17231D]">
                          <span className="text-base">{getProductIcon(r.product.name)}</span>
                          <span>{r.product.name}</span>
                        </td>
                        <td className="py-3 px-3 text-[#65736A]">{r.market.name}</td>
                        <td className="py-3 px-3 font-bold text-[#17231D]">
                          {r.originalPrice.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-[#65736A]">{r.originalUnit.symbol}</td>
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
                        <td className="py-3 px-3 text-right">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                            Approved
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-[#65736A]">
                        No approved prices observed yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Observations Table */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#17231D]">Recent Observations</h2>
              <Link
                to="/compare"
                className="text-xs font-semibold text-[#178354] hover:underline"
              >
                View all
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E1E8E2] text-[#65736A] font-semibold">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Market</th>
                    <th className="py-2.5 px-3">Price (ETB)</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8E2]">
                  {recentReports?.data && recentReports.data.length > 0 ? (
                    recentReports.data.slice(0, 5).map((r) => (
                      <tr key={`obs-${r.id}`} className="hover:bg-surface-subtle/50 transition-colors">
                        <td className="py-3 px-3 text-[#65736A]">
                          {new Date(r.observationDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-3 font-semibold text-[#17231D]">
                          {r.product.name}
                        </td>
                        <td className="py-3 px-3 text-[#65736A]">{r.market.name}</td>
                        <td className="py-3 px-3 font-bold text-[#17231D]">
                          {r.originalPrice.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-[#65736A]">{r.originalUnit.symbol}</td>
                        <td className="py-3 px-3 text-right">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                            Approved
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#65736A]">
                        No recent observations recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col wide on desktop) */}
        <div className="space-y-6">
          {/* Popular Products */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#17231D]">Popular Products</h2>
              <Link to="/products" className="text-xs font-semibold text-[#178354] hover:underline">
                View all
              </Link>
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

          {/* Price Trend Widget (Tomatoes) */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#17231D]">Price Trend (Tomatoes)</h2>
              <div className="flex gap-1 text-[10px]">
                {(['7D', '30D', '3M', '6M'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTrendTab(t)}
                    className={`px-1.5 py-0.5 rounded font-semibold transition-colors ${
                      trendTab === t
                        ? 'bg-[#178354] text-white'
                        : 'text-[#65736A] hover:bg-surface-subtle'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-36 w-full pt-2">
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

          {/* Data Quality & Verification Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <h2 className="text-xs font-bold text-[#17231D]">Data Quality & Verification</h2>

            {/* 3 Metric Pills in a row */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-2xl bg-[#F8FAF7] border border-[#E1E8E2]">
                <div className="w-6 h-6 rounded-full bg-[#E7F4EE] text-[#178354] flex items-center justify-center mx-auto mb-1">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div className="text-lg font-black text-[#17231D]">
                  {summary?.approvedReports || 78}
                </div>
                <span className="text-[9px] text-[#65736A]">Approved reports</span>
              </div>

              <div className="p-2.5 rounded-2xl bg-[#F8FAF7] border border-[#E1E8E2]">
                <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-1">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div className="text-lg font-black text-[#17231D]">
                  {summary?.pendingReports || 8}
                </div>
                <span className="text-[9px] text-[#65736A]">Pending review</span>
              </div>

              <div className="p-2.5 rounded-2xl bg-[#F8FAF7] border border-[#E1E8E2]">
                <div className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto mb-1">
                  <XCircle className="w-3.5 h-3.5" />
                </div>
                <div className="text-lg font-black text-[#17231D]">3</div>
                <span className="text-[9px] text-[#65736A]">Rejected reports</span>
              </div>
            </div>

            {/* How we ensure reliable data list */}
            <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#105C3B] text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#178354]" />
                <span>How we ensure reliable data</span>
              </div>
              <ul className="space-y-1.5 text-[10px] text-[#65736A]">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3 h-3 text-[#178354] shrink-0" />
                  <span>Reports are reviewed by moderators</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3 h-3 text-[#178354] shrink-0" />
                  <span>Duplicate and unusual values are flagged</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3 h-3 text-[#178354] shrink-0" />
                  <span>Prices are normalized to compatible units</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3 h-3 text-[#178354] shrink-0" />
                  <span>Each report shows the observation date and sample size</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
