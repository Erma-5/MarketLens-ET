import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Shield,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Eye,
  Check,
  X,
  ArrowRight,
  TrendingUp,
  FileText,
  User,
  Filter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/common/Modal';

// Mock/fallback datasets matching Screenshot 2
const PENDING_REPORTS_DATA = [
  {
    id: 'pr-1',
    product: 'Tomatoes',
    icon: '🍅',
    market: 'Arba Minch',
    price: 120.0,
    unit: 'kg',
    date: 'Oct 28, 2025',
    submittedBy: 'user7',
    notes: 'Price rose sharply today at Sikela Central stall #14 due to temporary road blockage.',
  },
  {
    id: 'pr-2',
    product: 'Onions',
    icon: '🧅',
    market: 'Zeway',
    price: 85.0,
    unit: 'kg',
    date: 'Oct 27, 2025',
    submittedBy: 'user3',
    notes: 'Imported red onions from Wolayta Sodo route.',
  },
  {
    id: 'pr-3',
    product: 'Cooking Oil',
    icon: '🛢️',
    market: 'Arba Minch',
    price: 180.0,
    unit: 'L',
    date: 'Oct 27, 2025',
    submittedBy: 'user11',
    notes: 'Sunflower oil 1-liter bottle, sealed brand.',
  },
  {
    id: 'pr-4',
    product: 'Potatoes',
    icon: '🥔',
    market: 'Chencha',
    price: 45.0,
    unit: 'kg',
    date: 'Oct 26, 2025',
    submittedBy: 'user5',
    notes: 'Freshly dug organic highland potatoes, medium size.',
  },
  {
    id: 'pr-5',
    product: 'Rice',
    icon: '🌾',
    market: 'Arba Minch',
    price: 70.0,
    unit: 'kg',
    date: 'Oct 26, 2025',
    submittedBy: 'user9',
    notes: 'Re-bagged white long grain grain.',
  },
];

const RECENT_MODERATION = [
  {
    id: 'm-1',
    time: 'Oct 28, 2025 14:20',
    action: 'Approved',
    actionColor: 'bg-[#E7F4EE] text-[#105C3B]',
    product: 'Tomatoes',
    market: 'Arba Minch',
    by: 'admin1',
    reason: 'Valid price and unit',
  },
  {
    id: 'm-2',
    time: 'Oct 28, 2025 13:45',
    action: 'Rejected',
    actionColor: 'bg-[#FDE8E8] text-[#BC1C21]',
    product: 'Rice',
    market: 'Zeway',
    by: 'moderator2',
    reason: 'Duplicate report',
  },
  {
    id: 'm-3',
    time: 'Oct 28, 2025 12:30',
    action: 'Needs Correction',
    actionColor: 'bg-[#FFF4E5] text-[#B76E00]',
    product: 'Cooking Oil',
    market: 'Chencha',
    by: 'moderator1',
    reason: 'Missing quantity',
  },
  {
    id: 'm-4',
    time: 'Oct 28, 2025 11:15',
    action: 'Approved',
    actionColor: 'bg-[#E7F4EE] text-[#105C3B]',
    product: 'Onions',
    market: 'Gamo Gofa',
    by: 'admin1',
    reason: 'Valid and consistent',
  },
];

const UNUSUAL_PRICE_FLAGS = [
  {
    id: 'f-1',
    product: 'Tomatoes',
    icon: '🍅',
    market: 'Arba Minch',
    price: '250.00',
    flag: 'High',
    flagColor: 'bg-[#FDE8E8] text-[#BC1C21]',
    date: 'Oct 27, 2025',
  },
  {
    id: 'f-2',
    product: 'Rice',
    icon: '🌾',
    market: 'Zeway',
    price: '35.00',
    flag: 'Low',
    flagColor: 'bg-[#E0F2FE] text-[#0369A1]',
    date: 'Oct 25, 2025',
  },
  {
    id: 'f-3',
    product: 'Onions',
    icon: '🧅',
    market: 'Chencha',
    price: '220.00',
    flag: 'High',
    flagColor: 'bg-[#FDE8E8] text-[#BC1C21]',
    date: 'Oct 24, 2025',
  },
  {
    id: 'f-4',
    product: 'Potatoes',
    icon: '🥔',
    market: 'Gamo Gofa',
    price: '12.00',
    flag: 'Low',
    flagColor: 'bg-[#E0F2FE] text-[#0369A1]',
    date: 'Oct 22, 2025',
  },
];

const AUDIT_LOGS_SAMPLE = [
  {
    id: 'a-1',
    time: 'Oct 28, 2025 14:32',
    actor: 'admin1',
    action: 'APPROVE',
    actionColor: 'bg-[#E7F4EE] text-[#105C3B]',
    entity: 'price_report',
    details: 'ID: #2456',
  },
  {
    id: 'a-2',
    time: 'Oct 28, 2025 14:20',
    actor: 'moderator2',
    action: 'REJECT',
    actionColor: 'bg-[#FDE8E8] text-[#BC1C21]',
    entity: 'price_report',
    details: 'ID: #2455',
  },
  {
    id: 'a-3',
    time: 'Oct 28, 2025 13:10',
    actor: 'admin1',
    action: 'UPDATE',
    actionColor: 'bg-[#FFF4E5] text-[#B76E00]',
    entity: 'product',
    details: 'ID: #12',
  },
  {
    id: 'a-4',
    time: 'Oct 28, 2025 11:45',
    actor: 'admin1',
    action: 'CREATE',
    actionColor: 'bg-[#E0F2FE] text-[#0369A1]',
    entity: 'market',
    details: 'ID: #6',
  },
];

const PRICE_TREND_APPROVED = [
  { date: 'Oct 1', tomatoes: 38, onions: 30, potatoes: 18, rice: 62 },
  { date: 'Oct 7', tomatoes: 42, onions: 32, potatoes: 20, rice: 68 },
  { date: 'Oct 14', tomatoes: 44, onions: 35, potatoes: 22, rice: 72 },
  { date: 'Oct 21', tomatoes: 46, onions: 36, potatoes: 25, rice: 85 },
  { date: 'Oct 28', tomatoes: 50, onions: 35, potatoes: 28, rice: 98 },
];

const STATUS_DONUT_DATA = [
  { name: 'Approved', value: 286, color: '#105C3B', percent: '84.6%' },
  { name: 'Pending', value: 12, color: '#F59E0B', percent: '3.6%' },
  { name: 'Rejected', value: 34, color: '#EF4444', percent: '10.1%' },
  { name: 'Needs Correction', value: 8, color: '#0EA5E9', percent: '2.4%' },
];

export const AdminDashboardPage: React.FC = () => {
  const { isStaff, isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [targetStatus, setTargetStatus] = useState<'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION'>('APPROVED');
  const [moderationReason, setModerationReason] = useState<string>('');
  const [viewDetailsReport, setViewDetailsReport] = useState<any | null>(null);

  // Live queries
  const { data: apiPending, refetch: refetchPending } = useQuery({
    queryKey: ['pendingReports'],
    queryFn: () => api.getPendingReports(),
    enabled: isStaff,
  });

  const { data: apiSummary } = useQuery({
    queryKey: ['platformSummary'],
    queryFn: () => api.getSummary(),
    enabled: isStaff,
  });

  // Moderation mutation
  const moderateMutation = useMutation({
    mutationFn: (vars: { id: string; status: string; reason?: string }) =>
      api.moderateReport(vars.id, {
        status: vars.status,
        moderationReason: vars.reason,
      }),
    onSuccess: () => {
      setSelectedReport(null);
      setModerationReason('');
      queryClient.invalidateQueries({ queryKey: ['pendingReports'] });
      queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
    },
  });

  const handleOpenAction = (report: any, status: 'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION') => {
    setSelectedReport(report);
    setTargetStatus(status);
    setModerationReason(
      status === 'APPROVED' ? 'Verified price report matches local market expectations.' : '',
    );
  };

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    moderateMutation.mutate({
      id: selectedReport.id,
      status: targetStatus,
      reason: moderationReason,
    });
  };

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#105C3B] flex items-center justify-center text-white shadow-xs">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">
              Admin & Moderation Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#65736A]">
              Review reports, manage data, and ensure information quality.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#65736A]">
          <span>Last updated Oct 28, 2025 • 14:32</span>
          <button
            onClick={() => refetchPending()}
            className="p-1.5 rounded-lg border border-[#E1E8E2] bg-white hover:bg-[#F0F4F1] transition-all"
            title="Refresh dashboard"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#105C3B]" />
          </button>
        </div>
      </div>

      {/* Top 4 KPI Metric Cards (Image 2) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pending Reports */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-[#105C3B]/30 transition-all flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF8E7] text-[#B76E00] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#65736A]">Pending Reports</div>
              <div className="text-2xl font-black text-[#17231D]">
                {apiSummary?.pendingReports ?? 12}
              </div>
              <div className="text-[10px] text-[#B76E00]">Require review</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C9A90]" />
        </div>

        {/* Approved Reports */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-[#105C3B]/30 transition-all flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#65736A]">Approved Reports</div>
              <div className="text-2xl font-black text-[#17231D]">
                {apiSummary?.approvedReports ?? 286}
              </div>
              <div className="text-[10px] text-[#105C3B]">Publicly visible</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C9A90]" />
        </div>

        {/* Rejected Reports */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-[#105C3B]/30 transition-all flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDE8E8] text-[#BC1C21] flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#65736A]">Rejected Reports</div>
              <div className="text-2xl font-black text-[#17231D]">34</div>
              <div className="text-[10px] text-[#BC1C21]">Not published</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C9A90]" />
        </div>

        {/* Needs Correction */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-[#105C3B]/30 transition-all flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF8E7] text-[#B76E00] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#65736A]">Needs Correction</div>
              <div className="text-2xl font-black text-[#17231D]">8</div>
              <div className="text-[10px] text-[#B76E00]">Require updates</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C9A90]" />
        </div>
      </div>

      {/* Main Grid: Left Column (approx 68%), Right Column (approx 32%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Pending Reports Table Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#F0F4F1]">
              <h3 className="text-sm font-bold text-[#17231D]">Pending Reports</h3>
              <button className="text-xs text-[#105C3B] font-semibold hover:underline flex items-center gap-1">
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-3 px-3">#</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Market</th>
                    <th className="py-3 px-3">Price (ETB)</th>
                    <th className="py-3 px-2">Unit</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Submitted by</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {PENDING_REPORTS_DATA.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3 px-3 text-[#65736A]">{idx + 1}</td>
                      <td className="py-3 px-4 font-semibold text-[#17231D]">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{item.icon}</span>
                          <span>{item.product}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#17231D]">{item.market}</td>
                      <td className="py-3 px-3 font-bold text-[#17231D]">
                        {item.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-[#65736A]">{item.unit}</td>
                      <td className="py-3 px-3 text-[#65736A]">{item.date}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#65736A]">
                        {item.submittedBy}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Approve Button */}
                          <button
                            onClick={() => handleOpenAction(item, 'APPROVED')}
                            className="p-1 rounded-md bg-[#E7F4EE] hover:bg-[#C5E8D6] text-[#105C3B] transition-colors"
                            title="Approve Report"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          {/* Reject Button */}
                          <button
                            onClick={() => handleOpenAction(item, 'REJECTED')}
                            className="p-1 rounded-md bg-[#FDE8E8] hover:bg-[#FBD5D5] text-[#BC1C21] transition-colors"
                            title="Reject Report"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          {/* View details */}
                          <button
                            onClick={() => setViewDetailsReport(item)}
                            className="p-1 rounded-md bg-[#F0F4F1] hover:bg-[#E1E8E2] text-[#65736A] transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Price Trend Overview & Quality Info */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">
                Price Trend Overview{' '}
                <span className="font-normal text-[#65736A]">(Approved Reports)</span>
              </h3>
              {/* Legend dots */}
              <div className="flex items-center gap-3 text-[10px] text-[#65736A]">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                  <span>Tomatoes</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#105C3B]" />
                  <span>Onions</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  <span>Potatoes</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                  <span>Rice</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Chart */}
              <div className="md:col-span-8 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={PRICE_TREND_APPROVED}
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
                      domain={[0, 125]}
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
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="tomatoes"
                      stroke="#EF4444"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="onions"
                      stroke="#105C3B"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="potatoes"
                      stroke="#F59E0B"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="rice"
                      stroke="#2563EB"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Data Quality Side-box */}
              <div className="md:col-span-4 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl p-3.5 space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#17231D]">
                    <span className="w-2 h-2 rounded-full bg-[#105C3B]" />
                    <span>Data Quality</span>
                  </div>
                  <p className="text-[11px] text-[#65736A] leading-snug">
                    <strong className="text-[#105C3B]">84.6%</strong> of reports are approved and
                    verified.
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E1E8E2] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#17231D]">
                    <Clock className="w-3.5 h-3.5 text-[#65736A]" />
                    <span>Last 7 days</span>
                  </div>
                  <div className="text-[11px] text-[#65736A]">
                    <span className="font-semibold text-[#17231D]">32</span> new reports
                  </div>
                  <div className="text-[11px] text-[#B76E00]">
                    <span className="font-semibold">8</span> pending review
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Moderation Activity Table */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#F0F4F1]">
              <h3 className="text-sm font-bold text-[#17231D]">Recent Moderation Activity</h3>
              <button className="text-xs text-[#105C3B] font-semibold hover:underline flex items-center gap-1">
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Market</th>
                    <th className="py-3 px-3">By</th>
                    <th className="py-3 px-4">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {RECENT_MODERATION.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3 px-4 text-[#65736A] font-mono text-[11px]">{m.time}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${m.actionColor}`}
                        >
                          {m.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#17231D]">{m.product}</td>
                      <td className="py-3 px-4 text-[#17231D]">{m.market}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#65736A]">{m.by}</td>
                      <td className="py-3 px-4 text-[#65736A]">{m.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Donut Breakdown, Unusual Price Flags, Recent Audit Log */}
        <div className="lg:col-span-4 space-y-6">
          {/* Reports by Status Donut Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Reports by Status</h3>

            <div className="flex items-center justify-between gap-4">
              {/* Donut Container */}
              <div className="relative w-32 h-32 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={STATUS_DONUT_DATA}
                      innerRadius={36}
                      outerRadius={56}
                      dataKey="value"
                      paddingAngle={3}
                    >
                      {STATUS_DONUT_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-xs font-bold text-[#17231D]">338</span>
                  <span className="text-[9px] text-[#65736A]">Total Reports</span>
                </div>
              </div>

              {/* Legend List */}
              <div className="space-y-1.5 text-xs flex-1">
                {STATUS_DONUT_DATA.map((d, i) => (
                  <div key={i} className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-[#17231D]">{d.name}</span>
                    </div>
                    <div className="font-semibold text-[#17231D]">
                      {d.value}{' '}
                      <span className="text-[10px] text-[#65736A] font-normal">({d.percent})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Unusual Price Flags Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-[#17231D] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#B76E00]" />
                <span>Unusual Price Flags</span>
              </h3>
              <button className="text-[11px] font-semibold text-[#105C3B] hover:underline flex items-center gap-0.5">
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {UNUSUAL_PRICE_FLAGS.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between text-xs pb-2 border-b border-[#F0F4F1] last:border-0 last:pb-0"
                >
                  <div className="flex items-center gap-2">
                    <span>{f.icon}</span>
                    <div>
                      <div className="font-semibold text-[#17231D]">{f.product}</div>
                      <div className="text-[10px] text-[#65736A]">{f.market}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#17231D]">{f.price}</div>
                    <span
                      className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${f.flagColor}`}
                    >
                      {f.flag}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Log (Recent) Card */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-[#17231D]">Audit Log (Recent)</h3>
              <button className="text-[11px] font-semibold text-[#105C3B] hover:underline flex items-center gap-0.5">
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {AUDIT_LOGS_SAMPLE.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between pb-2 border-b border-[#F0F4F1] last:border-0 last:pb-0"
                >
                  <div>
                    <div className="font-semibold text-[#17231D]">{log.actor}</div>
                    <div className="text-[10px] text-[#65736A]">{log.time}</div>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${log.actionColor}`}
                    >
                      {log.action}
                    </span>
                    <span className="font-mono text-[10px] text-[#65736A]">{log.details}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Action Dialog Modal */}
      {selectedReport && (
        <Modal
          isOpen={!!selectedReport}
          onClose={() => setSelectedReport(null)}
          title={`Moderate Report: ${selectedReport.product}`}
        >
          <form onSubmit={handleConfirmAction} className="space-y-4">
            <div className="p-3 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs space-y-1">
              <div>
                <strong>Report:</strong> {selectedReport.product} ({selectedReport.price} ETB/
                {selectedReport.unit})
              </div>
              <div>
                <strong>Market:</strong> {selectedReport.market}
              </div>
              <div>
                <strong>Date:</strong> {selectedReport.date}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#17231D]">Action Decision</label>
              <select
                value={targetStatus}
                onChange={(e: any) => setTargetStatus(e.target.value)}
                className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#17231D]"
              >
                <option value="APPROVED">Approve (Publish to benchmarks)</option>
                <option value="REJECTED">Reject (Decline submission)</option>
                <option value="NEEDS_CORRECTION">Request Correction (Notify author)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#17231D]">
                Moderation Notes / Reason
              </label>
              <textarea
                value={moderationReason}
                onChange={(e) => setModerationReason(e.target.value)}
                placeholder="Explain the validation rationale..."
                rows={3}
                className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs text-[#17231D]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E1E8E2]">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="px-3 py-1.5 border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#65736A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#105C3B] text-white rounded-xl text-xs font-semibold hover:bg-[#0c472d]"
              >
                Confirm Moderation
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Details Modal */}
      {viewDetailsReport && (
        <Modal
          isOpen={!!viewDetailsReport}
          onClose={() => setViewDetailsReport(null)}
          title={`Observation Details: ${viewDetailsReport.product}`}
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl">
              <div>
                <span className="text-[10px] text-[#65736A] block">Product</span>
                <span className="font-bold text-[#17231D]">
                  {viewDetailsReport.icon} {viewDetailsReport.product}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#65736A] block">Reported Price</span>
                <span className="font-bold text-[#105C3B]">
                  {viewDetailsReport.price.toFixed(2)} ETB / {viewDetailsReport.unit}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#65736A] block">Market</span>
                <span className="font-medium text-[#17231D]">{viewDetailsReport.market}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#65736A] block">Submitted By</span>
                <span className="font-mono text-[#17231D]">{viewDetailsReport.submittedBy}</span>
              </div>
            </div>

            {viewDetailsReport.notes && (
              <div className="p-3 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl space-y-1">
                <span className="text-[10px] text-[#65736A] block uppercase font-semibold">
                  Contributor Notes
                </span>
                <p className="text-xs text-[#17231D] leading-relaxed">{viewDetailsReport.notes}</p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewDetailsReport(null)}
                className="px-4 py-2 bg-[#105C3B] text-white rounded-xl text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminDashboardPage;
