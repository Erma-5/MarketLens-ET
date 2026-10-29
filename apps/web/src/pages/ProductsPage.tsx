import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Filter,
  Scale,
  TrendingUp,
  PlusCircle,
  Tag,
  ArrowRight,
  Layers,
  Store,
} from 'lucide-react';
import { api } from '../lib/api';

// Curated demo catalog products with Ethiopian context
const DEFAULT_PRODUCTS = [
  {
    id: 'tomatoes',
    name: 'Tomatoes',
    amharicName: 'ቲማቲም (Timatim)',
    category: 'Vegetables',
    icon: '🍅',
    canonicalUnit: 'kg',
    latestMedian: '50.00 ETB',
    range: '45.00 – 62.00 ETB',
    reportsCount: 12,
    marketsCount: 5,
    description: 'Fresh locally harvested red tomatoes sold in crates or loose by weight.',
  },
  {
    id: 'onions',
    name: 'Red Onions',
    amharicName: 'ቀይ ሽንኩርት (Qey Shinkurt)',
    category: 'Vegetables',
    icon: '🧅',
    canonicalUnit: 'kg',
    latestMedian: '35.00 ETB',
    range: '32.00 – 40.00 ETB',
    reportsCount: 10,
    marketsCount: 4,
    description: 'Standard medium pungent red bulbs used as daily kitchen foundation.',
  },
  {
    id: 'potatoes',
    name: 'Potatoes',
    amharicName: 'ድንች (Dinch)',
    category: 'Vegetables',
    icon: '🥔',
    canonicalUnit: 'kg',
    latestMedian: '28.00 ETB',
    range: '25.00 – 32.00 ETB',
    reportsCount: 8,
    marketsCount: 4,
    description: 'Highland washed potatoes sold in sacks, plastic bowls (chinqet), or kg.',
  },
  {
    id: 'rice',
    name: 'Imported Rice',
    amharicName: 'ሩዝ (Ruz)',
    category: 'Grains & Pulses',
    icon: '🌾',
    canonicalUnit: 'kg',
    latestMedian: '120.00 ETB',
    range: '115.00 – 130.00 ETB',
    reportsCount: 7,
    marketsCount: 3,
    description: 'Long grain polished white rice in 25kg/50kg sacks or retailed per kilo.',
  },
  {
    id: 'cooking-oil',
    name: 'Cooking Oil',
    amharicName: 'የምግብ ዘይት (Zeyit)',
    category: 'Cooking Essentials',
    icon: '🛢️',
    canonicalUnit: 'L',
    latestMedian: '180.00 ETB',
    range: '175.00 – 195.00 ETB',
    reportsCount: 6,
    marketsCount: 4,
    description: 'Refined sunflower or palm cooking oil sold in standard 1L to 5L containers.',
  },
  {
    id: 'teff-magna',
    name: 'Magna Teff',
    amharicName: 'ማግኛ ጤፍ (Magna Teff)',
    category: 'Grains & Pulses',
    icon: '🌱',
    canonicalUnit: 'kg',
    latestMedian: '95.00 ETB',
    range: '90.00 – 105.00 ETB',
    reportsCount: 5,
    marketsCount: 3,
    description: 'Premium white highland teff for national injera preparation.',
  },
];

export const ProductsPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Backend products query
  const { data: apiProducts } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: apiCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.getCategories(),
  });

  // Filtered product items
  const filteredProducts = useMemo(() => {
    let list = DEFAULT_PRODUCTS;

    if (apiProducts && apiProducts.length > 0) {
      // Map live products into display format
      const liveList = apiProducts.map((p) => {
        const found = DEFAULT_PRODUCTS.find((d) => d.id === p.id || d.name.toLowerCase() === p.name.toLowerCase());
        return {
          id: p.id,
          name: p.name,
          amharicName: p.amharicName || found?.amharicName || '',
          category: p.category?.name || found?.category || 'General',
          icon: found?.icon || '📦',
          canonicalUnit: p.canonicalUnit?.symbol || found?.canonicalUnit || 'kg',
          latestMedian: found?.latestMedian || '50.00 ETB',
          range: found?.range || '40.00 – 60.00 ETB',
          reportsCount: found?.reportsCount || 5,
          marketsCount: found?.marketsCount || 3,
          description: p.description || found?.description || 'Tracked essential commodity.',
        };
      });
      list = liveList;
    }

    return list.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.amharicName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCategory =
        selectedCategory === 'all' ||
        item.category.toLowerCase().includes(selectedCategory.toLowerCase());
      return matchSearch && matchCategory;
    });
  }, [apiProducts, searchTerm, selectedCategory]);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">
            Tracked Commodities & Products
          </h1>
          <p className="text-xs sm:text-sm text-[#65736A] mt-0.5">
            Explore daily food staples and household essentials tracked across local Ethiopian markets.
          </p>
        </div>

        <Link
          to="/submit"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-semibold shadow-xs transition-all touch-target w-fit"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Submit Observed Price</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search box */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-[#8C9A90] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search products by English or Amharic name (e.g. Tomatoes, ሩዝ, ሽንኩርት)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] placeholder:text-[#8C9A90] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            />
          </div>

          {/* Category Dropdown */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
            >
              <option value="all">All Categories</option>
              <option value="vegetables">Vegetables</option>
              <option value="grains">Grains & Pulses</option>
              <option value="essentials">Cooking Essentials</option>
              {apiCategories?.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            className="bg-white border border-[#E1E8E2] rounded-2xl p-5 shadow-xs hover:shadow-card hover:border-[#105C3B]/30 transition-all flex flex-col justify-between space-y-4"
          >
            {/* Top row */}
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#F8FAF7] border border-[#E1E8E2] flex items-center justify-center text-2xl shadow-2xs">
                    {product.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#17231D]">{product.name}</h3>
                    <div className="text-[11px] text-[#65736A]">{product.amharicName}</div>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                  {product.category}
                </span>
              </div>

              <p className="text-xs text-[#65736A] leading-relaxed">{product.description}</p>
            </div>

            {/* Metrics Box */}
            <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] uppercase font-semibold text-[#65736A]">
                  Latest Median
                </span>
                <span className="text-base font-black text-[#105C3B]">
                  {product.latestMedian}{' '}
                  <span className="text-[10px] font-normal text-[#65736A]">
                    /{product.canonicalUnit}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-[#65736A] pt-2 border-t border-[#E1E8E2]">
                <span>Typical Range:</span>
                <span className="font-medium text-[#17231D]">{product.range}</span>
              </div>

              <div className="flex items-center justify-between text-xs text-[#65736A] pt-1">
                <span className="flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-[#8C9A90]" />
                  <span>{product.marketsCount} active markets</span>
                </span>
                <span className="font-medium text-[#105C3B]">
                  {product.reportsCount} reports
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#F0F4F1]">
              <Link
                to={`/compare?productId=${product.id}`}
                className="py-2 px-3 bg-[#E7F4EE] hover:bg-[#D5EFE3] text-[#105C3B] rounded-xl text-xs font-semibold text-center transition-all flex items-center justify-center gap-1.5"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Compare</span>
              </Link>
              <Link
                to={`/history?productId=${product.id}`}
                className="py-2 px-3 bg-[#F8FAF7] hover:bg-[#EAEFEA] text-[#17231D] border border-[#E1E8E2] rounded-xl text-xs font-semibold text-center transition-all flex items-center justify-center gap-1.5"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>History</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductsPage;
