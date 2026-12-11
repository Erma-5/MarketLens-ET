import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  MapPin,
  Store,
  Tag,
  TrendingDown,
  Sparkles,
  Award,
  CheckCircle2,
  Phone,
  ArrowRight,
  ShieldCheck,
  Send,
  Building,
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

export const MarketHubPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  // Expansion Lead Form State
  const [vendorName, setVendorName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [category, setCategory] = useState('Fresh Produce');
  const [leadCity, setLeadCity] = useState('Hawassa');
  const [leadSuccess, setLeadSuccess] = useState<string | null>(null);

  const { data: hubData, isLoading, error } = useQuery({
    queryKey: ['marketHub', slug],
    queryFn: () => api.getMarketHub(slug || 'sikela-market'),
    enabled: !!slug,
  });

  const expansionLeadMutation = useMutation({
    mutationFn: (body: any) => api.createExpansionLead(body),
    onSuccess: () => {
      setLeadSuccess('Thank you! Your vendor profile has been recorded for early access in this market.');
      setVendorName('');
      setPhoneNumber('');
    },
  });

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName || !phoneNumber) return;
    expansionLeadMutation.mutate({
      city: leadCity,
      vendorName,
      phoneNumber,
      category,
      notes: `Early registration from Market Hub ${hubData?.market?.name || slug}`,
    });
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center text-[#65736A]">
        <div className="w-8 h-8 border-2 border-[#105C3B] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs">Loading Market Hub Intelligence...</p>
      </div>
    );
  }

  if (error || !hubData) {
    return (
      <div className="py-16 text-center max-w-md mx-auto space-y-3">
        <Store className="w-12 h-12 text-[#8C9A90] mx-auto opacity-50" />
        <h2 className="text-base font-bold text-[#17231D]">Market Hub Not Found</h2>
        <p className="text-xs text-[#65736A]">
          We could not load information for this market. Explore our other regional trading hubs.
        </p>
        <Link
          to="/markets"
          className="inline-block px-4 py-2 rounded-xl bg-[#105C3B] text-white text-xs font-bold"
        >
          View All Markets
        </Link>
      </div>
    );
  }

  const { market, verifiedVendorsCount, cheapestProducts, marketPulse } = hubData;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#105C3B] to-[#178354] rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-sm">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-semibold">
            <MapPin className="w-3.5 h-3.5 text-accent-gold" />
            <span>{market.city}, {market.region}</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black tracking-tight">{market.name}</h1>
          <p className="text-xs md:text-sm text-emerald-50 leading-relaxed">
            {market.description || 'Major bustling physical trading center in Ethiopia connecting regional farmers and verified local stalls.'}
          </p>

          {/* Quick Metrics */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="bg-black/20 rounded-2xl px-4 py-2 border border-white/10">
              <span className="text-[10px] text-emerald-200 block">Verified Stall Merchants</span>
              <span className="text-lg font-black">{verifiedVendorsCount} Stalls</span>
            </div>
            <div className="bg-black/20 rounded-2xl px-4 py-2 border border-white/10">
              <span className="text-[10px] text-emerald-200 block">Active Price Benchmarks</span>
              <span className="text-lg font-black">{market._count?.priceReports || 8}+ Records</span>
            </div>
            <div className="bg-black/20 rounded-2xl px-4 py-2 border border-white/10">
              <span className="text-[10px] text-emerald-200 block">Market Pulse Index</span>
              <span className="text-lg font-black">{marketPulse?.currentScore || 185} ETB</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Cheapest Products & Market Pulse Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Top 5 Cheapest Products */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#105C3B]" />
                  <span>Top 5 Lowest Priced Products at {market.name}</span>
                </h2>
                <p className="text-[11px] text-[#65736A] mt-0.5">
                  Verified best retail deals currently advertised by physical stalls in this market.
                </p>
              </div>
              <Link
                to={`/marketplace?marketId=${market.id}`}
                className="text-xs font-bold text-[#105C3B] hover:underline"
              >
                Browse All &rarr;
              </Link>
            </div>

            <div className="divide-y divide-[#F0F4F1]">
              {cheapestProducts && cheapestProducts.length > 0 ? (
                cheapestProducts.map((p: any, idx: number) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#105C3B] font-bold text-xs flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div>
                        <h3 className="text-xs font-bold text-[#17231D]">{p.productName}</h3>
                        <p className="text-[11px] text-[#65736A]">
                          Stall: <span className="font-semibold text-[#17231D]">{p.shopName}</span> &bull; {p.vendorName}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-black text-[#105C3B]">
                        {p.price} ETB
                      </span>
                      <span className="text-[10px] text-[#65736A] block">per {p.unit}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#65736A] py-6 text-center">
                  No products currently advertised in this market.
                </p>
              )}
            </div>
          </div>

          {/* Market Pulse Index Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-[#105C3B]" />
                  <span>Market Pulse & Price Volatility (7-Day Trend)</span>
                </h2>
                <p className="text-[11px] text-[#65736A] mt-0.5">
                  Macro index of commodity movements inside {market.name}.
                </p>
              </div>
              <span className="text-xs font-black text-[#105C3B]">
                {marketPulse?.currentScore} ETB Benchmark
              </span>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={marketPulse?.data || []}>
                  <defs>
                    <linearGradient id="hubGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#105C3B" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#105C3B" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#65736A' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#65736A' }} axisLine={false} tickLine={false} domain={['dataMin - 5', 'dataMax + 5']} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#17231D', borderRadius: '12px', color: '#fff', fontSize: '11px', border: 'none' }}
                    formatter={(val: any) => [`${val} ETB`, 'Basket Index']}
                  />
                  <Area type="monotone" dataKey="basketIndex" stroke="#105C3B" strokeWidth={2.5} fill="url(#hubGradient)" dot={{ r: 3, fill: '#105C3B' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Col: Vendor Expansion Early Access Registration */}
        <div className="space-y-6">
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Building className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#17231D]">Are you a Vendor here?</h3>
                <p className="text-[10px] text-[#65736A]">Register your shop for early access and zero commission.</p>
              </div>
            </div>

            {leadSuccess ? (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-[#105C3B] font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{leadSuccess}</span>
              </div>
            ) : (
              <form onSubmit={handleLeadSubmit} className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-[#17231D] block mb-1">Target City / Market</label>
                  <select
                    value={leadCity}
                    onChange={(e) => setLeadCity(e.target.value)}
                    className="w-full p-2 rounded-xl border border-[#E1E8E2] text-xs bg-white"
                  >
                    <option value="Hawassa">Hawassa (Piazza / Tabor Market)</option>
                    <option value="Addis Ababa">Addis Ababa (Merkato / Shola)</option>
                    <option value="Bahir Dar">Bahir Dar (Main Market)</option>
                    <option value="Arba Minch">Arba Minch (Sikela / Limat)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#17231D] block mb-1">Shop / Business Name *</label>
                  <input
                    type="text"
                    required
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="e.g. Solomon Fresh Grains"
                    className="w-full p-2 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#17231D] block mb-1">Phone Number (Ethio Telecom / Telebirr) *</label>
                  <input
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="0911..."
                    className="w-full p-2 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#17231D] block mb-1">Main Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2 rounded-xl border border-[#E1E8E2] text-xs bg-white"
                  >
                    <option value="Fresh Produce">Fresh Produce & Vegetables</option>
                    <option value="Grains & Staples">Grains & Teff</option>
                    <option value="Clothing & Fashion">Clothing & Footwear</option>
                    <option value="Electronics & Hardware">Electronics & Tools</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={expansionLeadMutation.isPending}
                  className="w-full py-2.5 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {expansionLeadMutation.isPending ? 'Registering...' : 'Register for Early Access'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
