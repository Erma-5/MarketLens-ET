import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Store,
  Tag,
  PlusCircle,
  Eye,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  BarChart2,
  TrendingUp,
  AlertCircle,
  ShieldCheck,
  Package,
  MessageSquare,
  Sparkles,
  HelpCircle,
  Check,
  PauseCircle,
  PlayCircle,
  DollarSign,
  Flame,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/common/Modal';
import {
  PRODUCT_CATALOG_BY_CATEGORY,
  PRODUCT_CATEGORY_NAMES,
} from '../data/productCatalogByCategory';

export const VendorDashboardPage: React.FC = () => {
  const { user, isVendor, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [isAdModalOpen, setIsAdModalOpen] = useState(false);
  const [showTrustScoreInfo, setShowTrustScoreInfo] = useState(false);
  const [showSimulateSmsModal, setShowSimulateSmsModal] = useState(false);
  const [vendorTab, setVendorTab] = useState<'listings' | 'analytics'>('listings');

  // Ad creation state
  const [newTitle, setNewTitle] = useState(PRODUCT_CATALOG_BY_CATEGORY['Fresh Vegetables'][0]);
  const [customNewTitle, setCustomNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState<number>(0);
  const [newPrevPrice, setNewPrevPrice] = useState<number | undefined>(undefined);
  const [newPricingType, setNewPricingType] = useState<'FIXED' | 'FLEXIBLE'>('FIXED');
  const [newIsPromoted, setNewIsPromoted] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedMarketId, setSelectedMarketId] = useState('');
  const [selectedShopId, setSelectedShopId] = useState('');
  const [newCondition, setNewCondition] = useState('NEW');
  const [newQualityGrade, setNewQualityGrade] = useState('GRADE_A_PREMIUM');
  const [newWarranty, setNewWarranty] = useState('');
  const [manualProductMode, setManualProductMode] = useState(false);
  const [customProductName, setCustomProductName] = useState('');
  const [manualMarketMode, setManualMarketMode] = useState(false);
  const [customMarketName, setCustomMarketName] = useState('');
  const [manualQualityMode, setManualQualityMode] = useState(false);
  const [customQualityLabel, setCustomQualityLabel] = useState('');
  const [manualConditionMode, setManualConditionMode] = useState(false);
  const [customConditionLabel, setCustomConditionLabel] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [adAddress, setAdAddress] = useState('');
  const [customAdAddress, setCustomAdAddress] = useState('');
  const [stockType, setStockType] = useState<'BY_QUANTITY' | 'BY_PIECE'>('BY_QUANTITY');
  const [availableQuantity, setAvailableQuantity] = useState<number>(1);
  const [selectedCategoryName, setSelectedCategoryName] = useState('Fresh Vegetables');
  const [adImages, setAdImages] = useState<string[]>(['']);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Quick SMS simulation state
  const [smsAdId, setSmsAdId] = useState<string>('');
  const [smsAction, setSmsAction] = useState<'SAME' | 'UPDATE'>('SAME');
  const [smsNewPrice, setSmsNewPrice] = useState<number>(0);
  const [smsFeedbackMsg, setSmsFeedbackMsg] = useState<string | null>(null);

  // Queries (strictly scoped to the current vendor's own advertised products)
  const { data: adsData, refetch: refetchAds } = useQuery({
    queryKey: ['vendorMyAds'],
    queryFn: () => api.getMyVendorAds(),
    enabled: isAuthenticated,
  });

  const deleteAdMutation = useMutation({
    mutationFn: (id: string) => api.deleteVendorAd(id),
    onSuccess: () => {
      refetchAds();
    },
  });

  const { data: products } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: markets } = useQuery({
    queryKey: ['markets'],
    queryFn: () => api.getMarkets(),
  });

  const { data: vendorDirectory } = useQuery({
    queryKey: ['vendorDirectory'],
    queryFn: () => api.getVendorDirectory(),
  });

  const { data: addressPicklist } = useQuery({
    queryKey: ['addressPicklist'],
    queryFn: () => api.getAddressPicklist(),
  });

  const { data: vendorAnalytics } = useQuery({
    queryKey: ['vendorAnalytics'],
    queryFn: () => api.getVendorAnalytics(),
  });

  const createAdMutation = useMutation({
    mutationFn: (body: any) => api.createVendorAdvertisement(body),
    onSuccess: () => {
      setIsAdModalOpen(false);
      refetchAds();
      setNewTitle('');
      setNewDesc('');
      setNewPrice(0);
      setNewPrevPrice(undefined);
      setNewWarranty('');
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to publish advertisement');
    },
  });

  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Toggle status (Active / Inactive)
  const toggleStatusMutation = useMutation({
    mutationFn: ({ adId, status }: { adId: string; status: 'ACTIVE' | 'PAUSED' | 'EXPIRED' }) =>
      api.updateVendorAdStatus(adId, status),
    onSuccess: (_data, variables) => {
      refetchAds();
      if (variables.status === 'ACTIVE') {
        setStatusNotice('Your product is now Active and visible to customers.');
      } else {
        setStatusNotice('Your product is now Inactive and hidden from customers.');
      }
    },
  });

  // Quick price mutation
  const quickPriceMutation = useMutation({
    mutationFn: ({ adId, price }: { adId: string; price: number }) =>
      api.quickUpdateVendorPrice(adId, price),
    onSuccess: () => {
      refetchAds();
      setSmsFeedbackMsg('Price confirmed and timestamp updated successfully!');
      setTimeout(() => setSmsFeedbackMsg(null), 3000);
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto my-10 bg-white border border-[#E1E8E2] rounded-3xl p-8 text-center space-y-5 shadow-xs">
        <div className="w-14 h-14 bg-[#EBF7F0] text-[#105C3B] rounded-2xl flex items-center justify-center mx-auto">
          <Store className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black text-[#17231D]">
            Registration Required to Publish Products
          </h1>
          <p className="text-xs sm:text-sm text-[#65736A] leading-relaxed">
            Unregistered visitors cannot publish or submit products. Please register as a Vendor / Shop Owner (or sign in) to access the Vendor Hub.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <a
            href="/register?redirect=%2Fvendor%2Fdashboard"
            className="px-6 py-3 rounded-xl bg-[#105C3B] hover:bg-[#0D4A2F] text-white text-xs font-bold shadow-xs"
          >
            Register First
          </a>
          <a
            href="/login?redirect=%2Fvendor%2Fdashboard"
            className="px-6 py-3 rounded-xl border border-[#E1E8E2] bg-[#FAFBF9] hover:bg-[#F0F4F1] text-[#17231D] text-xs font-bold"
          >
            Sign In
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Vendor Top Banner */}
      <div className="bg-[#105C3B] rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 text-white backdrop-blur-xs flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-accent-gold" />
                Physical Stall Vendor Portal
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-400 text-[#105C3B]">
                Active Advertiser
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {user?.displayName || 'Vendor Hub'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1 max-w-2xl leading-relaxed">
              Announce your verified product prices and shop locations. Shoppers compare online and visit your market stall in person to purchase.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSimulateSmsModal(true)}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-emerald-300" />
              <span>SMS / USSD Daily Check-in</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAdModalOpen(true)}
              className="px-5 py-2.5 bg-accent-gold hover:bg-amber-400 text-[#17231D] rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#105C3B]" />
              <span>Advertise New Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Vendor Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-[#65736A]">Published Ads</span>
          <div className="text-2xl font-black text-[#17231D] mt-1">
            {adsData?.items?.length ?? adsData?.total ?? 0}
          </div>
          <span className="text-[10px] text-emerald-700 font-semibold">Active in open markets</span>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-[#65736A]">Shopper Views</span>
          <div className="text-2xl font-black text-[#17231D] mt-1">
            {adsData?.items
              ? adsData.items.reduce((sum: number, a: any) => sum + (a.viewCount || 0), 0)
              : 0}
          </div>
          <span className="text-[10px] text-[#105C3B] font-semibold">Across your listings</span>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-[#65736A]">Stall Inquiries</span>
          <div className="text-2xl font-black text-amber-600 mt-1">
            {adsData?.items
              ? adsData.items.reduce((sum: number, a: any) => sum + (a.inquiryCount || 0), 0)
              : 0}
          </div>
          <span className="text-[10px] text-amber-700 font-semibold">Customer calls & messages</span>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs relative">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#65736A]">Vendor Trust Score</span>
            <button
              type="button"
              onClick={() => setShowTrustScoreInfo(!showTrustScoreInfo)}
              className="text-[#8C9A90] hover:text-[#105C3B]"
              title="Click for calculation breakdown"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-2xl font-black text-[#105C3B] mt-1">4.9 / 5.0</div>
          <span className="text-[10px] text-[#105C3B] font-semibold">Verified Vendor</span>

          {showTrustScoreInfo && (
            <div className="absolute z-20 top-full left-0 right-0 mt-2 p-3 bg-[#17231D] text-white rounded-xl shadow-xl text-[10px] space-y-1">
              <div className="font-bold text-accent-gold">Trust Score Calculation:</div>
              <div>• 50%: Daily on-time price recency</div>
              <div>• 30%: Positive customer stall feedback</div>
              <div>• 20%: Trade Bureau license verification</div>
            </div>
          )}
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-white border border-[#E1E8E2] p-1 rounded-xl shadow-2xs">
          <button
            type="button"
            onClick={() => setVendorTab('listings')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${vendorTab === 'listings'
              ? 'bg-[#105C3B] text-white shadow-xs'
              : 'text-[#65736A] hover:text-[#17231D]'
              }`}
          >
            My Listings & Stock
          </button>
          <button
            type="button"
            onClick={() => setVendorTab('analytics')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${vendorTab === 'analytics'
              ? 'bg-[#105C3B] text-white shadow-xs'
              : 'text-[#65736A] hover:text-[#17231D]'
              }`}
          >
            Analytics & Price Positioning
          </button>
        </div>
      </div>

      {/* Advertisements Management Table */}
      {vendorTab === 'listings' && (
        <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#F0F4F1] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#17231D]">Your Advertised Products & Prices</h3>
              <p className="text-xs text-[#65736A]">Customers inspect these prices and visit your specific stall.</p>
            </div>
            <button
              type="button"
              onClick={() => refetchAds()}
              className="text-xs text-[#105C3B] font-semibold hover:underline"
            >
              Refresh Ads
            </button>
          </div>

          {statusNotice && (
            <div className="mx-5 mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center justify-between">
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-emerald-700 hover:underline font-bold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                  <th className="py-2.5 px-4">Product Name</th>
                  <th className="py-2.5 px-3">Address</th>
                  <th className="py-2.5 px-3">Advertised Price</th>
                  <th className="py-2.5 px-3">Grade</th>
                  <th className="py-2.5 px-3">Stock</th>
                  <th className="py-2.5 px-3">Shopper Views</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F1]">
                {adsData?.items && adsData.items.length > 0 ? (
                  adsData.items.map((ad: any) => (
                    <tr key={ad.id} className="hover:bg-[#F8FAF7]">
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#17231D] block">{ad.title}</span>
                        <span className="text-[10px] text-[#65736A]">{ad.product?.name}</span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1 font-semibold text-[#17231D]">
                          <MapPin className="w-3 h-3 text-[#105C3B]" />
                          <span>{ad.address || ad.market?.name}</span>
                        </div>
                        <span className="text-[10px] text-[#65736A]">{ad.tradeName || ad.shop?.shopName}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-extrabold text-[#105C3B] text-sm">
                          {Number(ad.price).toFixed(2)} ETB
                        </span>
                        {ad.previousPrice && (
                          <span className="text-[10px] text-[#8C9A90] line-through block">
                            {Number(ad.previousPrice).toFixed(2)} ETB
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B] block w-fit">
                          {ad.customQualityLabel || ad.qualityGrade?.replace('GRADE_', '').replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#17231D] font-medium">
                        {ad.availableQuantity}{' '}
                        {ad.stockType === 'BY_PIECE'
                          ? 'pieces (by piece)'
                          : `${ad.product?.canonicalUnit?.symbol || 'units'} (by quantity)`}
                      </td>
                      <td className="py-3 px-3 text-[#65736A]">
                        {ad.viewCount || 0} views / {ad.inquiryCount || 0} calls
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ad.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-800'
                            : ad.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ad.status === 'PAUSED'
                                ? 'bg-gray-100 text-gray-700'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                        >
                          {ad.status === 'PENDING'
                            ? 'Pending'
                            : ad.status === 'ACTIVE'
                              ? 'Active'
                              : ad.status === 'PAUSED'
                                ? 'Inactive'
                                : ad.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            toggleStatusMutation.mutate({
                              adId: ad.id,
                              status: ad.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${ad.status === 'ACTIVE'
                            ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                        >
                          {ad.status === 'ACTIVE' ? 'Inactive' : 'Active'}
                        </button>
                        <button
                          type="button"
                          disabled={deleteAdMutation.isPending}
                          onClick={() => {
                            if (window.confirm(`Delete "${ad.title}"?`)) {
                              deleteAdMutation.mutate(ad.id);
                            }
                          }}
                          className="ml-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#65736A]">
                      No advertisements published yet. Click "Advertise New Product" to start!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Advanced Vendor Analytics: Shopper Interest Heatmap & Competitor Positioning */}
      {vendorTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Shopper Interest Heatmap */}
          <div className="lg:col-span-7 bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <h3 className="text-xs font-bold text-[#17231D] uppercase tracking-wide">
                    Shopper Interest Heatmap
                  </h3>
                </div>
                <p className="text-[11px] text-[#65736A] mt-0.5">
                  Peak days & hours when shoppers view your products and request stall directions.
                </p>
              </div>
              <span className="text-[10px] bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded-full border border-amber-200">
                Live Visitor Traffic
              </span>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={vendorAnalytics?.heatmap || [
                    { day: 'Mon', morning: 18, afternoon: 24, evening: 15 },
                    { day: 'Tue', morning: 22, afternoon: 29, evening: 19 },
                    { day: 'Wed', morning: 35, afternoon: 42, evening: 28 },
                    { day: 'Thu', morning: 28, afternoon: 36, evening: 24 },
                    { day: 'Fri', morning: 45, afternoon: 58, evening: 40 },
                    { day: 'Sat', morning: 82, afternoon: 95, evening: 64 },
                    { day: 'Sun', morning: 65, afternoon: 74, evening: 48 },
                  ]}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#65736A' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#65736A' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#17231D', borderRadius: '12px', color: '#fff', fontSize: '11px', border: 'none' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '6px' }} />
                  <Bar dataKey="morning" name="Morning (8-12)" fill="#105C3B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="afternoon" name="Afternoon (12-16)" fill="#178354" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="evening" name="Evening (16-20)" fill="#68D391" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="text-[11px] text-[#2B4B38] bg-[#EBF7F0] p-2.5 rounded-xl">
              💡 <span className="font-semibold">Insight:</span> {vendorAnalytics?.peakDaySummary || 'Shoppers view your products most on Saturday mornings (8:00 AM - 12:00 PM). Ensure your stall is well-stocked!'}
            </p>
          </div>

          {/* Competitor Price Positioning */}
          <div className="lg:col-span-5 bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#105C3B]" />
                  <h3 className="text-xs font-bold text-[#17231D] uppercase tracking-wide">
                    Competitor Price Positioning
                  </h3>
                </div>
                <p className="text-[10px] text-[#65736A]">Market median comparison (Aggregate & Anonymous)</p>
              </div>
            </div>

            <div className="space-y-3 divide-y divide-[#F0F4F1]">
              {(vendorAnalytics?.competitorPositioning && vendorAnalytics.competitorPositioning.length > 0
                ? vendorAnalytics.competitorPositioning
                : [
                  {
                    adId: 'sample-1',
                    productName: 'Tomatoes (ቲማቲም)',
                    myPrice: 45,
                    marketAverage: 48,
                    rank: 2,
                    totalVendors: 5,
                    summary: 'Your price: 45 ETB. Market Average: 48 ETB. You are ranked #2 cheapest out of 5 vendors.',
                  },
                  {
                    adId: 'sample-2',
                    productName: 'Red Onions (ቀይ ሽንኩርት)',
                    myPrice: 49,
                    marketAverage: 54.5,
                    rank: 1,
                    totalVendors: 4,
                    summary: 'Your price: 49 ETB. Market Average: 54.50 ETB. You are ranked #1 cheapest out of 4 vendors.',
                  },
                ]
              ).map((comp: any) => (
                <div key={comp.adId} className="pt-2.5 first:pt-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#17231D]">{comp.productName}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-[#105C3B]">
                      Rank #{comp.rank} Cheapest
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#65736A]">
                    <span>Your Price: <strong className="text-[#105C3B]">{comp.myPrice} ETB</strong></span>
                    <span>Market Avg: <strong>{comp.marketAverage} ETB</strong></span>
                    <span>{comp.totalVendors} Competitors</span>
                  </div>
                  {/* Visual bar comparing price to market average */}
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden flex">
                    <div
                      className="bg-[#105C3B] h-full"
                      style={{ width: `${Math.min(100, Math.round((comp.myPrice / (comp.marketAverage * 1.3)) * 100))}%` }}
                      title={`Your Price: ${comp.myPrice}`}
                    />
                    <div
                      className="bg-amber-400 h-full"
                      style={{ width: '4px' }}
                      title={`Market Avg: ${comp.marketAverage}`}
                    />
                  </div>
                  <p className="text-[10px] text-[#65736A] italic">
                    {comp.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Publish Ad Modal */}
      {isAdModalOpen && (
        <Modal
          isOpen={isAdModalOpen}
          onClose={() => setIsAdModalOpen(false)}
          title="Publish New Product Advertisement"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFormError(null);
              const resolvedTitle =
                newTitle === '__OTHER__' ? customNewTitle.trim() : newTitle.trim();
              if (!resolvedTitle) {
                setFormError('Product Name is required');
                return;
              }
              if (selectedCategoryName === 'Other Products' && !customCategoryName.trim()) {
                setFormError('Please enter your Product Category manually when "Other Products" is selected.');
                return;
              }
              if (newPrice <= 0) {
                setFormError('Price must be greater than zero');
                return;
              }
              createAdMutation.mutate({
                title: resolvedTitle,
                description: newDesc.trim() || undefined,
                customProductName: resolvedTitle,
                customCategoryName:
                  selectedCategoryName === 'Other Products'
                    ? customCategoryName.trim()
                    : selectedCategoryName,
                tradeName: tradeName.trim() || undefined,
                address:
                  adAddress === '__OTHER__'
                    ? customAdAddress.trim() || undefined
                    : adAddress.trim() || undefined,
                availableQuantity: availableQuantity || 1,
                stockType,
                shopId: selectedShopId || undefined,
                price: newPrice,
                previousPrice: newPrevPrice,
                pricingType: newPricingType,
                isPromoted: newIsPromoted,
                condition: newCondition || 'NEW',
                customConditionLabel: manualConditionMode ? customConditionLabel.trim() || undefined : undefined,
                images: adImages.map((u) => u.trim()).filter(Boolean),
                qualityGrade: newQualityGrade,
                customQualityLabel: manualQualityMode ? customQualityLabel.trim() || undefined : undefined,
                warrantyInfo: newWarranty.trim() || undefined,
              });
            }}
            className="space-y-3.5 text-xs"
          >
            {formError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#17231D] block mb-1">1. Product Category *</label>
                <select
                  value={selectedCategoryName}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    setSelectedCategoryName(nextCat);
                    const list = PRODUCT_CATALOG_BY_CATEGORY[nextCat] || [];
                    setNewTitle(list[0] || '__OTHER__');
                  }}
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                >
                  {PRODUCT_CATEGORY_NAMES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {selectedCategoryName === 'Other Products' && (
                  <input
                    type="text"
                    required
                    value={customCategoryName}
                    onChange={(e) => setCustomCategoryName(e.target.value)}
                    placeholder="Enter product category manually *"
                    className="w-full mt-2 p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                  />
                )}
              </div>

              <div>
                <label className="font-bold text-[#17231D] block mb-1">2. Trade Name</label>
                <input
                  type="text"
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  placeholder="e.g. Ermias Stationary"
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#17231D] block mb-1">3. Address</label>
                <select
                  value={adAddress}
                  onChange={(e) => setAdAddress(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                >
                  <option value="">Select address...</option>
                  {addressPicklist?.map((addr) => (
                    <option key={addr.id} value={addr.label}>
                      {addr.label}
                    </option>
                  ))}
                  <option value="__OTHER__">Other (Enter manually)</option>
                </select>
                {adAddress === '__OTHER__' && (
                  <input
                    type="text"
                    value={customAdAddress}
                    onChange={(e) => setCustomAdAddress(e.target.value)}
                    placeholder="Enter address manually (e.g. Merkato, Sebategna)"
                    className="w-full mt-2 p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                  />
                )}
              </div>

              <div>
                <label className="font-bold text-[#17231D] block mb-1">Stock (Quantity or Piece) *</label>
                <div className="flex gap-2">
                  <select
                    value={stockType}
                    onChange={(e) => setStockType(e.target.value as 'BY_QUANTITY' | 'BY_PIECE')}
                    className="w-1/2 p-2.5 rounded-xl border border-[#E1E8E2] text-xs bg-white"
                  >
                    <option value="BY_QUANTITY">By Quantity</option>
                    <option value="BY_PIECE">By Piece</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={availableQuantity || ''}
                    onChange={(e) => setAvailableQuantity(Number(e.target.value))}
                    placeholder="Amount"
                    className="w-1/2 p-2.5 rounded-xl border border-[#E1E8E2] text-xs bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="font-bold text-[#17231D] block mb-1">Product Name *</label>
              <select
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
              >
                {(PRODUCT_CATALOG_BY_CATEGORY[selectedCategoryName] || []).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
                <option value="__OTHER__">Other (Enter manually)</option>
              </select>
              {newTitle === '__OTHER__' && (
                <input
                  type="text"
                  required
                  value={customNewTitle}
                  onChange={(e) => setCustomNewTitle(e.target.value)}
                  placeholder="Enter product name manually *"
                  className="w-full mt-2 p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#17231D] block mb-1">4. Selling Price (ETB) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.5"
                  required
                  value={newPrice || ''}
                  onChange={(e) => setNewPrice(Number(e.target.value))}
                  placeholder="e.g. 45.00"
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#17231D] block mb-1">Previous Price (Discount optional)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newPrevPrice || ''}
                  onChange={(e) => setNewPrevPrice(e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 50.00"
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-[#17231D]">Quality Grade</label>
                  <button
                    type="button"
                    onClick={() => setManualQualityMode((v) => !v)}
                    className="text-[10px] font-bold text-[#105C3B] hover:underline cursor-pointer"
                  >
                    {manualQualityMode ? 'Use preset' : 'Enter manually'}
                  </button>
                </div>
                {manualQualityMode ? (
                  <input
                    type="text"
                    value={customQualityLabel}
                    onChange={(e) => setCustomQualityLabel(e.target.value)}
                    placeholder="e.g. Export Grade / Organic"
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                  />
                ) : (
                  <select
                    value={newQualityGrade}
                    onChange={(e) => setNewQualityGrade(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                  >
                    <option value="GRADE_A_PREMIUM">Grade A - Premium Quality</option>
                    <option value="GRADE_B_STANDARD">Grade B - Standard Quality</option>
                    <option value="GRADE_C_ECONOMY">Grade C - Economy / Budget</option>
                  </select>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-[#17231D]">Condition (Optional)</label>
                  <button
                    type="button"
                    onClick={() => setManualConditionMode((v) => !v)}
                    className="text-[10px] font-bold text-[#105C3B] hover:underline cursor-pointer"
                  >
                    {manualConditionMode ? 'Use preset' : 'Enter manually'}
                  </button>
                </div>
                {manualConditionMode ? (
                  <input
                    type="text"
                    value={customConditionLabel}
                    onChange={(e) => setCustomConditionLabel(e.target.value)}
                    placeholder="e.g. Sealed Box, Harvested Today"
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                  />
                ) : (
                  <select
                    value={newCondition}
                    onChange={(e) => setNewCondition(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                  >
                    <option value="NEW">Brand New / Fresh Stock</option>
                    <option value="USED">Pre-owned / Used</option>
                    <option value="REFURBISHED">Refurbished</option>
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#17231D] block mb-1">Pricing Strategy</label>
                <select
                  value={newPricingType}
                  onChange={(e) => setNewPricingType(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                >
                  <option value="FIXED">Fixed Price (Non-negotiable)</option>
                  <option value="FLEXIBLE">Flexible / Negotiable (Market conditions)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[#17231D] block mb-1">Promotion Priority</label>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isPromotedCheckbox"
                    checked={newIsPromoted}
                    onChange={(e) => setNewIsPromoted(e.target.checked)}
                    className="w-4 h-4 text-[#105C3B] rounded focus:ring-[#105C3B]"
                  />
                  <label htmlFor="isPromotedCheckbox" className="text-xs text-[#17231D] cursor-pointer">
                    Promote at top of marketplace (Featured Ad)
                  </label>
                </div>
                <p className="text-[10px] text-[#65736A] mt-1">
                  Requires SuperAdmin approval. If rejected, listing appears in normal market order.
                </p>
              </div>
            </div>

            <div>
              <label className="font-bold text-[#17231D] block mb-1">Warranty & Inspection Guarantee (Optional)</label>
              <input
                type="text"
                value={newWarranty}
                onChange={(e) => setNewWarranty(e.target.value)}
                placeholder="e.g. On-spot inspection permitted, scale weight guarantee"
                className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-[#17231D] block mb-1">Product Description (Optional)</label>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe freshness, origin, sizing, or stall directions..."
                className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-[#17231D] block text-xs">
                  Product Images (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => setAdImages((prev) => [...prev, ''])}
                  className="text-[11px] font-bold text-[#105C3B] hover:underline cursor-pointer"
                >
                  + Add Next Image
                </button>
              </div>
              <div className="space-y-2">
                {adImages.map((imgUrl, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="url"
                      value={imgUrl}
                      onChange={(e) =>
                        setAdImages((prev) =>
                          prev.map((u, i) => (i === idx ? e.target.value : u))
                        )
                      }
                      placeholder={`Image ${idx + 1} URL (optional)`}
                      className="flex-1 p-2 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                    />
                    {adImages.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAdImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-[#E1E8E2] text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F4F1]">
              <button
                type="button"
                onClick={() => setIsAdModalOpen(false)}
                className="px-3.5 py-1.5 rounded-xl border border-[#E1E8E2] text-xs font-semibold text-[#65736A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createAdMutation.isPending}
                className="px-4 py-1.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50"
              >
                {createAdMutation.isPending ? 'Publishing...' : 'Publish Advertisement'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Simulated USSD / SMS Morning Check-in Modal */}
      {showSimulateSmsModal && (
        <Modal
          isOpen={showSimulateSmsModal}
          onClose={() => setShowSimulateSmsModal(false)}
          title="Daily SMS / USSD Price Confirmation Bot"
        >
          <div className="space-y-4 text-xs">
            <div className="bg-[#FAFBF9] border border-[#E1E8E2] rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-[#105C3B] font-bold">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>Simulated Ethio Telecom / USSD Quick Gateway (*804#)</span>
              </div>
              <p className="text-[#65736A] leading-relaxed">
                Empowers local shopkeepers and farmers with basic 2G feature phones to keep daily market prices 100% verified without needing smartphone apps or mobile internet.
              </p>
            </div>

            {smsFeedbackMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{smsFeedbackMsg}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="font-bold text-[#17231D] block mb-1">Select Product Listing to Confirm</label>
                <select
                  value={smsAdId || (adsData?.items?.[0]?.id || '')}
                  onChange={(e) => setSmsAdId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                >
                  {adsData?.items?.map((ad: any) => (
                    <option key={ad.id} value={ad.id}>
                      {ad.title} — Currently {Number(ad.price).toFixed(2)} ETB
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#17231D] block mb-1">Daily Action</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSmsAction('SAME')}
                    className={`p-2.5 rounded-xl border text-center font-bold transition-all ${smsAction === 'SAME'
                      ? 'border-[#105C3B] bg-[#E7F4EE] text-[#105C3B]'
                      : 'border-[#E1E8E2] bg-white text-[#65736A]'
                      }`}
                  >
                    Reply "SAME" (Keep Price)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSmsAction('UPDATE')}
                    className={`p-2.5 rounded-xl border text-center font-bold transition-all ${smsAction === 'UPDATE'
                      ? 'border-[#105C3B] bg-[#E7F4EE] text-[#105C3B]'
                      : 'border-[#E1E8E2] bg-white text-[#65736A]'
                      }`}
                  >
                    Reply New Price (ETB)
                  </button>
                </div>
              </div>

              {smsAction === 'UPDATE' && (
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">New Today Price (ETB)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.5"
                    value={smsNewPrice || ''}
                    onChange={(e) => setSmsNewPrice(Number(e.target.value))}
                    placeholder="e.g. 48.00"
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F4F1]">
              <button
                type="button"
                onClick={() => setShowSimulateSmsModal(false)}
                className="px-3.5 py-1.5 rounded-xl border border-[#E1E8E2] text-xs font-semibold text-[#65736A]"
              >
                Close
              </button>
              <button
                type="button"
                disabled={quickPriceMutation.isPending}
                onClick={() => {
                  const targetId = smsAdId || adsData?.items?.[0]?.id;
                  if (!targetId) return;
                  const currentAd = adsData?.items?.find((a: any) => a.id === targetId);
                  const priceToSubmit = smsAction === 'SAME' ? Number(currentAd?.price || 45) : smsNewPrice;
                  if (priceToSubmit > 0) {
                    quickPriceMutation.mutate({ adId: targetId, price: priceToSubmit });
                  }
                }}
                className="px-4 py-1.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50"
              >
                {quickPriceMutation.isPending ? 'Sending...' : 'Simulate Incoming SMS Bot Reply'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
export default VendorDashboardPage;
