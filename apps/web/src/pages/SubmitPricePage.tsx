import React, { useState, useMemo } from 'react';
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

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const {
    register,
    handleSubmit,
    watch,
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

  const mutation = useMutation({
    mutationFn: (data: FormValues) => api.createPriceReport(data),
    onSuccess: (data) => {
      setSubmittedReport(data);
      setSubmissionError(null);
      queryClient.invalidateQueries({ queryKey: ['recentReports'] });
      queryClient.invalidateQueries({ queryKey: ['myReports'] });
      queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
    },
    onError: (err: ApiError) => {
      setSubmissionError(err.message || 'Failed to submit report. Please review the form.');
    },
  });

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
            <p>Your report will be reviewed by our moderation team before it appears in public comparisons.</p>
          </div>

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
                  <select
                    {...register('productId')}
                    className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none cursor-pointer"
                  >
                    <option value="">Select the product you observed...</option>
                    {products?.map((p) => (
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
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                    <Scale className="w-3.5 h-3.5 text-[#65736A]" />
                    <span>Unit *</span>
                  </label>
                  <select
                    {...register('originalUnitId')}
                    className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none cursor-pointer"
                  >
                    <option value="">Select measurement unit...</option>
                    {units?.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.symbol})
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-[#65736A]">Select the measurement unit.</span>
                  {errors.originalUnitId && (
                    <p className="text-[10px] text-rose-600">{errors.originalUnitId.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#17231D]">
                    <MapPin className="w-3.5 h-3.5 text-[#65736A]" />
                    <span>Market / Location *</span>
                  </label>
                  <select
                    {...register('marketId')}
                    className="w-full py-2.5 px-3 bg-white border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#178354] focus:outline-none cursor-pointer"
                  >
                    <option value="">Select market location...</option>
                    {markets?.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.city}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-[#65736A]">Select the market where you observed the price.</span>
                  {errors.marketId && (
                    <p className="text-[10px] text-rose-600">{errors.marketId.message}</p>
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
                disabled={isSubmitting || mutation.isPending}
                className="w-full py-3 px-4 bg-[#178354] hover:bg-[#105C3B] disabled:bg-[#178354]/50 text-white rounded-xl text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 touch-target"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting || mutation.isPending ? 'Submitting...' : 'Submit Price'}</span>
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
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        r.status === 'APPROVED'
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
    </div>
  );
};
