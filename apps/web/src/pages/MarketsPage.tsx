import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  MapPin,
  Search,
  Filter,
  Calendar,
  Tag,
  ArrowRight,
  Maximize2,
  CheckCircle2,
  Clock,
  XCircle,
  Info,
  ChevronRight,
  Store,
  Layers,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { SubscriptionModal } from '../components/common/SubscriptionModal';
import { Lock, Sparkles } from 'lucide-react';

// Comprehensive markets list matching Screenshot 1
const INITIAL_MARKETS = [
  {
    id: 'm1',
    name: 'Arba Minch Market',
    subtitle: 'Main market',
    city: 'Arba Minch',
    region: 'Gamo Gofa',
    reports: 48,
    productsCount: 8,
    latestObservation: 'Oct 28, 2025',
    status: 'Active',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    coordinates: '6.0241° N, 37.5897° E',
    image: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=400&q=80',
    description: 'Central trading center in Arba Minch connecting farmers from the Gamo highlands with urban consumers.',
  },
  {
    id: 'm2',
    name: 'Zeway Market',
    subtitle: 'Central market',
    city: 'Zeway',
    region: 'Gamo Gofa',
    reports: 32,
    productsCount: 6,
    latestObservation: 'Oct 26, 2025',
    status: 'Active',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    coordinates: '6.0310° N, 37.5620° E',
    image: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=400&q=80',
    description: 'Vibrant local community market for daily fresh vegetables, grains, and consumer household staples.',
  },
  {
    id: 'm3',
    name: 'Chencha Market',
    subtitle: 'Local market',
    city: 'Chencha',
    region: 'Gamo Gofa',
    reports: 25,
    productsCount: 5,
    latestObservation: 'Oct 24, 2025',
    status: 'Active',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    coordinates: '6.2520° N, 37.5700° E',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
    description: 'Highland agricultural market famed for organic potatoes, garlic, apples, and traditional weaving products.',
  },
  {
    id: 'm4',
    name: 'Gamo Gofa Market',
    subtitle: 'Regional market',
    city: 'Gamo Gofa',
    region: 'Gamo Gofa',
    reports: 18,
    productsCount: 6,
    latestObservation: 'Oct 22, 2025',
    status: 'Active',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    coordinates: '6.0150° N, 37.5400° E',
    image: 'https://images.unsplash.com/photo-1506484381205-f7945653044d?auto=format&fit=crop&w=400&q=80',
    description: 'Wholesale regional depot where rural farming cooperatives aggregate goods for transport.',
  },
  {
    id: 'm5',
    name: 'Dila Market',
    subtitle: 'City market',
    city: 'Dila',
    region: 'Sidama',
    reports: 12,
    productsCount: 4,
    latestObservation: 'Oct 20, 2025',
    status: 'Active',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    coordinates: '6.4083° N, 38.3083° E',
    image: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=400&q=80',
    description: 'Major regional cross-boundary market center linking coffee farmers and grain merchants.',
  },
  {
    id: 'm6',
    name: 'Hawassa Market',
    subtitle: 'Central market',
    city: 'Hawassa',
    region: 'SNNP',
    reports: 9,
    productsCount: 5,
    latestObservation: 'Oct 18, 2025',
    status: 'Active',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    coordinates: '7.0504° N, 38.4760° E',
    image: 'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?auto=format&fit=crop&w=400&q=80',
    description: 'Large commercial distribution market situated adjacent to Lake Hawassa with diverse merchandise.',
  },
  {
    id: 'm7',
    name: 'Wolayta Sodo Market',
    subtitle: 'Main market',
    city: 'Wolayta Sodo',
    region: 'SNNP',
    reports: 6,
    productsCount: 3,
    latestObservation: 'Oct 16, 2025',
    status: 'Inactive',
    statusColor: 'bg-[#F0F4F1] text-[#65736A]',
    coordinates: '6.8600° N, 37.7600° E',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80',
    description: 'Weekly bulk agricultural marketplace currently undergoing modernization and census verification.',
  },
  {
    id: 'm8',
    name: 'Addis Ababa (Merkato)',
    subtitle: 'Large market',
    city: 'Addis Ababa',
    region: 'Addis Ababa',
    reports: 4,
    productsCount: 4,
    latestObservation: 'Oct 14, 2025',
    status: 'Active',
    statusColor: 'bg-[#E7F4EE] text-[#105C3B]',
    coordinates: '9.0300° N, 38.7400° E',
    image: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=400&q=80',
    description: 'Africa’s largest open-air market serving as the national reference hub for benchmark commodities.',
  },
];

// Activity items for the right sidebar matching Screenshot 1
const RECENT_ACTIVITY = [
  {
    id: 'act-1',
    status: 'Approved',
    statusBadge: 'bg-[#E7F4EE] text-[#105C3B]',
    product: 'Tomatoes',
    price: '50 ETB/kg',
    date: 'Oct 28, 2025',
    contributor: 'user4',
  },
  {
    id: 'act-2',
    status: 'Pending',
    statusBadge: 'bg-[#FFF4E5] text-[#B76E00]',
    product: 'Onions',
    price: '35 ETB/kg',
    date: 'Oct 27, 2025',
    contributor: 'user7',
  },
  {
    id: 'act-3',
    status: 'Rejected',
    statusBadge: 'bg-[#FDE8E8] text-[#BC1C21]',
    product: 'Potatoes',
    price: '28 ETB/kg',
    date: 'Oct 24, 2025',
    contributor: 'user2',
  },
  {
    id: 'act-4',
    status: 'Approved',
    statusBadge: 'bg-[#E7F4EE] text-[#105C3B]',
    product: 'Cooking Oil',
    price: '180 ETB/L',
    date: 'Oct 24, 2025',
    contributor: 'user11',
  },
];

export const MarketsPage: React.FC = () => {
  const { hasActiveSubscription } = useAuth();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [selectedMarketId, setSelectedMarketId] = useState<string>('m1');

  // Backend markets query
  const { data: apiMarkets } = useQuery({
    queryKey: ['markets'],
    queryFn: () => api.getMarkets(),
  });

  // Filter logic
  const filteredMarkets = useMemo(() => {
    return INITIAL_MARKETS.filter((m) => {
      const matchSearch =
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.city.toLowerCase().includes(search.toLowerCase()) ||
        m.region.toLowerCase().includes(search.toLowerCase()) ||
        m.subtitle.toLowerCase().includes(search.toLowerCase());

      const matchCity = selectedCity === 'all' || m.city.toLowerCase() === selectedCity.toLowerCase();
      const matchRegion =
        selectedRegion === 'all' || m.region.toLowerCase() === selectedRegion.toLowerCase();

      return matchSearch && matchCity && matchRegion;
    });
  }, [search, selectedCity, selectedRegion]);

  // Display limited markets for free users
  const displayedMarkets = useMemo(() => {
    if (hasActiveSubscription) return filteredMarkets;
    return filteredMarkets.slice(0, 4);
  }, [filteredMarkets, hasActiveSubscription]);

  // Selected market object
  const activeMarket = useMemo(() => {
    return (
      INITIAL_MARKETS.find((m) => m.id === selectedMarketId) ||
      INITIAL_MARKETS[0]
    );
  }, [selectedMarketId]);

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCity('all');
    setSelectedRegion('all');
  };

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#105C3B] flex items-center justify-center text-white shadow-xs">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">Markets</h1>
            <p className="text-xs sm:text-sm text-[#65736A]">
              Explore markets, view recent reports and compare prices across locations.
            </p>
          </div>
        </div>

        {!hasActiveSubscription && (
          <button
            onClick={() => setShowSubscriptionModal(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Unlock All Ethiopian Markets</span>
          </button>
        )}
      </div>

      {/* Free User Subscription Notice */}
      {!hasActiveSubscription && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Sample Regional Market View (4 of 8 Markets Visible)
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Free accounts can explore sample market listings. Active subscribers unlock all regional markets, urban trading hubs, and direct price report feeds.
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

      {/* Filter Bar Strip */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-3 sm:p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          {/* Search box */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C9A90] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search markets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] placeholder:text-[#8C9A90] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            />
          </div>

          {/* City Dropdown */}
          <div>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">All Cities</option>
              <option value="Arba Minch">Arba Minch</option>
              <option value="Zeway">Zeway</option>
              <option value="Chencha">Chencha</option>
              <option value="Gamo Gofa">Gamo Gofa</option>
              <option value="Dila">Dila</option>
              <option value="Hawassa">Hawassa</option>
              <option value="Wolayta Sodo">Wolayta Sodo</option>
              <option value="Addis Ababa">Addis Ababa</option>
            </select>
          </div>

          {/* Region Dropdown */}
          <div>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">All Regions</option>
              <option value="Gamo Gofa">Gamo Gofa</option>
              <option value="Sidama">Sidama</option>
              <option value="SNNP">SNNP</option>
              <option value="Addis Ababa">Addis Ababa</option>
            </select>
          </div>

          {/* Clear Filters Button */}
          <div>
            <button
              onClick={handleClearFilters}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 bg-[#F8FAF7] hover:bg-[#EAEFEA] text-[#17231D] border border-[#E1E8E2] rounded-xl text-xs font-semibold transition-all shadow-xs"
            >
              <Filter className="w-3.5 h-3.5 text-[#65736A]" />
              <span>Clear Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area: Left Table (approx 65%), Right Sidebar Inspector (approx 35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Available Markets Table */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#F0F4F1]">
              <h2 className="text-sm font-bold text-[#17231D]">Available Markets</h2>
              <span className="text-xs text-[#65736A]">{filteredMarkets.length} markets found</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-3 px-4">Market</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Region</th>
                    <th className="py-3 px-3">Reports</th>
                    <th className="py-3 px-4">Latest Observation</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {displayedMarkets.map((m) => {
                    const isSelected = m.id === selectedMarketId;
                    return (
                      <tr
                        key={m.id}
                        onClick={() => setSelectedMarketId(m.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#E7F4EE]/50' : 'hover:bg-[#F8FAF7]'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={m.image}
                              alt={m.name}
                              className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#E1E8E2]"
                            />
                            <div>
                              <div className="font-semibold text-[#17231D]">{m.name}</div>
                              <div className="text-[10px] text-[#65736A]">{m.subtitle}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#17231D]">{m.city}</td>
                        <td className="py-3 px-4 text-[#65736A]">{m.region}</td>
                        <td className="py-3 px-3 font-semibold text-[#17231D]">{m.reports}</td>
                        <td className="py-3 px-4 text-[#65736A]">{m.latestObservation}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${m.statusColor}`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <ChevronRight className="w-4 h-4 text-[#8C9A90]" />
                        </td>
                      </tr>
                    );
                  })}

                  {/* Locked Markets for Free Users */}
                  {!hasActiveSubscription && (
                    <tr>
                      <td colSpan={7} className="p-4 bg-amber-50/50 text-center border-t border-amber-200">
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                            <Lock className="w-4 h-4 text-amber-600" />
                            <span>Additional regional markets are locked in sample preview</span>
                          </div>
                          <button
                            onClick={() => setShowSubscriptionModal(true)}
                            className="px-3 py-1.5 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            Unlock All Markets (200 ETB)
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Market Inspector & Interactive Map Preview */}
        <div className="lg:col-span-4 space-y-6">
          {/* Selected Market Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <img
                src={activeMarket.image}
                alt={activeMarket.name}
                className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E1E8E2]"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-[#17231D]">{activeMarket.name}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                    Active
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#65736A]">
                  <MapPin className="w-3.5 h-3.5 text-[#105C3B] shrink-0" />
                  <span>
                    {activeMarket.city}, {activeMarket.region}
                  </span>
                </div>
                <div className="text-[10px] text-[#8C9A90] font-mono">
                  📍 {activeMarket.coordinates}
                </div>
              </div>
            </div>

            {/* Styled Map Graphic Representation (Lake Abaya, Arba Minch, Route A7) */}
            <div className="relative rounded-xl overflow-hidden border border-[#D5E0D7] bg-[#EAF2EC] h-44 shadow-inner">
              {/* Lake Abaya water shape */}
              <div
                className="absolute right-0 top-0 bottom-0 w-1/2 bg-[#BFE0F7] rounded-l-full border-l border-[#A5D0EE]"
                title="Lake Abaya"
              >
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xs italic font-serif text-[#1E5B82] opacity-80 select-none">
                  Lake Abaya
                </div>
              </div>

              {/* Road A7 */}
              <div className="absolute left-1/4 top-0 bottom-0 w-2.5 bg-[#FAF0D6] border-x border-[#E0D0A5] -rotate-12 transform origin-top" />
              <div className="absolute left-8 top-12 bg-white/90 px-1.5 py-0.5 rounded text-[9px] font-mono text-[#65736A] border border-[#E1E8E2] shadow-2xs">
                A7
              </div>

              {/* Location Marker */}
              <div className="absolute left-[45%] top-[45%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-[#105C3B] text-white flex items-center justify-center shadow-lg border-2 border-white animate-bounce-short">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="mt-1 bg-white/95 px-2 py-0.5 rounded-md text-[10px] font-bold text-[#17231D] shadow-xs border border-[#E1E8E2]">
                  {activeMarket.name.replace(' Market', '')}
                </div>
              </div>

              {/* Expand Button */}
              <button
                className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-white text-[#17231D] rounded-lg shadow-xs border border-[#E1E8E2] transition-colors"
                title="Expand map"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#65736A]" />
              </button>
            </div>

            {/* 3 Metric Pills */}
            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-[#F0F4F1]">
              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-2.5">
                <div className="flex items-center justify-center gap-1 text-[#105C3B]">
                  <Tag className="w-3.5 h-3.5" />
                  <span className="font-bold text-xs text-[#17231D]">{activeMarket.reports}</span>
                </div>
                <div className="text-[9px] text-[#65736A] mt-0.5">Total Reports</div>
              </div>

              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-2.5">
                <div className="flex items-center justify-center gap-1 text-[#105C3B]">
                  <Store className="w-3.5 h-3.5" />
                  <span className="font-bold text-xs text-[#17231D]">{activeMarket.productsCount}</span>
                </div>
                <div className="text-[9px] text-[#65736A] mt-0.5">Products</div>
              </div>

              <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-2.5">
                <div className="flex items-center justify-center gap-1 text-[#105C3B]">
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="font-bold text-[10px] text-[#17231D] truncate">
                    {activeMarket.latestObservation.slice(0, 6)}
                  </span>
                </div>
                <div className="text-[9px] text-[#65736A] mt-0.5">Latest Obs.</div>
              </div>
            </div>

            {/* Market Hub Page Link Button */}
            <div className="pt-2">
              <Link
                to={`/markets/${activeMarket.id === 'm1' ? 'sikela-market' : activeMarket.id === 'm2' ? 'limat-market' : 'secha-market'}`}
                className="w-full py-2.5 px-3 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
              >
                <Store className="w-3.5 h-3.5 text-accent-gold" />
                <span>Open Dedicated Market Hub Landing Page</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Recent Activity Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Recent Activity</h3>
              <Link
                to="/compare"
                className="text-[11px] font-semibold text-[#105C3B] hover:underline flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-3">
              {RECENT_ACTIVITY.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between text-xs pb-2.5 border-b border-[#F0F4F1] last:border-0 last:pb-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${act.statusBadge}`}
                    >
                      {act.status}
                    </span>
                    <div>
                      <div className="font-semibold text-[#17231D] text-xs">
                        {act.product} • {act.price}
                      </div>
                      <div className="text-[10px] text-[#65736A]">
                        {act.date} • by {act.contributor}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Community Note */}
            <div className="p-3 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl flex items-start gap-2 text-[10px] text-[#65736A] leading-relaxed">
              <Info className="w-3.5 h-3.5 text-[#105C3B] shrink-0 mt-0.5" />
              <span>
                Market information is collected from community contributors and verified by
                moderators. Locations and details are illustrative until confirmed.
              </span>
            </div>
          </div>
        </div>
      </div>

      <SubscriptionModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        title="Unlock All Ethiopian Regional Markets"
        destinationUrl="/markets"
      />
    </div>
  );
};

export default MarketsPage;
