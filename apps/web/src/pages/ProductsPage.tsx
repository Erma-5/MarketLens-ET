import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Package,
  Layers,
  Search,
  Filter,
  Plus,
  Eye,
  Edit2,
  MoreVertical,
  CheckCircle2,
  Info,
  Calendar,
  Store,
  ArrowRight,
  TrendingUp,
  Tag,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { api } from '../lib/api';
import { Modal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';
import { SubscriptionModal } from '../components/common/SubscriptionModal';
import { Lock } from 'lucide-react';

// Rich Products dataset matching Screenshots 3, 4, and 5
const PRODUCTS_DATA = [
  {
    id: 'p-1',
    name: 'Tomatoes',
    subtitle: 'Fresh tomatoes',
    category: 'Vegetables',
    icon: '🍅',
    canonicalUnit: 'kg',
    unitName: 'kilogram',
    reports: 86,
    marketsCount: 12,
    lastReport: 'Oct 28, 2025',
    status: 'Active',
    description: 'Fresh tomatoes, usually sold loose by weight in Ethiopian markets.',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '50.00 ETB/kg', market: 'Arba Minch Market', date: 'Oct 28, 2025', status: 'Approved' },
      { price: '55.00 ETB/kg', market: 'Zeway Market', date: 'Oct 27, 2025', status: 'Pending' },
      { price: '62.00 ETB/kg', market: 'Chencha Market', date: 'Oct 24, 2025', status: 'Approved' },
    ],
  },
  {
    id: 'p-2',
    name: 'Onions',
    subtitle: 'Red onions',
    category: 'Vegetables',
    icon: '🧅',
    canonicalUnit: 'kg',
    unitName: 'kilogram',
    reports: 64,
    marketsCount: 10,
    lastReport: 'Oct 27, 2025',
    status: 'Active',
    description: 'Medium pungent purple-red bulbs used as daily culinary foundation.',
    image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '35.00 ETB/kg', market: 'Arba Minch Market', date: 'Oct 27, 2025', status: 'Approved' },
      { price: '38.00 ETB/kg', market: 'Zeway Market', date: 'Oct 26, 2025', status: 'Approved' },
    ],
  },
  {
    id: 'p-3',
    name: 'Potatoes',
    subtitle: 'Irish potatoes',
    category: 'Vegetables',
    icon: '🥔',
    canonicalUnit: 'kg',
    unitName: 'kilogram',
    reports: 58,
    marketsCount: 8,
    lastReport: 'Oct 24, 2025',
    status: 'Active',
    description: 'Highland washed potatoes sold loose or measured by plastic chinqet bowls.',
    image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '28.00 ETB/kg', market: 'Arba Minch Market', date: 'Oct 24, 2025', status: 'Approved' },
      { price: '26.00 ETB/kg', market: 'Chencha Market', date: 'Oct 22, 2025', status: 'Approved' },
    ],
  },
  {
    id: 'p-4',
    name: 'Basmati Rice',
    subtitle: 'Imported rice',
    category: 'Grains & Cereals',
    icon: '🌾',
    canonicalUnit: 'kg',
    unitName: 'kilogram',
    reports: 42,
    marketsCount: 9,
    lastReport: 'Oct 25, 2025',
    status: 'Active',
    description: 'Polished white long-grain imported rice sold per kilogram or in 25kg bags.',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '120.00 ETB/kg', market: 'Arba Minch Market', date: 'Oct 25, 2025', status: 'Approved' },
    ],
  },
  {
    id: 'p-5',
    name: 'Wheat Flour',
    subtitle: 'All-purpose flour',
    category: 'Grains & Cereals',
    icon: '🌾',
    canonicalUnit: 'kg',
    unitName: 'kilogram',
    reports: 38,
    marketsCount: 5,
    lastReport: 'Oct 23, 2025',
    status: 'Active',
    description: 'Milled white flour used for bread, pastries, and household preparation.',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '65.00 ETB/kg', market: 'Arba Minch Market', date: 'Oct 23, 2025', status: 'Approved' },
    ],
  },
  {
    id: 'p-6',
    name: 'Cooking Oil',
    subtitle: 'Vegetable oil',
    category: 'Oils & Fats',
    icon: '🛢️',
    canonicalUnit: 'L',
    unitName: 'litre',
    reports: 36,
    marketsCount: 7,
    lastReport: 'Oct 27, 2025',
    status: 'Active',
    description: 'Refined sunflower or palm cooking oil sold in sealed containers.',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '180.00 ETB/L', market: 'Arba Minch Market', date: 'Oct 27, 2025', status: 'Approved' },
    ],
  },
  {
    id: 'p-7',
    name: 'White Sugar',
    subtitle: 'Granulated sugar',
    category: 'Other',
    icon: '🍚',
    canonicalUnit: 'kg',
    unitName: 'kilogram',
    reports: 28,
    marketsCount: 6,
    lastReport: 'Oct 22, 2025',
    status: 'Active',
    description: 'Pure cane granulated white sugar measured per kg or 50kg sacks.',
    image: 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '95.00 ETB/kg', market: 'Arba Minch Market', date: 'Oct 22, 2025', status: 'Approved' },
    ],
  },
  {
    id: 'p-8',
    name: 'Instant Noodles',
    subtitle: 'Pack of 5',
    category: 'Other',
    icon: '🍜',
    canonicalUnit: 'pack',
    unitName: 'package',
    reports: 25,
    marketsCount: 5,
    lastReport: 'Oct 20, 2025',
    status: 'Active',
    description: 'Pre-cooked seasoned noodles in multi-pack shrink wrap.',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=80',
    recentReports: [
      { price: '150.00 ETB/pack', market: 'Arba Minch Market', date: 'Oct 20, 2025', status: 'Approved' },
    ],
  },
];

// Product categories matching Screenshot 4 & 5
const CATEGORIES_DATA = [
  { id: 'cat-1', name: 'Vegetables', slug: 'vegetables', description: 'Fresh vegetables and leafy greens', productsCount: 8, status: 'Active', icon: '🥬', percent: '28%' },
  { id: 'cat-2', name: 'Grains & Cereals', slug: 'grains-cereals', description: 'Grains, cereals and pulses', productsCount: 6, status: 'Active', icon: '🌾', percent: '21%' },
  { id: 'cat-3', name: 'Oils & Fats', slug: 'oils-fats', description: 'Cooking oils and edible fats', productsCount: 5, status: 'Active', icon: '🛢️', percent: '18%' },
  { id: 'cat-4', name: 'Legumes & Pulses', slug: 'legumes-pulses', description: 'Lentils, chickpeas, faba beans', productsCount: 4, status: 'Active', icon: '🫘', percent: '14%' },
  { id: 'cat-5', name: 'Dairy & Eggs', slug: 'dairy-eggs', description: 'Fresh milk, butter and poultry eggs', productsCount: 3, status: 'Active', icon: '🥚', percent: '11%' },
  { id: 'cat-6', name: 'Other', slug: 'other', description: 'Other food and household items', productsCount: 2, status: 'Active', icon: '📦', percent: '7%' },
];

const CATEGORY_COLORS = ['#105C3B', '#F59E0B', '#EF4444', '#9333EA', '#0EA5E9', '#6B7280'];

const UNITS_DATA = [
  { id: 'u-1', name: 'Kilogram', symbol: 'kg', dimension: 'Mass', scaleFactor: '1.0', description: 'Base metric mass unit', status: 'Active' },
  { id: 'u-2', name: 'Quintal (100kg)', symbol: 'q', dimension: 'Mass', scaleFactor: '100.0', description: 'Commercial wholesale sack', status: 'Active' },
  { id: 'u-3', name: 'Chinqet (Bowl)', symbol: 'chinqet', dimension: 'Mass', scaleFactor: '2.5', description: 'Traditional wooden or plastic dry measure bowl', status: 'Active' },
  { id: 'u-4', name: 'Litre', symbol: 'L', dimension: 'Volume', scaleFactor: '1.0', description: 'Base liquid volume unit', status: 'Active' },
  { id: 'u-5', name: 'Pack', symbol: 'pack', dimension: 'Count', scaleFactor: '1.0', description: 'Pre-packaged retail unit', status: 'Active' },
];

const TOP_PRODUCTS_RANKED = [
  { name: 'Tomatoes', reports: 48, icon: '🍅', percent: 100 },
  { name: 'Rice', reports: 41, icon: '🌾', percent: 85 },
  { name: 'Onions', reports: 35, icon: '🧅', percent: 72 },
  { name: 'Potatoes', reports: 28, icon: '🥔', percent: 58 },
  { name: 'Cooking Oil', reports: 22, icon: '🛢️', percent: 45 },
];

export const ProductsPage: React.FC = () => {
  const { hasActiveSubscription } = useAuth();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'products' | 'categories' | 'units'>('products');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedProductId, setSelectedProductId] = useState<string>('p-1');
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);

  // New product form state
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('Vegetables');
  const [newProductUnit, setNewProductUnit] = useState('kg');

  // Backend queries
  const { data: apiProducts } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: apiCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.getCategories(),
  });

  // Filter products
  const filteredProducts = useMemo(() => {
    return PRODUCTS_DATA.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.subtitle.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase());
      const matchCat =
        selectedCategory === 'all' ||
        p.category.toLowerCase().includes(selectedCategory.toLowerCase());
      const matchStat =
        selectedStatus === 'all' || p.status.toLowerCase() === selectedStatus.toLowerCase();
      return matchSearch && matchCat && matchStat;
    });
  }, [search, selectedCategory, selectedStatus]);

  // Free plan gets first 4 sample products; subscribers get all
  const displayedProducts = useMemo(() => {
    if (hasActiveSubscription) return filteredProducts;
    return filteredProducts.slice(0, 4);
  }, [filteredProducts, hasActiveSubscription]);

  // Active selected product
  const activeProduct = useMemo(() => {
    return PRODUCTS_DATA.find((p) => p.id === selectedProductId) || PRODUCTS_DATA[0];
  }, [selectedProductId]);

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedStatus('all');
  };

  const donutChartData = useMemo(() => {
    return CATEGORIES_DATA.map((c, i) => ({
      name: c.name,
      value: c.productsCount,
      color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
      percent: c.percent,
    }));
  }, []);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#105C3B] flex items-center justify-center text-white shadow-xs">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">
              Products & Categories
            </h1>
            <p className="text-xs sm:text-sm text-[#65736A]">
              Explore products, explore categories, and view price report coverage.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsAddProductOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-semibold shadow-xs transition-all w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Free User Subscription Notice */}
      {!hasActiveSubscription && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Sample Product Catalog (4 of 32 Products Visible)
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Free accounts can explore sample commodities. Subscribe to unlock the complete Ethiopian agricultural and food commodities catalog with live regional pricing.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowSubscriptionModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold whitespace-nowrap self-start sm:self-auto transition-colors cursor-pointer"
          >
            Unlock All Products
          </button>
        </div>
      )}

      {/* Top 4 KPI Metrics Row (Screenshot 3 & 5) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Product Categories */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-[#17231D]">8</div>
            <div className="text-[11px] font-semibold text-[#17231D]">Product Categories</div>
            <div className="text-[10px] text-[#65736A]">Staples, vegetables, oil, etc.</div>
          </div>
        </div>

        {/* Total Products */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-[#17231D]">32</div>
            <div className="text-[11px] font-semibold text-[#17231D]">Total Products</div>
            <div className="text-[10px] text-[#65736A]">Active products in database</div>
          </div>
        </div>

        {/* Price Reports */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-[#17231D]">412</div>
            <div className="text-[11px] font-semibold text-[#17231D]">Price Reports</div>
            <div className="text-[10px] text-[#65736A]">Approved reports</div>
          </div>
        </div>

        {/* Markets Coverage */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FFF8E7] text-[#B76E00] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-[#17231D]">4</div>
            <div className="text-[11px] font-semibold text-[#17231D]">Markets</div>
            <div className="text-[10px] text-[#65736A]">With product data</div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation Strip (Image 4) */}
      <div className="flex items-center gap-2 border-b border-[#E1E8E2] pb-1">
        <button
          onClick={() => setActiveTab('products')}
          className={`px-4 py-2 text-xs font-semibold rounded-t-xl transition-all ${
            activeTab === 'products'
              ? 'bg-white text-[#105C3B] border-t-2 border-[#105C3B] shadow-xs'
              : 'text-[#65736A] hover:text-[#17231D]'
          }`}
        >
          Products
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 text-xs font-semibold rounded-t-xl transition-all ${
            activeTab === 'categories'
              ? 'bg-white text-[#105C3B] border-t-2 border-[#105C3B] shadow-xs'
              : 'text-[#65736A] hover:text-[#17231D]'
          }`}
        >
          Categories
        </button>
        <button
          onClick={() => setActiveTab('units')}
          className={`px-4 py-2 text-xs font-semibold rounded-t-xl transition-all ${
            activeTab === 'units'
              ? 'bg-white text-[#105C3B] border-t-2 border-[#105C3B] shadow-xs'
              : 'text-[#65736A] hover:text-[#17231D]'
          }`}
        >
          Units
        </button>
      </div>

      {/* TAB 1: PRODUCTS VIEW */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Horizontal Category Cards Bar (Screenshot 4) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {CATEGORIES_DATA.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.name)}
                className={`bg-white border rounded-2xl p-3 text-left transition-all hover:border-[#105C3B] shadow-xs ${
                  selectedCategory === cat.name ? 'border-[#105C3B] ring-1 ring-[#105C3B]' : 'border-[#E1E8E2]'
                }`}
              >
                <div className="text-xl">{cat.icon}</div>
                <div className="font-bold text-xs text-[#17231D] mt-2 truncate">{cat.name}</div>
                <div className="text-[10px] text-[#65736A]">{cat.productsCount} products</div>
              </button>
            ))}
          </div>

          {/* Filter Bar Strip */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-3 sm:p-4 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
              {/* Search box */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C9A90] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search products (e.g., tomatoes, rice...)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] placeholder:text-[#8C9A90] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
                />
              </div>

              {/* Category dropdown */}
              <div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
                >
                  <option value="all">All Categories</option>
                  <option value="Vegetables">Vegetables</option>
                  <option value="Grains & Cereals">Grains & Cereals</option>
                  <option value="Oils & Fats">Oils & Fats</option>
                  <option value="Legumes & Pulses">Legumes & Pulses</option>
                  <option value="Dairy & Eggs">Dairy & Eggs</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Status dropdown */}
              <div>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#17231D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105C3B]/20"
                >
                  <option value="all">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* Clear filters */}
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

          {/* Main Grid: Left Products Table (approx 68%), Right Inspector + Category Overview (approx 32%) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Products Table */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#F0F4F1]">
                  <div>
                    <h3 className="text-sm font-bold text-[#17231D]">Products</h3>
                    <p className="text-xs text-[#65736A]">Showing 1-8 of 28 products</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-3">Category</th>
                        <th className="py-3 px-3">Canonical Unit</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-4">Report Coverage</th>
                        <th className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F4F1]">
                      {displayedProducts.map((p) => {
                        const isSelected = p.id === selectedProductId;
                        return (
                          <tr
                            key={p.id}
                            onClick={() => setSelectedProductId(p.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#E7F4EE]/50' : 'hover:bg-[#F8FAF7]'
                            }`}
                          >
                            <td className="py-3 px-4 font-semibold text-[#17231D]">
                              <div className="flex items-center gap-2.5">
                                <span className="text-xl">{p.icon}</span>
                                <div>
                                  <div className="font-bold text-[#17231D]">{p.name}</div>
                                  <div className="text-[10px] text-[#65736A]">{p.subtitle}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                                {p.category}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-[#17231D] font-mono">
                              <span className="inline-flex items-center gap-1">
                                <Tag className="w-3 h-3 text-[#105C3B]" />
                                <span>{p.canonicalUnit}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                                {p.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-[#17231D]">
                              <div className="space-y-1">
                                <div className="text-[11px] font-medium">
                                  {p.marketsCount} markets ({p.reports} reports)
                                </div>
                                <div className="w-24 bg-[#E1E8E2] h-1.5 rounded-full overflow-hidden">
                                  <div
                                    className="bg-[#105C3B] h-full rounded-full"
                                    style={{ width: `${Math.min((p.reports / 86) * 100, 100)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <Link
                                  to={`/compare?productId=${p.name.toLowerCase()}`}
                                  className="px-2.5 py-1 rounded-lg bg-[#F8FAF7] hover:bg-[#EAEFEA] border border-[#E1E8E2] text-xs font-semibold text-[#17231D] transition-colors"
                                >
                                  View
                                </Link>
                                <button className="p-1 text-[#8C9A90] hover:text-[#17231D]">
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {/* Locked Products Prompt for Free Users */}
                      {!hasActiveSubscription && (
                        <tr>
                          <td colSpan={6} className="p-4 bg-amber-50/50 text-center border-t border-amber-200">
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                                <Lock className="w-4 h-4 text-amber-600" />
                                <span>28 more commodities are locked in your preview</span>
                              </div>
                              <button
                                onClick={() => setShowSubscriptionModal(true)}
                                className="px-3 py-1.5 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                Unlock All Products (200 ETB)
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="p-3 sm:p-4 bg-[#FAFBF9] border-t border-[#E1E8E2] flex items-center justify-between text-xs text-[#65736A]">
                  <div>Rows per page: 8</div>
                  <div className="flex items-center gap-1.5">
                    <button className="p-1 rounded-lg border border-[#E1E8E2] bg-white text-[#17231D] disabled:opacity-40">
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button className="w-7 h-7 rounded-lg text-xs font-semibold bg-[#105C3B] text-white shadow-xs">
                      1
                    </button>
                    <button className="w-7 h-7 rounded-lg text-xs font-semibold bg-white border border-[#E1E8E2] text-[#17231D]">
                      2
                    </button>
                    <button className="w-7 h-7 rounded-lg text-xs font-semibold bg-white border border-[#E1E8E2] text-[#17231D]">
                      3
                    </button>
                    <button className="w-7 h-7 rounded-lg text-xs font-semibold bg-white border border-[#E1E8E2] text-[#17231D]">
                      4
                    </button>
                    <button className="p-1 rounded-lg border border-[#E1E8E2] bg-white text-[#17231D]">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Selected Product Inspector Card & Category Overview (Image 3 & 4) */}
            <div className="lg:col-span-4 space-y-6">
              {/* Selected Product Inspector (Image 3) */}
              <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex items-start gap-3">
                  <img
                    src={activeProduct.image}
                    alt={activeProduct.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E1E8E2]"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-[#17231D]">{activeProduct.name}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                        Active
                      </span>
                    </div>
                    <p className="text-xs text-[#65736A] leading-snug">{activeProduct.subtitle}</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs pt-1 border-t border-[#F0F4F1]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#65736A]">Category:</span>
                    <span className="font-semibold text-[#17231D]">{activeProduct.category}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#65736A]">Canonical Unit:</span>
                    <span className="font-semibold text-[#17231D]">
                      {activeProduct.canonicalUnit} ({activeProduct.unitName})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#65736A] block text-[10px] uppercase font-semibold">
                      Description:
                    </span>
                    <p className="text-[11px] text-[#17231D] mt-0.5 leading-relaxed">
                      {activeProduct.description}
                    </p>
                  </div>
                </div>

                {/* Normalization Note */}
                <div className="p-2.5 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl flex items-start gap-2 text-[10px] text-[#65736A] leading-relaxed">
                  <Info className="w-3.5 h-3.5 text-[#105C3B] shrink-0 mt-0.5" />
                  <span>
                    Prices are normalized to the canonical unit ({activeProduct.canonicalUnit}). Only
                    approved reports are used in public comparisons.
                  </span>
                </div>

                {/* Recent Price Reports */}
                <div className="space-y-2 pt-2 border-t border-[#F0F4F1]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#17231D]">Recent Price Reports</span>
                    <Link
                      to={`/compare?productId=${activeProduct.name.toLowerCase()}`}
                      className="text-[10px] font-semibold text-[#105C3B] hover:underline"
                    >
                      View all →
                    </Link>
                  </div>

                  <div className="space-y-1.5">
                    {activeProduct.recentReports.map((r, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 bg-[#F8FAF7] rounded-xl text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#17231D]">{r.price}</div>
                          <div className="text-[10px] text-[#65736A]">{r.market}</div>
                        </div>
                        <div className="text-right">
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[9px] font-semibold ${
                              r.status === 'Approved'
                                ? 'bg-[#E7F4EE] text-[#105C3B]'
                                : 'bg-[#FFF4E5] text-[#B76E00]'
                            }`}
                          >
                            {r.status}
                          </span>
                          <div className="text-[9px] text-[#8C9A90] mt-0.5">{r.date}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Overview Donut (Image 4) */}
              <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Category Overview</h3>

                <div className="flex items-center justify-between gap-4">
                  <div className="relative w-28 h-28 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={donutChartData}
                          innerRadius={30}
                          outerRadius={48}
                          dataKey="value"
                          paddingAngle={3}
                        >
                          {donutChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-xs font-bold text-[#17231D]">28</span>
                      <span className="text-[8px] text-[#65736A]">products</span>
                    </div>
                  </div>

                  <div className="space-y-1 text-[11px] flex-1">
                    {donutChartData.map((d, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                          <span className="text-[#17231D] truncate max-w-[100px]">{d.name}</span>
                        </div>
                        <span className="font-semibold text-[#17231D]">
                          {d.value} ({d.percent})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top Products by Report Count (Image 4) */}
              <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">
                    Top Products by Report Count
                  </h3>
                  <span className="text-[10px] text-[#105C3B] font-semibold cursor-pointer">
                    View all →
                  </span>
                </div>

                <div className="space-y-3">
                  {TOP_PRODUCTS_RANKED.map((prod, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[#65736A] font-bold">{idx + 1}</span>
                          <span>{prod.icon}</span>
                          <span className="font-semibold text-[#17231D]">{prod.name}</span>
                        </div>
                        <span className="font-bold text-[#105C3B] text-[11px]">
                          {prod.reports} reports
                        </span>
                      </div>
                      <div className="w-full bg-[#E1E8E2] h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#105C3B] h-full rounded-full"
                          style={{ width: `${prod.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CATEGORIES VIEW (Screenshot 5) */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#F0F4F1]">
              <h3 className="text-sm font-bold text-[#17231D]">Product Categories</h3>
              <button
                onClick={() => setIsAddCategoryOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-semibold transition-all shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-3">Slug</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-3">Products</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {CATEGORIES_DATA.map((cat) => (
                    <tr key={cat.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3 px-4 font-semibold text-[#17231D]">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{cat.icon}</span>
                          <span>{cat.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#65736A]">{cat.slug}</td>
                      <td className="py-3 px-4 text-[#65736A]">{cat.description}</td>
                      <td className="py-3 px-3 font-semibold text-[#17231D]">{cat.productsCount}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                          {cat.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <ChevronRight className="w-4 h-4 text-[#8C9A90]" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Price Report Coverage (Screenshot 5) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">
                  Price Report Coverage
                </h3>
                <span className="text-[10px] text-[#65736A]">Last 30 days</span>
              </div>

              <div className="space-y-3">
                {CATEGORIES_DATA.map((c, i) => (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span>{c.icon}</span>
                        <span className="font-semibold text-[#17231D]">{c.name}</span>
                      </div>
                      <span className="font-bold text-[#105C3B]">{c.percent}</span>
                    </div>
                    <div className="w-full bg-[#E1E8E2] h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: c.percent,
                          backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: UNITS VIEW */}
      {activeTab === 'units' && (
        <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#F0F4F1] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#17231D]">Measurement Units & Conversions</h3>
              <p className="text-xs text-[#65736A]">
                Standards for price normalization preventing dimension cross-contamination.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                  <th className="py-3 px-4">Unit Name</th>
                  <th className="py-3 px-3">Symbol</th>
                  <th className="py-3 px-3">Physical Dimension</th>
                  <th className="py-3 px-4">Scale Factor to Base</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F1]">
                {UNITS_DATA.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F8FAF7] transition-colors">
                    <td className="py-3 px-4 font-bold text-[#17231D]">{u.name}</td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#105C3B]">{u.symbol}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E0F2FE] text-[#0369A1]">
                        {u.dimension}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#17231D]">× {u.scaleFactor}</td>
                    <td className="py-3 px-4 text-[#65736A]">{u.description}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F4EE] text-[#105C3B]">
                        {u.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add Product */}
      {isAddProductOpen && (
        <Modal
          isOpen={isAddProductOpen}
          onClose={() => setIsAddProductOpen(false)}
          title="Add New Commodity / Product"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setIsAddProductOpen(false);
            }}
            className="space-y-4 text-xs"
          >
            <div className="space-y-1">
              <label className="font-semibold text-[#17231D]">Product Name *</label>
              <input
                type="text"
                placeholder="e.g. Red Pepper (Berbere)"
                value={newProductName}
                onChange={(e) => setNewProductName(e.target.value)}
                required
                className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#17231D]">Category *</label>
              <select
                value={newProductCategory}
                onChange={(e) => setNewProductCategory(e.target.value)}
                className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs"
              >
                {CATEGORIES_DATA.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#17231D]">Canonical Unit *</label>
              <select
                value={newProductUnit}
                onChange={(e) => setNewProductUnit(e.target.value)}
                className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs"
              >
                <option value="kg">kg (Kilogram - Mass)</option>
                <option value="L">L (Litre - Volume)</option>
                <option value="pack">pack (Package - Count)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E1E8E2]">
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                className="px-3 py-1.5 border border-[#E1E8E2] rounded-xl text-xs text-[#65736A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#105C3B] text-white rounded-xl text-xs font-semibold hover:bg-[#0c472d]"
              >
                Save Product
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add Category */}
      {isAddCategoryOpen && (
        <Modal
          isOpen={isAddCategoryOpen}
          onClose={() => setIsAddCategoryOpen(false)}
          title="Add New Product Category"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setIsAddCategoryOpen(false);
            }}
            className="space-y-4 text-xs"
          >
            <div className="space-y-1">
              <label className="font-semibold text-[#17231D]">Category Name *</label>
              <input
                type="text"
                placeholder="e.g. Spices & Condiments"
                required
                className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#17231D]">Description</label>
              <textarea
                placeholder="Describe commodities grouped in this category..."
                rows={3}
                className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E1E8E2]">
              <button
                type="button"
                onClick={() => setIsAddCategoryOpen(false)}
                className="px-3 py-1.5 border border-[#E1E8E2] rounded-xl text-xs text-[#65736A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#105C3B] text-white rounded-xl text-xs font-semibold hover:bg-[#0c472d]"
              >
                Save Category
              </button>
            </div>
          </form>
        </Modal>
      )}

      <SubscriptionModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        title="Unlock All 32+ Product Commodities"
        destinationUrl="/products"
      />
    </div>
  );
};

export default ProductsPage;
