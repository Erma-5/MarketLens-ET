import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Send,
  Info,
  Package,
  DollarSign,
  Scale,
  MapPin,
  Calendar,
  FileText,
  UploadCloud,
  Check,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  PlusCircle,
  ArrowRight,
  X,
  Loader2,
  Search,
  ChevronDown,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { zodResolver } from '../lib/zodResolver';

const formSchema = z.object({
  productId: z.string().min(1, 'Please select a product'),
  marketId: z.string().min(1, 'Please select a market'),
  originalPrice: z
    .number({ invalid_type_error: 'Price must be a valid number' })
    .positive('Price must be greater than zero')
    .max(1000000, 'Price exceeds maximum permissible limit'),
  originalUnitId: z.string().min(1, 'Please select a measurement unit'),
  quantity: z.number().positive().default(1),
  observationDate: z.string().min(1, 'Observation date is required'),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
});

type FormValues = z.infer<typeof formSchema>;

export const SubmitPricePage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [submittedReport, setSubmittedReport] = useState<any | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  // State for the inline "Add New Market" panel
  const [showAddMarket, setShowAddMarket] = useState(false);
  // 'form' | 'confirm' | 'success'
  const [addMarketStep, setAddMarketStep] = useState<'form' | 'confirm' | 'success'>('form');
  const [newMarketName, setNewMarketName] = useState('');
  const [newMarketCity, setNewMarketCity] = useState('');
  const [newMarketRegion, setNewMarketRegion] = useState('');
  const [newMarketDescription, setNewMarketDescription] = useState('');
  const [addMarketError, setAddMarketError] = useState<string | null>(null);
  const [addedMarketName, setAddedMarketName] = useState('');

  // State for Custom Measurement Unit modal (Requirement 11)
  const [showCustomUnitModal, setShowCustomUnitModal] = useState(false);
  const [customUnitName, setCustomUnitName] = useState('');
  const [customUnitSymbol, setCustomUnitSymbol] = useState('');
  const [customUnitType, setCustomUnitType] = useState<'MASS' | 'VOLUME' | 'COUNT' | 'AREA' | 'LENGTH'>('MASS');
  const [customConversionRate, setCustomConversionRate] = useState<number>(1);
  const [customUnitDesc, setCustomUnitDesc] = useState('');
  const [customUnitError, setCustomUnitError] = useState<string | null>(null);
  const [customUnitSuccess, setCustomUnitSuccess] = useState<string | null>(null);

  // State for Submission Fee payment form
  const [productSearch, setProductSearch] = useState('');
  const [feeMethod, setFeeMethod] = useState('Telebirr');
  const [feeReference, setFeeReference] = useState('');
  const [feeError, setFeeError] = useState<string | null>(null);
  const [feeSuccess, setFeeSuccess] = useState<string | null>(null);

  // Queries
  const { data: products } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: markets } = useQuery({
    queryKey: ['markets'],
    queryFn: () => api.getMarkets(),
  });

  const { data: units } = useQuery({
    queryKey: ['units'],
    queryFn: () => api.getUnits(),
  });

  const { data: myReports } = useQuery({
    queryKey: ['myReports'],
    queryFn: () => api.getMyReports(),
    enabled: isAuthenticated,
  });

  const { data: eligibility, refetch: refetchEligibility } = useQuery({
    queryKey: ['submissionEligibility'],
    queryFn: () => api.getSubmissionEligibility(),
    enabled: isAuthenticated,
  });

  const submitFeeMutation = useMutation({
    mutationFn: () =>
      api.submitSubmissionFee({
        paymentMethod: feeMethod,
        transactionReference: feeReference.trim(),
      }),
    onSuccess: (res) => {
      setFeeError(null);
      setFeeSuccess(res.message || 'Fee payment submitted for verification.');
      setFeeReference('');
      refetchEligibility();
    },
    onError: (err: any) => {
      setFeeError(err?.message || 'Failed to submit payment reference.');
    },
  });

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      productId: '',
      marketId: '',
      originalPrice: undefined,
      originalUnitId: '',
      quantity: 1,
      observationDate: todayStr,
      notes: '',
    },
  });

  const watchNotes = watch('notes') || '';
  const selectedMarketId = watch('marketId');

  // Searchable Market Combobox state
  const [marketSearchQuery, setMarketSearchQuery] = useState('');
  const [isMarketDropdownOpen, setIsMarketDropdownOpen] = useState(false);
  const [highlightedMarketIndex, setHighlightedMarketIndex] = useState(0);
  const marketComboboxRef = useRef<HTMLDivElement>(null);

  const selectedMarket = useMemo(
    () => markets?.find((m) => m.id === selectedMarketId),
    [markets, selectedMarketId]
  );

  const filteredMarkets = useMemo(() => {
    if (!markets) return [];
    if (!marketSearchQuery.trim()) return markets;
    const q = marketSearchQuery.toLowerCase();
    return markets.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q) ||
        (m.region && m.region.toLowerCase().includes(q))
    );
  }, [markets, marketSearchQuery]);

  // Close suggestions popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (marketComboboxRef.current && !marketComboboxRef.current.contains(event.target as Node)) {
        setIsMarketDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectMarket = (m: { id: string; name: string; city: string }) => {
    setValue('marketId', m.id, { shouldValidate: true, shouldDirty: true });
    clearErrors('marketId');
    setMarketSearchQuery('');
    setIsMarketDropdownOpen(false);
  };

  const handleClearMarket = (e: React.MouseEvent) => {
    e.stopPropagation();
    setValue('marketId', '', { shouldValidate: true, shouldDirty: true });
    setMarketSearchQuery('');
    setIsMarketDropdownOpen(true);
  };

  const handleMarketInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isMarketDropdownOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsMarketDropdownOpen(true);
        return;
      }
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedMarketIndex((prev) =>
        prev < filteredMarkets.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedMarketIndex((prev) =>
        prev > 0 ? prev - 1 : filteredMarkets.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredMarkets[highlightedMarketIndex]) {
        handleSelectMarket(filteredMarkets[highlightedMarketIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsMarketDropdownOpen(false);
    }
  };

  const mutation = useMutation({
    mutationFn: (data: FormValues) =>
      api.createPriceReport({
        ...data,
        paymentId: eligibility?.verifiedPayment?.id,
      }),
    onSuccess: (data) => {
      setSubmittedReport(data);
      setSubmissionError(null);
      queryClient.invalidateQueries({ queryKey: ['recentReports'] });
      queryClient.invalidateQueries({ queryKey: ['myReports'] });
      queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
      queryClient.invalidateQueries({ queryKey: ['submissionEligibility'] });
    },
    onError: (err: ApiError) => {
      setSubmissionError(err.message || 'Failed to submit report. Please review the form.');
    },
  });

  // Mutation for creating a new market inline
  const addMarketMutation = useMutation({
    mutationFn: () =>
      api.createMarket({
        name: newMarketName.trim(),
        city: newMarketCity.trim(),
        region: newMarketRegion.trim(),
        description: newMarketDescription.trim() || undefined,
      }),
    onSuccess: (newMarket) => {
      // 1. Immediately update the cache so the dropdown has the item synchronously
      queryClient.setQueryData<any[]>(['markets'], (old = []) => {
        if (old.some((m) => m.id === newMarket.id)) return old;
        return [...old, newMarket].sort((a, b) => a.name.localeCompare(b.name));
      });
      // 2. Also invalidate to guarantee consistency with the backend
      queryClient.invalidateQueries({ queryKey: ['markets'] });

      // 3. Auto-select the newly created market and clear any validation errors
      setValue('marketId', newMarket.id, { shouldValidate: true, shouldDirty: true });
      clearErrors('marketId');
      setMarketSearchQuery('');
      setIsMarketDropdownOpen(false);

      // 4. Store name for success message and move to success step
      setAddedMarketName(newMarket.name);
      setAddMarketStep('success');
    },
    onError: (err: ApiError) => {
      setAddMarketError(err.message || 'Failed to add market. Please try again.');
      setAddMarketStep('form');
    },
  });

  const handleProceedToConfirm = (e?: React.FormEvent | React.MouseEvent | React.KeyboardEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setAddMarketError(null);
    if (!newMarketName.trim()) return setAddMarketError('Market Name is required.');
    if (!newMarketCity.trim()) return setAddMarketError('City is required.');
    if (!newMarketRegion.trim()) return setAddMarketError('Region is required.');
    // Go to confirmation step
    setAddMarketStep('confirm');
  };

  const handleConfirmAddMarket = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setAddMarketError(null);
    addMarketMutation.mutate();
  };

  const handleCloseAddMarket = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setShowAddMarket(false);
    setAddMarketStep('form');
    setNewMarketName('');
    setNewMarketCity('');
    setNewMarketRegion('');
    setNewMarketDescription('');
    setAddMarketError(null);
    setAddedMarketName('');
  };

  const onSubmit = (data: FormValues) => {
    setSubmissionError(null);
    mutation.mutate(data);
  };

  const getProductIcon = (name?: string) => {
    if (!name) return '🍅';
    const lower = name.toLowerCase();
    if (lower.includes('tomato')) return '🍅';
    if (lower.includes('onion')) return '🧅';
    if (lower.includes('potato')) return '🥔';
    if (lower.includes('oil')) return '🫒';
    if (lower.includes('teff') || lower.includes('flour') || lower.includes('rice')) return '🍚';
    return '🥬';
  };

  // If submitted successfully, show confirmation screen with moderation status
  if (submittedReport) {
    return (
      <div className="max-w-xl mx-auto my-8 bg-white border border-[#E1E8E2] rounded-3xl p-6 sm:p-10 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-[#E7F4EE] text-[#178354] rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-[#17231D]">Price Report Submitted!</h2>
          <p className="text-xs text-[#65736A] max-w-sm mx-auto">
            Your observation has entered the moderation triage queue. Once approved by our team,
            it will appear in public comparisons and trends.
          </p>
        </div>

        <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-2xl p-4 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[#65736A] font-medium">Status</span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
              PENDING REVIEW
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#65736A]">Product:</span>
            <span className="font-bold text-[#17231D]">{submittedReport.product?.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#65736A]">Market:</span>
            <span className="font-bold text-[#17231D]">{submittedReport.market?.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#65736A]">Observed Price:</span>
            <span className="font-bold text-[#178354]">
              {Number(submittedReport.originalPrice).toFixed(2)} ETB /{' '}
              {submittedReport.originalUnit?.symbol}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => {
              setSubmittedReport(null);
              reset();
            }}
            className="flex-1 py-3 px-4 bg-[#178354] hover:bg-[#105C3B] text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
          >
            Submit Another
          </button>
          <Link
            to="/my-reports"
            className="flex-1 py-3 px-4 bg-white border border-[#E1E8E2] hover:bg-[#F8FAF7] text-[#17231D] rounded-xl text-xs font-bold text-center transition-colors flex items-center justify-center gap-1"
          >
            <span>My Submissions</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto my-10 bg-white border border-[#E1E8E2] rounded-3xl p-8 text-center space-y-5 shadow-xs">
        <div className="w-14 h-14 bg-[#EBF7F0] text-[#105C3B] rounded-2xl flex items-center justify-center mx-auto">
          <Info className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black text-[#17231D]">
            Registration Required to Submit Prices
          </h1>
          <p className="text-xs sm:text-sm text-[#65736A] leading-relaxed">
            Unregistered visitors can only view sample market data. Please register an account first (or sign in) to submit observed market prices and custom units.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/register?redirect=%2Fsubmit"
            className="px-6 py-3 rounded-xl bg-[#105C3B] hover:bg-[#0D4A2F] text-white text-xs font-bold shadow-xs"
          >
            Register First
          </Link>
          <Link
            to="/login?redirect=%2Fsubmit"
            className="px-6 py-3 rounded-xl border border-[#E1E8E2] bg-[#FAFBF9] hover:bg-[#F0F4F1] text-[#17231D] text-xs font-bold"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#178354] text-white flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-6 h-6">
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          </svg>
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17231D] tracking-tight">
            Submit Price
          </h1>
          <p className="text-xs text-[#65736A] mt-0.5">
            Share the latest market price and help build a more informed community.
          </p>
        </div>
      </div>

      {/* Main Grid: Form (2/3) + Sidebar Cards (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Form Card */}
        <div className="lg:col-span-2 space-y-4">
          {/* Moderation notice box */}
          <div className="bg-[#EBF7F0] border border-[#D5EFE0] rounded-2xl p-3.5 flex items-center gap-2.5 text-xs text-[#105C3B]">
            <Info className="w-4 h-4 text-[#178354] shrink-0" />
            <p>
              <strong>Moderator Review Notice:</strong> Every submitted price (and any custom measurement unit) will be reviewed by moderators before appearing in public comparisons.
            </p>
          </div>

          {/* Subscription / Exemption / Submission Fee Banner */}
          {isAuthenticated && eligibility && (
            <div
              className={`rounded-2xl p-4 border text-xs space-y-3 ${!eligibility.requiresPayment || eligibility.canSubmitNow
                ? 'bg-white border-[#D5EFE0]'
                : 'bg-amber-50/80 border-amber-200'
                }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-bold text-[#17231D]">
                    {eligibility.isExemptAdmin
                      ? 'Administrator Exemption Active'
                      : eligibility.hasActiveSubscription
                        ? `Subscriber Benefit Active (${eligibility.subscriptionPlanName || 'Premium'})`
                        : eligibility.isFirstTimeFree
                          ? 'First-Time Submission Free Rule Applied'
                          : eligibility.verifiedPayment
                            ? 'Submission Fee Verified & Ready'
                            : eligibility.pendingPayment
                              ? 'Submission Fee Awaiting Admin Verification'
                              : `Non-Subscriber Submission Fee: ${eligibility.feeAmount} ETB`}
                  </div>
                  <p className="text-[11px] text-[#65736A]">
                    {eligibility.isExemptAdmin
                      ? 'Admins and SuperAdmins are exempt from all submission fees.'
                      : eligibility.hasActiveSubscription
                        ? 'Your active subscription includes unlimited free price report submissions.'
                        : eligibility.isFirstTimeFree
                          ? 'Your first price report submission is free! Subsequent reports require a subscription or per-submission fee.'
                          : eligibility.verifiedPayment
                            ? `Verified reference ${eligibility.verifiedPayment.merchantReference} will be applied to this report (single-use, no duplicate charges).`
                            : eligibility.pendingPayment
                              ? `Reference ${eligibility.pendingPayment.merchantReference} is awaiting verification. Duplicate payments are blocked.`
                              : 'Pay the one-time submission fee below or subscribe for unlimited submissions.'}
                  </p>
                </div>

                {eligibility.requiresPayment && !eligibility.canSubmitNow && (
                  <Link
                    to="/subscribe"
                    className="px-3 py-1.5 rounded-xl bg-[#178354] text-white text-[11px] font-bold hover:bg-[#105C3B] shrink-0 text-center"
                  >
                    Subscribe Instead
                  </Link>
                )}
              </div>

              {eligibility.requiresPayment && !eligibility.canSubmitNow && !eligibility.pendingPayment && (
                <div className="pt-3 border-t border-amber-200/80 space-y-2.5">
                  {feeError && (
                    <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                      {feeError}
                    </div>
                  )}
                  {feeSuccess && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px]">
                      {feeSuccess}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={feeMethod}
                      onChange={(e) => setFeeMethod(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#E1E8E2] bg-white text-xs"
                    >
                      <option value="Telebirr">Telebirr</option>
                      <option value="CBE">CBE Transfer</option>
                      <option value="Abyssinia">Bank of Abyssinia</option>
                      <option value="Awash">Awash Bank</option>
                      <option value="Dashen">Dashen Bank</option>
                    </select>
                    <input
                      type="text"
                      value={feeReference}
                      onChange={(e) => setFeeReference(e.target.value)}
                      placeholder="Transaction Reference (e.g. FT2610...)"
                      className="px-3 py-2 rounded-xl border border-[#E1E8E2] bg-white text-xs"
                    />
                    <button
                      type="button"
                      disabled={submitFeeMutation.isPending || feeReference.trim().length < 4}
                      onClick={() => submitFeeMutation.mutate()}
                      className="px-4 py-2 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                    >
                      {submitFeeMutation.isPending
                        ? 'Submitting...'
                        : `Verify ${eligibility.feeAmount} ETB Fee`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {submissionError && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs text-rose-800">
              {submissionError}
            </div>
          )}

          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-6 shadow-xs">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Row 1: Product & Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                    <Package className="w-3.5 h-3.5 text-[#65736A]" />
                    <span>Product *</span>
                  </label>
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product by name..."
                    className="w-full py-2 px-3 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:bg-white focus:border-[#178354] focus:outline-none"
                  />
                  <select
                    {...register('productId')}
                    className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none cursor-pointer"
                  >
                    <option value="">Select the product you observed...</option>
                    {products
                      ?.filter((p) =>
                        !productSearch.trim()
                          ? true
                          : p.name.toLowerCase().includes(productSearch.toLowerCase()),
                      )
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {getProductIcon(p.name)} {p.name}
                        </option>
                      ))}
                  </select>
                  <span className="text-[10px] text-[#65736A]">Select the product you observed.</span>
                  {errors.productId && (
                    <p className="text-[10px] text-rose-600">{errors.productId.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                    <DollarSign className="w-3.5 h-3.5 text-[#65736A]" />
                    <span>Price (ETB) *</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="50"
                    {...register('originalPrice', { valueAsNumber: true })}
                    className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none"
                  />
                  <span className="text-[10px] text-[#65736A]">Enter the price in Ethiopian Birr (ETB).</span>
                  {errors.originalPrice && (
                    <p className="text-[10px] text-rose-600">{errors.originalPrice.message}</p>
                  )}
                </div>
              </div>

              {/* Row 2: Unit & Market */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                      <Scale className="w-3.5 h-3.5 text-[#65736A]" />
                      <span>Unit *</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCustomUnitModal(true)}
                      className="text-[11px] font-bold text-[#178354] hover:text-[#105C3B] underline flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3 h-3" />
                      <span>Create Custom Unit</span>
                    </button>
                  </div>
                  <select
                    {...register('originalUnitId')}
                    className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none cursor-pointer"
                  >
                    <option value="">Select measurement unit...</option>
                    {units?.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.symbol}) {u.isCustom && '(Community Unit)'}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-[#65736A]">
                    Select the standard or community-created measurement unit.
                  </span>
                  {errors.originalUnitId && (
                    <p className="text-[10px] text-rose-600">{errors.originalUnitId.message}</p>
                  )}
                </div>

                <div className="space-y-1.5" ref={marketComboboxRef}>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                    <MapPin className="w-3.5 h-3.5 text-[#65736A]" />
                    <span>Market / Location *</span>
                  </label>

                  {/* Hidden form input to preserve react-hook-form integration */}
                  <input type="hidden" {...register('marketId')} />

                  {/* Searchable Combobox Input */}
                  <div className="relative">
                    <div className="relative flex items-center">
                      <Search className="w-3.5 h-3.5 text-[#8E9E94] absolute left-3 pointer-events-none" />
                      <input
                        type="text"
                        value={
                          isMarketDropdownOpen
                            ? marketSearchQuery
                            : selectedMarket
                              ? `${selectedMarket.name} — ${selectedMarket.city}`
                              : ''
                        }
                        onChange={(e) => {
                          setMarketSearchQuery(e.target.value);
                          if (!isMarketDropdownOpen) setIsMarketDropdownOpen(true);
                          setHighlightedMarketIndex(0);
                        }}
                        onFocus={() => {
                          setIsMarketDropdownOpen(true);
                          setHighlightedMarketIndex(0);
                        }}
                        onKeyDown={handleMarketInputKeyDown}
                        placeholder={
                          selectedMarket
                            ? `${selectedMarket.name} — ${selectedMarket.city}`
                            : 'Type to search markets (e.g. Arba Minch, Sikela)...'
                        }
                        className={`w-full py-2.5 pl-9 pr-16 bg-white border ${errors.marketId ? 'border-rose-300 ring-1 ring-rose-200' : 'border-[#E1E8E2]'
                          } rounded-xl text-xs text-[#17231D] placeholder:text-[#8E9E94] focus:border-[#178354] focus:outline-none cursor-pointer shadow-2xs`}
                      />
                      <div className="absolute right-2 flex items-center gap-0.5">
                        {(selectedMarket || marketSearchQuery) && (
                          <button
                            type="button"
                            onClick={handleClearMarket}
                            className="p-1 text-[#8E9E94] hover:text-[#17231D] rounded-md transition-colors cursor-pointer"
                            title="Clear market selection"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsMarketDropdownOpen((v) => !v)}
                          className="p-1 text-[#8E9E94] hover:text-[#17231D] rounded-md transition-colors cursor-pointer"
                          aria-label="Toggle market list"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${isMarketDropdownOpen ? 'rotate-180 text-[#178354]' : ''
                              }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Suggestions Dropdown Popover */}
                    {isMarketDropdownOpen && (
                      <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-[#D5EFE0] rounded-xl shadow-lg max-h-60 overflow-y-auto divide-y divide-[#F0F4F1]">
                        {filteredMarkets.length > 0 ? (
                          filteredMarkets.map((m, idx) => {
                            const isSelected = m.id === selectedMarketId;
                            const isHighlighted = idx === highlightedMarketIndex;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => handleSelectMarket(m)}
                                onMouseEnter={() => setHighlightedMarketIndex(idx)}
                                className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors cursor-pointer ${isSelected
                                  ? 'bg-[#E7F4EE] text-[#105C3B] font-semibold'
                                  : isHighlighted
                                    ? 'bg-[#F4F9F5] text-[#17231D]'
                                    : 'text-[#17231D] hover:bg-[#F8FAF7]'
                                  }`}
                              >
                                <div className="flex items-center gap-2 truncate pr-2">
                                  <MapPin
                                    className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#178354]' : 'text-[#8E9E94]'
                                      }`}
                                  />
                                  <div className="truncate">
                                    <span className="font-semibold block truncate">{m.name}</span>
                                    <span className="text-[10px] text-[#65736A] block truncate">
                                      {m.city}{m.region ? ` • ${m.region}` : ''}
                                    </span>
                                  </div>
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-[#178354] shrink-0" />
                                )}
                              </button>
                            );
                          })
                        ) : (
                          <div className="p-3 text-center space-y-2">
                            <p className="text-[11px] text-[#65736A]">
                              No markets found matching <span className="font-semibold text-[#17231D]">"{marketSearchQuery}"</span>
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setNewMarketName(marketSearchQuery);
                                setShowAddMarket(true);
                                setIsMarketDropdownOpen(false);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#178354] hover:text-[#105C3B] underline transition-colors cursor-pointer"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>Add "{marketSearchQuery}" as a new market</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#65736A]">
                      {selectedMarket
                        ? `Selected: ${selectedMarket.name} (${selectedMarket.city})`
                        : 'Type letters to search or pick from the list.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => { setShowAddMarket((v) => !v); setAddMarketError(null); }}
                      className="flex items-center gap-1 text-[10px] font-semibold text-[#178354] hover:text-[#105C3B] transition-colors cursor-pointer"
                    >
                      <PlusCircle className="w-3 h-3" />
                      <span>{showAddMarket ? 'Cancel' : "+ Can't find your market? Add it"}</span>
                    </button>
                  </div>
                  {errors.marketId && (
                    <p className="text-[10px] text-rose-600">{errors.marketId.message}</p>
                  )}

                  {/* Inline Add New Market Panel — 3 steps: form → confirm → success */}
                  {showAddMarket && (
                    <div className="mt-2 bg-[#F8FAF7] border border-[#D5EFE0] rounded-2xl p-4 space-y-3">

                      {/* Panel header */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#17231D] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#178354]" />
                          {addMarketStep === 'confirm'
                            ? 'Confirm New Market'
                            : addMarketStep === 'success'
                              ? 'Market Added Successfully!'
                              : 'Add a New Market'}
                        </span>
                        <button
                          type="button"
                          onClick={handleCloseAddMarket}
                          className="text-[#65736A] hover:text-[#17231D] transition-colors text-sm leading-none"
                          aria-label="Close add market panel"
                        >
                          ✕
                        </button>
                      </div>

                      {/* ── STEP 1: FORM ── */}
                      {addMarketStep === 'form' && (
                        <>
                          {addMarketError && (
                            <p className="text-[10px] text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">{addMarketError}</p>
                          )}
                          <div className="space-y-2.5">
                            <div>
                              <label className="text-[10px] font-semibold text-[#17231D] block mb-1">
                                Market Name <span className="text-rose-500">*</span>
                              </label>
                              <input
                                type="text"
                                value={newMarketName}
                                onChange={(e) => setNewMarketName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleProceedToConfirm();
                                  }
                                }}
                                placeholder="e.g. Kaliti Morning Market"
                                maxLength={100}
                                className="w-full py-2 px-3 bg-white border border-[#E1E8E2] rounded-lg text-xs text-[#17231D] focus:border-[#178354] focus:outline-none"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] font-semibold text-[#17231D] block mb-1">
                                  City <span className="text-rose-500">*</span>
                                </label>
                                <input
                                  type="text"
                                  value={newMarketCity}
                                  onChange={(e) => setNewMarketCity(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleProceedToConfirm();
                                    }
                                  }}
                                  placeholder="e.g. Arba Minch"
                                  maxLength={100}
                                  className="w-full py-2 px-3 bg-white border border-[#E1E8E2] rounded-lg text-xs text-[#17231D] focus:border-[#178354] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-semibold text-[#17231D] block mb-1">
                                  Region <span className="text-rose-500">*</span>
                                </label>
                                <input
                                  type="text"
                                  value={newMarketRegion}
                                  onChange={(e) => setNewMarketRegion(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleProceedToConfirm();
                                    }
                                  }}
                                  placeholder="e.g. Gamo Zone"
                                  maxLength={150}
                                  className="w-full py-2 px-3 bg-white border border-[#E1E8E2] rounded-lg text-xs text-[#17231D] focus:border-[#178354] focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold text-[#17231D] block mb-1">
                                Description <span className="text-[#65736A] font-normal">(optional)</span>
                              </label>
                              <input
                                type="text"
                                value={newMarketDescription}
                                onChange={(e) => setNewMarketDescription(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleProceedToConfirm();
                                  }
                                }}
                                placeholder="Short description of the market..."
                                maxLength={500}
                                className="w-full py-2 px-3 bg-white border border-[#E1E8E2] rounded-lg text-xs text-[#17231D] focus:border-[#178354] focus:outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={handleProceedToConfirm}
                              className="w-full py-2 px-3 bg-[#178354] hover:bg-[#105C3B] text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>Review & Add Market</span>
                            </button>
                          </div>
                        </>
                      )}

                      {/* ── STEP 2: CONFIRMATION MESSAGE & DETAILS ── */}
                      {addMarketStep === 'confirm' && (
                        <div className="space-y-3">
                          <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-900 flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold">Confirm Market Creation</p>
                              <p className="text-[10px] text-amber-800 mt-0.5">
                                Are you sure you want to add this market to MarketLens? Please verify the details below:
                              </p>
                            </div>
                          </div>

                          {/* Summary card */}
                          <div className="bg-white border border-[#D5EFE0] rounded-xl p-3 space-y-2 text-xs">
                            <div className="flex justify-between items-center py-1 border-b border-[#F0F4F1]">
                              <span className="text-[#65736A] font-medium">Market Name:</span>
                              <span className="font-bold text-[#17231D]">{newMarketName}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-[#F0F4F1]">
                              <span className="text-[#65736A] font-medium">City:</span>
                              <span className="font-bold text-[#17231D]">{newMarketCity}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-[#F0F4F1]">
                              <span className="text-[#65736A] font-medium">Region:</span>
                              <span className="font-bold text-[#17231D]">{newMarketRegion}</span>
                            </div>
                            <div className="flex justify-between items-start py-1 gap-2">
                              <span className="text-[#65736A] font-medium shrink-0">Description:</span>
                              <span className="text-[#17231D] text-right font-medium">
                                {newMarketDescription.trim() || <span className="text-[#8E9E94] italic">None provided</span>}
                              </span>
                            </div>
                          </div>

                          {addMarketError && (
                            <p className="text-[10px] text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">{addMarketError}</p>
                          )}

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setAddMarketStep('form')}
                              disabled={addMarketMutation.isPending}
                              className="flex-1 py-2 px-3 bg-white border border-[#E1E8E2] hover:bg-[#F8FAF7] text-[#17231D] rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              ← Edit
                            </button>
                            <button
                              type="button"
                              onClick={handleConfirmAddMarket}
                              disabled={addMarketMutation.isPending}
                              className="flex-1 py-2 px-3 bg-[#178354] hover:bg-[#105C3B] disabled:opacity-60 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              {addMarketMutation.isPending ? (
                                <>
                                  <span className="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  <span>Adding...</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Confirm & Add Market</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* ── STEP 3: SUCCESS MESSAGE ── */}
                      {addMarketStep === 'success' && (
                        <div className="space-y-3 text-center py-1">
                          <div className="w-10 h-10 bg-[#E7F4EE] text-[#178354] rounded-full flex items-center justify-center mx-auto">
                            <CheckCircle2 className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#17231D]">
                              "{addedMarketName}" added successfully!
                            </p>
                            <p className="text-[10px] text-[#65736A] mt-1">
                              It has been added to the system and selected in your Market / Location dropdown above.
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setAddMarketStep('form');
                                setNewMarketName('');
                                setNewMarketCity('');
                                setNewMarketRegion('');
                                setNewMarketDescription('');
                                setAddMarketError(null);
                              }}
                              className="flex-1 py-2 px-3 bg-white border border-[#E1E8E2] hover:bg-[#F8FAF7] text-[#17231D] rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              + Add Another
                            </button>
                            <button
                              type="button"
                              onClick={handleCloseAddMarket}
                              className="flex-1 py-2 px-3 bg-[#178354] hover:bg-[#105C3B] text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-xs"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 3: Observation Date */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                  <Calendar className="w-3.5 h-3.5 text-[#65736A]" />
                  <span>Observation Date *</span>
                </label>
                <input
                  type="date"
                  max={todayStr}
                  {...register('observationDate')}
                  className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none"
                />
                <span className="text-[10px] text-[#65736A]">Choose the date when you observed the price.</span>
                {errors.observationDate && (
                  <p className="text-[10px] text-rose-600">{errors.observationDate.message}</p>
                )}
              </div>

              {/* Row 4: Notes */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                    <FileText className="w-3.5 h-3.5 text-[#65736A]" />
                    <span>Notes <span className="text-[#65736A] font-normal">(optional)</span></span>
                  </label>
                  <span className="text-[10px] text-[#8E9E94]">{watchNotes.length}/500</span>
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Add additional details (e.g., product quality, packaging, special conditions...)"
                  {...register('notes')}
                  className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none resize-none"
                />
              </div>

              {/* Row 5: Supporting Evidence */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                  <UploadCloud className="w-3.5 h-3.5 text-[#65736A]" />
                  <span>Supporting Evidence <span className="text-[#65736A] font-normal">(optional)</span></span>
                </label>
                <div className="border border-dashed border-[#E1E8E2] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#F8FAF7]">
                  <div className="text-[11px] text-[#65736A] text-center sm:text-left">
                    {fileName ? (
                      <span className="font-bold text-[#178354]">{fileName}</span>
                    ) : (
                      <span>Upload a photo or document (JPG, PNG, PDF). Max 5MB.</span>
                    )}
                  </div>
                  <label className="px-4 py-1.5 bg-white border border-[#E1E8E2] hover:bg-surface-subtle text-[#17231D] text-xs font-semibold rounded-xl cursor-pointer shadow-xs transition-colors shrink-0">
                    <span>Choose File</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setFileName(file.name);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Row 6: Submit Button */}
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  mutation.isPending ||
                  Boolean(eligibility?.requiresPayment && !eligibility?.canSubmitNow)
                }
                className="w-full py-3 px-4 bg-[#178354] hover:bg-[#105C3B] disabled:bg-[#178354]/50 text-white rounded-xl text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 touch-target cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isSubmitting || mutation.isPending
                    ? 'Submitting...'
                    : eligibility?.requiresPayment && !eligibility?.canSubmitNow
                      ? 'Verify Submission Fee Above to Submit'
                      : 'Submit Price'}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Tips & Sidebar Widgets */}
        <div className="space-y-5">
          {/* Tips for better reports */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#17231D]">
              <div className="w-5 h-5 rounded-full bg-[#E7F4EE] flex items-center justify-center text-[#178354]">
                <Lightbulb className="w-3.5 h-3.5" />
              </div>
              <span>Tips for better reports</span>
            </div>

            <ul className="space-y-2 text-xs text-[#65736A]">
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#178354] shrink-0 mt-0.5" />
                <span>Use the correct unit for the product</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#178354] shrink-0 mt-0.5" />
                <span>Be as accurate as possible with the price</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#178354] shrink-0 mt-0.5" />
                <span>If it's a packaged product, include the quantity</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#178354] shrink-0 mt-0.5" />
                <span>Add a note if there are special conditions</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#178354] shrink-0 mt-0.5" />
                <span>Photos help with verification (optional)</span>
              </li>
            </ul>
          </div>

          {/* Example Submission */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#17231D]">
              <FileText className="w-4 h-4 text-[#178354]" />
              <span>Example Submission</span>
            </div>

            <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-2xl p-3.5 flex items-start gap-3">
              <span className="text-3xl">🍅</span>
              <div className="text-xs space-y-0.5">
                <span className="font-bold text-[#17231D] block">Tomatoes</span>
                <p className="text-[#65736A]">Price: <strong>50 ETB</strong></p>
                <p className="text-[#65736A]">Unit: <strong>kg</strong></p>
                <p className="text-[#65736A]">Market: <strong>Arba Minch</strong></p>
                <p className="text-[#65736A]">Date: <strong>2025-10-28</strong></p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2 text-[10px] text-amber-900 leading-relaxed">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <p>
                <strong>Note:</strong> Use the correct unit and quantity. Prices between different units cannot be compared unless a valid conversion is available.
              </p>
            </div>
          </div>

          {/* Your Recent Submissions Widget */}
          <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#17231D]">Your Recent Submissions</h2>
              <Link to="/my-reports" className="text-[10px] font-semibold text-[#178354] hover:underline flex items-center gap-0.5">
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {myReports && myReports.length > 0 ? (
                myReports.slice(0, 3).map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-1.5 border-b border-[#E1E8E2]/60 last:border-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{getProductIcon(r.product.name)}</span>
                      <div className="text-xs">
                        <span className="font-bold text-[#17231D] block">{r.product.name}</span>
                        <span className="text-[10px] text-[#65736A]">
                          {r.originalPrice.toFixed(0)} ETB/{r.originalUnit.symbol} • {r.market.name}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${r.status === 'APPROVED'
                        ? 'bg-[#E7F4EE] text-[#105C3B]'
                        : r.status === 'PENDING'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                        }`}
                    >
                      {r.status === 'APPROVED' ? 'Approved' : r.status === 'PENDING' ? 'Pending' : 'Rejected'}
                    </span>
                  </div>
                ))
              ) : (
                <>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#E1E8E2]/60">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">🍅</span>
                      <div className="text-xs">
                        <span className="font-bold text-[#17231D] block">Tomatoes</span>
                        <span className="text-[10px] text-[#65736A]">50 ETB/kg • Arba Minch</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800">
                      Pending
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#E1E8E2]/60">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">🧅</span>
                      <div className="text-xs">
                        <span className="font-bold text-[#17231D] block">Onions</span>
                        <span className="text-[10px] text-[#65736A]">35 ETB/kg • Arba Minch</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                      Approved
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">🥔</span>
                      <div className="text-xs">
                        <span className="font-bold text-[#17231D] block">Potatoes</span>
                        <span className="text-[10px] text-[#65736A]">28 ETB/kg • Arba Minch</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-100 text-rose-800">
                      Rejected
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Custom Measurement Unit Modal (Requirement 11) */}
      {showCustomUnitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white border border-[#E9E5DB] rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-[#E9E5DB] pb-3">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#105C3B]" />
                <h3 className="text-base font-bold font-serif text-[#17231D]">
                  Create Custom Measurement Unit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCustomUnitModal(false);
                  setCustomUnitError(null);
                  setCustomUnitSuccess(null);
                }}
                className="text-xs text-[#8C9A90] hover:text-[#17231D] font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#65736A] leading-relaxed">
              Define a local or specialized measurement unit (e.g. Kubaya, Jog, Enset bundle, Sini, Kesha). Custom units undergo community validation and moderator review.
            </p>

            {customUnitError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {customUnitError}
              </div>
            )}

            {customUnitSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                {customUnitSuccess}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCustomUnitError(null);
                setCustomUnitSuccess(null);
                if (!customUnitName.trim() || !customUnitSymbol.trim()) {
                  setCustomUnitError('Unit name and symbol are required.');
                  return;
                }
                if (customConversionRate <= 0) {
                  setCustomUnitError('Conversion rate must be greater than 0.');
                  return;
                }
                try {
                  await api.createCustomUnit({
                    name: customUnitName.trim(),
                    symbol: customUnitSymbol.trim(),
                    measurementType: customUnitType,
                    conversionToBase: customConversionRate,
                    description: customUnitDesc.trim() || undefined,
                  });
                  setCustomUnitSuccess('Unit submitted successfully! It is now selectable in your unit list.');
                  queryClient.invalidateQueries({ queryKey: ['units'] });
                  setTimeout(() => {
                    setShowCustomUnitModal(false);
                    setCustomUnitSuccess(null);
                    setCustomUnitName('');
                    setCustomUnitSymbol('');
                    setCustomUnitDesc('');
                  }, 2000);
                } catch (err: any) {
                  setCustomUnitError(err.message || 'Failed to submit custom unit.');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Unit Name *</label>
                  <input
                    type="text"
                    required
                    value={customUnitName}
                    onChange={(e) => setCustomUnitName(e.target.value)}
                    placeholder="e.g. Kubaya (ኩባያ)"
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Symbol / Abbr *</label>
                  <input
                    type="text"
                    required
                    value={customUnitSymbol}
                    onChange={(e) => setCustomUnitSymbol(e.target.value)}
                    placeholder="e.g. kub"
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Type *</label>
                  <select
                    value={customUnitType}
                    onChange={(e) => setCustomUnitType(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none bg-white"
                  >
                    <option value="MASS">Mass / Weight (e.g. kg)</option>
                    <option value="VOLUME">Volume / Liquid (e.g. L)</option>
                    <option value="COUNT">Count / Unit (e.g. piece)</option>
                    <option value="AREA">Area (e.g. m²)</option>
                    <option value="LENGTH">Length (e.g. meter)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">
                    Conversion to Base Unit *
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={customConversionRate}
                    onChange={(e) => setCustomConversionRate(Number(e.target.value))}
                    placeholder="e.g. 0.25 (1 kubaya = 0.25 kg)"
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#17231D] block mb-1">Description & Local Context</label>
                <textarea
                  rows={2}
                  value={customUnitDesc}
                  onChange={(e) => setCustomUnitDesc(e.target.value)}
                  placeholder="e.g. Standard coffee can used for grains and pulses in Southern markets (~250g)"
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomUnitModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#17231D] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Save & Apply Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
