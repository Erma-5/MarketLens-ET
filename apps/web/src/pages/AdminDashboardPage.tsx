
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
  CreditCard,
  DollarSign,
  Users,
  Search,
  Zap,
  Image as ImageIcon,
  Upload,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  MoveUp,
  MoveDown,
  Edit3,
  MapPin,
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
import { AdminCommunicationsPanel } from '../components/admin/AdminCommunicationsPanel';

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
  const { user, isStaff, isAdmin, isLoading, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [targetStatus, setTargetStatus] = useState<'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION'>('APPROVED');
  const [moderationReason, setModerationReason] = useState<string>('');
  const [viewDetailsReport, setViewDetailsReport] = useState<any | null>(null);

  const [activeTab, setActiveTab] = useState<
    | 'moderation'
    | 'subscriptions'
    | 'payments'
    | 'tasks'
    | 'hero-images'
    | 'communications'
    | 'wholesale-leads'
    | 'registered-users'
    | 'promotions'
  >('moderation');
  const [userSearch, setUserSearch] = useState('');
  const [editingAddressUser, setEditingAddressUser] = useState<any | null>(null);
  const [editAddress1, setEditAddress1] = useState('');
  const [editAddress2, setEditAddress2] = useState('');
  const [editingFullUser, setEditingFullUser] = useState<any | null>(null);
  const [fullEditForm, setFullEditForm] = useState<any>({});
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: api.getCategories,
  });
  const [userRejectReasons, setUserRejectReasons] = useState<Record<string, string>>({});
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED'>('ALL');
  const [b2bRejectInputs, setB2BRejectInputs] = useState<Record<string, string>>({});
  const [subSearch, setSubSearch] = useState<string>('');
  const [planPrice, setPlanPrice] = useState<number>(200);
  const [planDuration, setPlanDuration] = useState<number>(30);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState<boolean>(false);
  const [planMessage, setPlanMessage] = useState<string | null>(null);

  const [pendingActionPayment, setPendingActionPayment] = useState<any | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState<string>('');
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [viewReceiptModalUrl, setViewReceiptModalUrl] = useState<string | null>(null);

  // Hero Images admin state
  const [heroImages, setHeroImages] = useState<any[]>([]);
  const [heroImagesLoading, setHeroImagesLoading] = useState(false);
  const [heroImageError, setHeroImageError] = useState<string | null>(null);
  const [heroImageSuccess, setHeroImageSuccess] = useState<string | null>(null);
  const [isAddingHeroImage, setIsAddingHeroImage] = useState(false);
  const [heroImageForm, setHeroImageForm] = useState({ imageUrl: '', title: '', order: 1 });
  const heroFileInputRef = useRef<HTMLInputElement>(null);
  const [deleteConfirmImage, setDeleteConfirmImage] = useState<any | null>(null);
  const [isDeletingHeroImage, setIsDeletingHeroImage] = useState(false);
  const [isModerating, setIsModerating] = useState(false);

  // Clickable KPI modal state
  const [kpiModal, setKpiModal] = useState<{
    type:
    | 'pending-reports'
    | 'approved-reports'
    | 'rejected-reports'
    | 'needs-correction'
    | 'subscribers'
    | 'active-subscriptions'
    | 'pending-payments'
    | 'revenue';
    title: string;
    subtitle: string;
    data?: any;
  } | null>(null);
  const [kpiModalLoading, setKpiModalLoading] = useState(false);
  const [kpiModalData, setKpiModalData] = useState<any[]>([]);

  // 3-Step Confirmation Modal State (Task 1)
  const [threeStepModal, setThreeStepModal] = useState<{
    isOpen: boolean;
    step: 1 | 2 | 3;
    action: 'APPROVE' | 'REJECT' | 'NEEDS_CORRECTION' | 'DELETE' | 'RESTORE';
    report: any;
    reason: string;
    confirmPhrase: string;
    isExecuting: boolean;
  }>({
    isOpen: false,
    step: 1,
    action: 'APPROVE',
    report: null,
    reason: '',
    confirmPhrase: '',
    isExecuting: false,
  });

  // Task assignment state (Task 10 - Super Admin)
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskType, setNewTaskType] = useState('PRICE_REPORT_REVIEW');
  const [newTaskPriority, setNewTaskPriority] = useState('NORMAL');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [isCreatingTask, setIsCreatingTask] = useState(false);

  // Tasks and Staff Queries (Task 10)
  const { data: apiPending, refetch: refetchPending } = useQuery({
    queryKey: ['pendingReports'],
    queryFn: () => api.getPendingReports(),
    enabled: isStaff,
  });

  const { data: adminTasksList, refetch: refetchAdminTasks } = useQuery({
    queryKey: ['adminTasks'],
    queryFn: () => api.getAdminTasks(),
    enabled: isStaff,
  });

  const { data: adminStaffList } = useQuery({
    queryKey: ['adminStaff'],
    queryFn: () => api.getAdminStaff(),
    enabled: isStaff,
  });

  const { data: adminB2BInquiries, refetch: refetchAdminB2B } = useQuery({
    queryKey: ['adminB2BInquiries'],
    queryFn: () => api.getAdminB2BInquiries(),
    enabled: isAdmin,
  });

  const reviewB2BMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      rejectionReason,
    }: {
      id: string;
      decision: 'APPROVE' | 'REJECT';
      rejectionReason?: string;
    }) => api.reviewB2BInquiry(id, { decision, rejectionReason }),
    onSuccess: () => {
      refetchAdminB2B();
      refetchAllPayments();
    },
  });

  // All Payments Query (Task 8)
  const [paymentsFilterStatus, setPaymentsFilterStatus] = useState<string>('');
  const [paymentsSearch, setPaymentsSearch] = useState<string>('');
  const { data: allPaymentsData, refetch: refetchAllPayments } = useQuery({
    queryKey: ['adminAllPayments', paymentsFilterStatus, paymentsSearch],
    queryFn: () => api.getAdminAllPayments({ status: paymentsFilterStatus || undefined, search: paymentsSearch || undefined }),
    enabled: isAdmin,
  });

  React.useEffect(() => {
    if ((user?.role as string) === 'SUPER_ADMIN' || user?.email === 'ermiasgesgis@gmail.com') {
      setIsSuperAdmin(true);
    }
  }, [user]);

  const { data: pendingPaymentsData, refetch: refetchPendingPayments } = useQuery({
    queryKey: ['adminPendingPayments'],
    queryFn: () => api.getAdminPendingPayments(),
    enabled: isAdmin,
  });

  const handleApprovePayment = async (paymentId: string) => {
    try {
      setIsProcessingPayment(true);
      await api.adminApprovePayment(paymentId);
      refetchPendingPayments();
      refetchAdminSubs();
      setPendingActionPayment(null);
    } catch (err: any) {
      alert(err.message || 'Failed to approve payment');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleRejectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingActionPayment) return;
    try {
      setIsProcessingPayment(true);
      await api.adminRejectPayment(pendingActionPayment.id, rejectReasonInput || 'Invalid transaction reference');
      refetchPendingPayments();
      refetchAdminSubs();
      setPendingActionPayment(null);
      setRejectReasonInput('');
    } catch (err: any) {
      alert(err.message || 'Failed to reject payment');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const { data: apiSummary } = useQuery({
    queryKey: ['platformSummary'],
    queryFn: () => api.getSummary(),
    enabled: isStaff,
  });

  const { data: adminSubsData, refetch: refetchAdminSubs } = useQuery({
    queryKey: ['adminSubscriptions', subSearch],
    queryFn: () => api.getAdminSubscriptions({ search: subSearch || undefined }),
    enabled: isAdmin,
  });

  const { data: registeredUsersData, refetch: refetchRegisteredUsers } = useQuery({
    queryKey: ['adminRegisteredUsers'],
    queryFn: () => api.getAdminRegisteredUsers(150),
    enabled: isAdmin,
  });

  const { data: promotionRequests, refetch: refetchPromotions } = useQuery({
    queryKey: ['superAdminPromotions'],
    queryFn: () => api.getPromotionRequests(),
    enabled: isSuperAdmin,
  });

  const reviewPromotionMutation = useMutation({
    mutationFn: (vars: { id: string; decision: 'APPROVE' | 'REJECT' }) =>
      api.reviewPromotionRequest(vars.id, vars.decision),
    onSuccess: () => {
      refetchPromotions();
    },
  });

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (
      tabParam === 'registered-users' ||
      tabParam === 'wholesale-leads' ||
      tabParam === 'payments' ||
      tabParam === 'moderation' ||
      tabParam === 'subscriptions' ||
      tabParam === 'tasks' ||
      tabParam === 'communications' ||
      tabParam === 'hero-images'
    ) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (
      isAdmin &&
      activeTab === 'registered-users' &&
      (registeredUsersData?.unreadRegistrationAlerts ?? 0) > 0
    ) {
      api
        .markAdminRegistrationAlertsRead()
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ['adminRegisteredUsers'] });
        })
        .catch(() => { });
    }
  }, [isAdmin, activeTab, registeredUsersData?.unreadRegistrationAlerts, queryClient]);

  const updateFullUserMutation = useMutation({
    mutationFn: (vars: { userId: string; body: any }) =>
      api.updateAdminUserFullInfo(vars.userId, vars.body),
    onSuccess: () => {
      setEditingFullUser(null);
      refetchRegisteredUsers();
    },
  });

  const updateAddressMutation = useMutation({
    mutationFn: (vars: { userId: string; address1: string; address2?: string }) =>
      api.updateAdminVendorAddress(vars.userId, {
        address1: vars.address1,
        address2: vars.address2,
      }),
    onSuccess: () => {
      setEditingAddressUser(null);
      refetchRegisteredUsers();
    },
  });

  const reviewUserMutation = useMutation({
    mutationFn: (vars: { userId: string; action: 'APPROVE' | 'REJECT'; reason?: string }) =>
      api.reviewAdminRegisteredUser(vars.userId, {
        action: vars.action,
        reason: vars.reason,
      }),
    onSuccess: () => {
      refetchRegisteredUsers();
    },
  });

  const removeUserMutation = useMutation({
    mutationFn: (userId: string) => api.removeAdminRegisteredUser(userId),
    onSuccess: () => {
      refetchRegisteredUsers();
    },
  });

  const handleUpdatePlanConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminSubsData?.plans || adminSubsData.plans.length === 0) return;
    try {
      setIsUpdatingPlan(true);
      setPlanMessage(null);
      const planId = adminSubsData.plans[0].id;
      await api.adminUpdatePlan(planId, { price: planPrice, durationDays: planDuration });
      setPlanMessage('Subscription plan updated successfully!');
      refetchAdminSubs();
    } catch (err: any) {
      setPlanMessage(err.message || 'Failed to update plan configuration');
    } finally {
      setIsUpdatingPlan(false);
    }
  };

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

  // Hero Images CRUD helpers
  const loadHeroImages = async () => {
    setHeroImagesLoading(true);
    setHeroImageError(null);
    try {
      const res = await api.getAdminHeroImages();
      const imgs = (res as any)?.value ?? (Array.isArray(res) ? res : []);
      setHeroImages(imgs);
    } catch (err: any) {
      setHeroImageError(err.message || 'Failed to load hero images');
    } finally {
      setHeroImagesLoading(false);
    }
  };

  React.useEffect(() => {
    if (isAdmin && activeTab === 'hero-images') {
      loadHeroImages();
    }
  }, [isAdmin, activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setHeroImageError('Please choose a valid image file (JPG, PNG, WebP, GIF, etc.)');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setHeroImageError('Image file size must be less than 20MB');
      return;
    }
    setHeroImageError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      // Optimize image resolution via canvas to keep transfer fast and lightweight
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1280;
        const maxHeight = 850;
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setHeroImageForm((prev) => ({
            ...prev,
            imageUrl: compressed,
          }));
        } else {
          setHeroImageForm((prev) => ({
            ...prev,
            imageUrl: rawDataUrl,
          }));
        }
      };
      img.onerror = () => {
        setHeroImageForm((prev) => ({
          ...prev,
          imageUrl: rawDataUrl,
        }));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleClearSelectedImage = () => {
    setHeroImageForm((prev) => ({ ...prev, imageUrl: '' }));
    if (heroFileInputRef.current) {
      heroFileInputRef.current.value = '';
    }
  };

  const handleAddHeroImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroImageForm.imageUrl.trim()) {
      setHeroImageError('Please select a photo to upload');
      return;
    }
    setIsAddingHeroImage(true);
    setHeroImageError(null);
    setHeroImageSuccess(null);
    try {
      await api.createHeroImage({
        imageUrl: heroImageForm.imageUrl.trim(),
        title: heroImageForm.title.trim() || undefined,
        order: heroImages.length + 1,
      });
      setHeroImageForm({ imageUrl: '', title: '', order: heroImages.length + 2 });
      if (heroFileInputRef.current) {
        heroFileInputRef.current.value = '';
      }
      setHeroImageSuccess('Photo added successfully to homepage carousel!');
      await loadHeroImages();
    } catch (err: any) {
      setHeroImageError(err.message || 'Failed to add photo');
    } finally {
      setIsAddingHeroImage(false);
    }
  };

  const handleToggleHeroImageActive = async (img: any) => {
    try {
      await api.updateHeroImage(img.id, { isActive: !img.isActive });
      await loadHeroImages();
    } catch (err: any) {
      setHeroImageError(err.message || 'Failed to toggle image');
    }
  };

  const handleMoveHeroImage = async (img: any, direction: 'up' | 'down') => {
    const sorted = [...heroImages].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((i) => i.id === img.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const swapImg = sorted[swapIdx];
    try {
      await Promise.all([
        api.updateHeroImage(img.id, { order: swapImg.order }),
        api.updateHeroImage(swapImg.id, { order: img.order }),
      ]);
      await loadHeroImages();
    } catch (err: any) {
      setHeroImageError(err.message || 'Failed to reorder images');
    }
  };

  const handleConfirmDeleteHeroImage = async () => {
    if (!deleteConfirmImage) return;
    setIsDeletingHeroImage(true);
    try {
      await api.deleteHeroImage(deleteConfirmImage.id);
      setDeleteConfirmImage(null);
      setHeroImageSuccess('Photo deleted successfully from homepage carousel.');
      await loadHeroImages();
    } catch (err: any) {
      setHeroImageError(err.message || 'Failed to delete photo');
    } finally {
      setIsDeletingHeroImage(false);
    }
  };

  const extractUnitString = (r: any): string => {
    if (typeof r?.unit === 'string') return r.unit;
    if (typeof r?.originalUnit?.symbol === 'string') return r.originalUnit.symbol;
    if (typeof r?.originalUnit?.name === 'string') return r.originalUnit.name;
    if (typeof r?.product?.canonicalUnit?.symbol === 'string') return r.product.canonicalUnit.symbol;
    if (typeof r?.product?.canonicalUnit?.name === 'string') return r.product.canonicalUnit.name;
    if (typeof r?.product?.canonicalUnit === 'string') return r.product.canonicalUnit;
    return 'kg';
  };

  const pendingReportsList = useMemo(() => {
    const raw = (apiPending as any)?.value ?? apiPending;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((r: any) => ({
        id: r.id,
        product: typeof r.product?.name === 'string' ? r.product.name : (typeof r.product === 'string' ? r.product : 'Produce'),
        icon: '🌿',
        market: r.market?.name ? `${r.market.name} (${r.market.city || ''})` : (typeof r.market === 'string' ? r.market : 'Market'),
        price: Number(r.originalPrice || r.price || 0),
        unit: extractUnitString(r),
        date: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : (r.date || 'Recent'),
        submittedBy: r.contributor?.displayName || r.contributor?.email || r.submittedBy || 'Contributor',
        notes: (typeof r.moderationReason === 'string' && r.moderationReason) || (typeof r.contributorNotes === 'string' && r.contributorNotes) || (typeof r.notes === 'string' && r.notes) || 'Price submitted via contributor portal.',
        status: String(r.status || 'PENDING'),
        raw: r,
      }));
    }
    return [];
  }, [apiPending]);

  const handleOpenAction = (report: any, status: 'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION') => {
    setSelectedReport(report);
    setTargetStatus(status);
    setModerationReason(
      status === 'APPROVED' ? 'Verified price report matches local market expectations.' : '',
    );
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    setIsModerating(true);
    try {
      await api.moderateReport(selectedReport.id, {
        status: targetStatus,
        moderationReason: moderationReason.trim() || undefined,
      });
      setSelectedReport(null);
      setModerationReason('');
      queryClient.invalidateQueries({ queryKey: ['pendingReports'] });
      queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
      await refetchPending();
    } catch (err: any) {
      alert(err.message || 'Failed to moderate report');
    } finally {
      setIsModerating(false);
    }
  };

  // KPI modal data loaders
  const handleOpenKpiReports = async (
    type: 'pending-reports' | 'approved-reports' | 'rejected-reports' | 'needs-correction',
    status?: string,
  ) => {
    const titles = {
      'pending-reports': {
        title: 'Pending Reports Queue',
        subtitle: 'Observations awaiting moderation triage and price verification',
      },
      'approved-reports': {
        title: 'Approved Reports',
        subtitle: 'Verified price observations published and visible across regional commodity charts',
      },
      'rejected-reports': {
        title: 'Rejected Reports',
        subtitle: 'Price submissions declined during moderation with recorded rejection reasons',
      },
      'needs-correction': {
        title: 'Needs Correction Reports',
        subtitle: 'Observations sent back to contributors with requested adjustments',
      },
    };

    setKpiModal({
      type,
      title: titles[type].title,
      subtitle: titles[type].subtitle,
    });
    setKpiModalLoading(true);
    try {
      if (type === 'pending-reports') {
        const res = await api.getPendingReports();
        const items = (res as any)?.value ?? (Array.isArray(res) ? res : []);
        setKpiModalData(items.length > 0 ? items : pendingReportsList);
      } else {
        const res = await api.getAdminReports({ status });
        const items = (res as any)?.value ?? (Array.isArray(res) ? res : []);
        setKpiModalData(items);
      }
    } catch {
      setKpiModalData([]);
    } finally {
      setKpiModalLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-[#105C3B] animate-spin" />
        <p className="text-sm font-semibold text-[#65736A]">Loading administrative session…</p>
      </div>
    );
  }

  if (!isAuthenticated || !isStaff) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 bg-white border border-[#E1E8E2] rounded-2xl shadow-sm text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Shield className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-[#17231D]">Administrator Sign-In Required</h2>
        <p className="text-xs text-[#65736A] leading-relaxed">
          The Admin Dashboard is restricted to MarketLens staff, moderators, and system administrators. Please sign in with your administrative credentials.
        </p>
        <div className="p-3.5 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-left text-xs space-y-1.5 text-[#17231D]">
          <span className="font-bold block text-[11px] text-[#105C3B] uppercase tracking-wide">
            Default Admin Credentials
          </span>
          <div className="flex justify-between">
            <span className="text-[#65736A]">Email:</span>
            <span className="font-mono font-semibold">admin@marketlens.et</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#65736A]">Password:</span>
            <span className="font-mono font-semibold">Admin@12345</span>
          </div>
        </div>
        <div className="pt-2">
          <Link
            to="/login"
            className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold shadow-2xs transition-colors"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="bg-white border border-[#E1E8E2] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#105C3B] flex items-center justify-center text-white shadow-xs shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#17231D] tracking-tight">
                Admin & Moderation Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-[#65736A]">
                Prioritized operations: review reports, verify payments, manage subscriptions, and send announcements.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#65736A]">
            {isAdmin && (
              <Link
                to="/admin/notifications"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E7F4EE] text-[#105C3B] font-bold hover:bg-[#D5EFE0] transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Notification Center</span>
              </Link>
            )}
            <span className="hidden md:inline text-[11px]">
              Updated {new Date().toLocaleTimeString()}
            </span>
            <button
              onClick={() => {
                refetchPending();
                if (isAdmin) {
                  refetchAdminSubs();
                  refetchAllPayments();
                }
                refetchAdminTasks();
              }}
              className="p-2 rounded-xl border border-[#E1E8E2] bg-white hover:bg-[#F0F4F1] transition-all cursor-pointer"
              title="Refresh dashboard"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#105C3B]" />
            </button>
          </div>
        </div>

        {/* Executive Quick-Overview Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#F0F4F1]">
          <button
            type="button"
            onClick={() => setActiveTab('moderation')}
            className="text-left p-3 rounded-2xl bg-[#FAFBF9] border border-[#E1E8E2] hover:border-[#105C3B] transition-all cursor-pointer"
          >
            <span className="text-[11px] font-semibold text-[#65736A] block">Pending Reports</span>
            <span className="text-xl font-black text-[#17231D]">{apiPending?.length ?? 0}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className="text-left p-3 rounded-2xl bg-[#FAFBF9] border border-[#E1E8E2] hover:border-[#105C3B] transition-all cursor-pointer"
          >
            <span className="text-[11px] font-semibold text-[#65736A] block">Open Tasks</span>
            <span className="text-xl font-black text-amber-700">
              {Array.isArray(adminTasksList)
                ? adminTasksList.filter((t: any) => t.status !== 'COMPLETED').length
                : 0}
            </span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className="text-left p-3 rounded-2xl bg-[#FAFBF9] border border-[#E1E8E2] hover:border-[#105C3B] transition-all cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-[#65736A] block">Billing & Payments</span>
              <span className="text-xs font-bold text-[#105C3B] mt-1 inline-block">
                Verify Transfers &rarr;
              </span>
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('registered-users');
                setSearchParams({ tab: 'registered-users' });
              }}
              className="text-left p-3 rounded-2xl bg-[#FAFBF9] border border-[#E1E8E2] hover:border-[#105C3B] transition-all cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-[#65736A] block">Registered Users & Vendors</span>
              <span className="text-xl font-black text-[#105C3B]">
                {registeredUsersData?.users?.length ?? 0}
              </span>
              <span className="text-[10px] font-bold text-[#105C3B] block mt-0.5">
                View Full Info &rarr;
              </span>
            </button>
          )}
        </div>

        {/* Responsive Tab Navigation */}
        {isAdmin && (
          <div className="flex flex-wrap gap-1.5 bg-[#F0F4F1] p-1.5 rounded-2xl border border-[#E1E8E2]">
            <button
              onClick={() => setActiveTab('moderation')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer ${activeTab === 'moderation'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              Moderation {apiPending?.length ? `(${apiPending.length})` : ''}
            </button>
            <button
              onClick={() => setActiveTab('subscriptions')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'subscriptions'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Subscriptions & Chapa</span>
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'payments'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Payments & Verification</span>
            </button>
            <button
              onClick={() => setActiveTab('tasks')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'tasks'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isSuperAdmin ? 'Super Admin Tasks' : 'Work Assignments'}</span>
            </button>
            <button
              onClick={() => setActiveTab('communications')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'communications'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Communications</span>
            </button>
            <button
              onClick={() => setActiveTab('wholesale-leads')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'wholesale-leads'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                Wholesale Leads
                {Array.isArray(adminB2BInquiries) &&
                  adminB2BInquiries.filter((i: any) => i.status === 'PENDING_ADMIN_REVIEW').length > 0
                  ? ` (${adminB2BInquiries.filter((i: any) => i.status === 'PENDING_ADMIN_REVIEW').length})`
                  : ''}
              </span>
            </button>
            <button
              onClick={() => {
                setActiveTab('registered-users');
                setSearchParams({ tab: 'registered-users' });
              }}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'registered-users'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Registered Users</span>
              {(registeredUsersData?.unreadRegistrationAlerts ?? 0) > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                  {registeredUsersData?.unreadRegistrationAlerts}
                </span>
              )}
            </button>
            {isSuperAdmin && (
              <button
                onClick={() => setActiveTab('promotions')}
                className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'promotions'
                  ? 'bg-[#105C3B] text-white shadow-2xs'
                  : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                  }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  Promotions
                  {Array.isArray(promotionRequests) &&
                    promotionRequests.filter((p: any) => p.promotionStatus === 'PENDING_SUPERADMIN').length > 0
                    ? ` (${promotionRequests.filter((p: any) => p.promotionStatus === 'PENDING_SUPERADMIN').length})`
                    : ''}
                </span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('hero-images')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'hero-images'
                ? 'bg-[#105C3B] text-white shadow-2xs'
                : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/60'
                }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Homepage Images</span>
            </button>
          </div>
        )}
      </div>

      {/* Tab Switch View */}
      {activeTab === 'promotions' && isSuperAdmin ? (
        <div className="bg-white border border-[#E1E8E2] rounded-3xl p-6 shadow-xs space-y-4">
          <div className="border-b border-[#F0F4F1] pb-4">
            <h2 className="text-base font-bold text-[#17231D]">
              SuperAdmin Promotion Priority Verification
            </h2>
            <p className="text-xs text-[#65736A]">
              Approve or reject Featured Ad placement. Approved ads appear at the top of the marketplace; rejected ads remain in normal market listing order.
            </p>
          </div>
          {Array.isArray(promotionRequests) && promotionRequests.length > 0 ? (
            <div className="space-y-3">
              {promotionRequests.map((ad: any) => (
                <div
                  key={ad.id}
                  className="p-4 rounded-2xl border border-[#E1E8E2] bg-[#FAFBF9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#17231D]">{ad.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ad.promotionStatus === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ad.promotionStatus === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                          }`}
                      >
                        {ad.promotionStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#65736A]">
                      Vendor: {ad.vendorProfile?.businessName} • Product: {ad.product?.name} • Market: {ad.market?.name} • Price: {Number(ad.price).toFixed(2)} ETB
                    </p>
                  </div>
                  {ad.promotionStatus === 'PENDING_SUPERADMIN' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={reviewPromotionMutation.isPending}
                        onClick={() =>
                          reviewPromotionMutation.mutate({ id: ad.id, decision: 'APPROVE' })
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#105C3B] hover:bg-[#0D4A2F] text-white text-xs font-bold cursor-pointer"
                      >
                        Approve Top Placement
                      </button>
                      <button
                        type="button"
                        disabled={reviewPromotionMutation.isPending}
                        onClick={() =>
                          reviewPromotionMutation.mutate({ id: ad.id, decision: 'REJECT' })
                        }
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Reject (Normal Order)
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#65736A] py-6 text-center">
              No promotion priority requests yet.
            </p>
          )}
        </div>
      ) : activeTab === 'registered-users' && isAdmin ? (
        <div className="bg-white border border-[#E1E8E2] rounded-3xl p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F0F4F1] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#17231D] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#105C3B]" />
                <span>Registered Users & Vendor Addresses</span>
              </h2>
              <p className="text-xs text-[#65736A]">
                Review newly registered Customers and Vendors, fix spelling errors in manually entered addresses, or reject/remove accounts.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#65736A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, business..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-3">
            {(registeredUsersData?.users || [])
              .filter((u: any) => {
                if (!userSearch.trim()) return true;
                const q = userSearch.toLowerCase();
                return (
                  u.displayName?.toLowerCase().includes(q) ||
                  u.email?.toLowerCase().includes(q) ||
                  u.vendorProfile?.businessName?.toLowerCase().includes(q) ||
                  u.vendorProfile?.address1?.toLowerCase().includes(q)
                );
              })
              .map((u: any) => (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl border border-[#E1E8E2] bg-[#FAFBF9] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#17231D]">{u.displayName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F4EC] text-[#105C3B]">
                        {u.role === 'VENDOR' ? 'Vendor / Shop Owner' : u.role === 'USER' ? 'Customer / Shopper' : u.role}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.accountStatus === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                          }`}
                      >
                        {u.accountStatus}
                      </span>
                      {u.vendorProfile?.verificationStatus && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          Vendor: {u.vendorProfile.verificationStatus}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#65736A]">
                      {u.email} • Registered {new Date(u.createdAt).toLocaleString()}
                    </p>

                    {u.vendorProfile && (
                      <div className="text-xs text-[#17231D] space-y-1.5 pt-1">
                        <p>
                          <strong>Business:</strong> {u.vendorProfile.businessName} •{' '}
                          <strong>Phone:</strong> {u.vendorProfile.contactPhone}
                        </p>
                        <p>
                          <strong>Address 1:</strong> {u.vendorProfile.address1 || '—'}
                          {u.vendorProfile.address2 ? ` | Address 2: ${u.vendorProfile.address2}` : ''}
                        </p>
                        {Array.isArray(u.vendorProfile.advertisements) &&
                          u.vendorProfile.advertisements.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-[#E1E8E2] space-y-1.5">
                              <p className="text-[11px] font-bold text-[#105C3B] uppercase">
                                Vendor Products ({u.vendorProfile.advertisements.length})
                              </p>
                              <div className="space-y-1.5">
                                {u.vendorProfile.advertisements.map((ad: any) => (
                                  <div
                                    key={ad.id}
                                    className="p-2.5 rounded-xl bg-white border border-[#E1E8E2] text-[11px] space-y-0.5"
                                  >
                                    <div className="font-bold text-[#17231D]">
                                      {ad.product?.name || ad.title} — {Number(ad.price).toFixed(2)} ETB
                                      <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800">
                                        {ad.status}
                                      </span>
                                    </div>
                                    <div className="text-[#65736A]">
                                      <strong>Category:</strong> {ad.product?.category?.name || '—'} •{' '}
                                      <strong>Trade Name:</strong> {ad.tradeName || u.vendorProfile.businessName} •{' '}
                                      <strong>Address:</strong> {ad.address || ad.market?.name || '—'}
                                    </div>
                                    <div className="text-[#65736A]">
                                      <strong>Stock:</strong> {ad.availableQuantity}{' '}
                                      {ad.stockType === 'BY_PIECE' ? 'pieces (by piece)' : 'units (by quantity)'} •{' '}
                                      <strong>Grade:</strong> {ad.customQualityLabel || ad.qualityGrade} •{' '}
                                      <strong>Condition:</strong> {ad.condition}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                    )}

                    {(u.mapLink || u.vendorProfile?.mapLink) && (
                      <a
                        href={u.vendorProfile?.mapLink || u.mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#105C3B] hover:underline"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>View Map Link</span>
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFullUser(u);
                          setFullEditForm({
                            displayName: u.displayName || '',
                            email: u.email || '',
                            role: u.role || 'USER',
                            mapLink: u.vendorProfile?.mapLink || u.mapLink || '',
                            businessName: u.vendorProfile?.businessName || '',
                            contactPhone: u.vendorProfile?.contactPhone || '',
                            address1: u.vendorProfile?.address1 || '',
                            address2: u.vendorProfile?.address2 || '',
                            products: (u.vendorProfile?.advertisements || []).map((ad: any) => ({
                              adId: ad.id,
                              productName: ad.product?.name || ad.title || 'Product',
                              categoryName: ad.product?.category?.name || '',
                            })),
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl border border-[#105C3B] bg-[#E6F4EC] hover:bg-[#D5EFE0] text-xs font-bold text-[#105C3B] flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Full Info</span>
                      </button>
                    )}
                    {u.vendorProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddressUser(u);
                          setEditAddress1(u.vendorProfile.address1 || '');
                          setEditAddress2(u.vendorProfile.address2 || '');
                        }}
                        className="px-3 py-1.5 rounded-xl border border-[#E1E8E2] bg-white hover:bg-[#F0F4F1] text-xs font-semibold text-[#17231D] flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Address</span>
                      </button>
                    )}

                    {u.role !== 'SUPER_ADMIN' && u.id !== user?.id && (
                      <>
                        {u.accountStatus !== 'ACTIVE' ||
                          u.vendorProfile?.verificationStatus === 'PENDING_VERIFICATION' ? (
                          <button
                            type="button"
                            onClick={() =>
                              reviewUserMutation.mutate({ userId: u.id, action: 'APPROVE' })
                            }
                            disabled={reviewUserMutation.isPending}
                            className="px-3 py-1.5 rounded-xl bg-[#105C3B] hover:bg-[#0D4A2F] text-white text-xs font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                        ) : null}

                        <input
                          type="text"
                          value={userRejectReasons[u.id] || ''}
                          onChange={(e) =>
                            setUserRejectReasons((prev) => ({ ...prev, [u.id]: e.target.value }))
                          }
                          placeholder="Rejection reason (optional)"
                          className="px-2.5 py-1.5 text-xs bg-white border border-[#E1E8E2] rounded-xl w-40"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            reviewUserMutation.mutate({
                              userId: u.id,
                              action: 'REJECT',
                              reason: userRejectReasons[u.id],
                            })
                          }
                          disabled={reviewUserMutation.isPending}
                          className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Reject
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Permanently remove user "${u.displayName}" (${u.email})?`,
                              )
                            ) {
                              removeUserMutation.mutate(u.id);
                            }
                          }}
                          disabled={removeUserMutation.isPending}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
          </div>

          {/* Edit Full User Info Modal (SuperAdmin) */}
          {editingFullUser && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white border border-[#E1E8E2] rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#17231D]">
                    Edit Full User Info ({editingFullUser.displayName})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingFullUser(null)}
                    className="p-1 rounded-lg hover:bg-[#F0F4F1] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#65736A] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={fullEditForm.displayName || ''}
                      onChange={(e) => setFullEditForm((f: any) => ({ ...f, displayName: e.target.value }))}
                      className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#65736A] mb-1">Email</label>
                    <input
                      type="email"
                      value={fullEditForm.email || ''}
                      onChange={(e) => setFullEditForm((f: any) => ({ ...f, email: e.target.value }))}
                      className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#65736A] mb-1">Role</label>
                    <select
                      value={fullEditForm.role || 'USER'}
                      onChange={(e) => setFullEditForm((f: any) => ({ ...f, role: e.target.value }))}
                      className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl bg-white"
                    >
                      <option value="USER">Customer / Shopper (USER)</option>
                      <option value="VENDOR">Vendor / Shop Owner (VENDOR)</option>
                      <option value="MODERATOR">Moderator</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#65736A] mb-1">Map Link</label>
                    <input
                      type="url"
                      value={fullEditForm.mapLink || ''}
                      onChange={(e) => setFullEditForm((f: any) => ({ ...f, mapLink: e.target.value }))}
                      className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl"
                    />
                  </div>
                  {editingFullUser.vendorProfile && (
                    <>
                      <div>
                        <label className="block font-semibold text-[#65736A] mb-1">Business Name</label>
                        <input
                          type="text"
                          value={fullEditForm.businessName || ''}
                          onChange={(e) => setFullEditForm((f: any) => ({ ...f, businessName: e.target.value }))}
                          className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#65736A] mb-1">Phone</label>
                        <input
                          type="text"
                          value={fullEditForm.contactPhone || ''}
                          onChange={(e) => setFullEditForm((f: any) => ({ ...f, contactPhone: e.target.value }))}
                          className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#65736A] mb-1">Address 1</label>
                        <input
                          type="text"
                          value={fullEditForm.address1 || ''}
                          onChange={(e) => setFullEditForm((f: any) => ({ ...f, address1: e.target.value }))}
                          className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#65736A] mb-1">Address 2</label>
                        <input
                          type="text"
                          value={fullEditForm.address2 || ''}
                          onChange={(e) => setFullEditForm((f: any) => ({ ...f, address2: e.target.value }))}
                          className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl"
                        />
                      </div>
                      {Array.isArray(fullEditForm.products) && fullEditForm.products.length > 0 && (
                        <div className="pt-2 border-t border-[#E1E8E2] space-y-2">
                          <label className="block font-bold text-[#105C3B] text-[11px] uppercase">
                            Vendor Products — Category
                          </label>
                          {fullEditForm.products.map((prod: any, idx: number) => (
                            <div key={prod.adId || idx} className="space-y-1">
                              <label className="block text-[11px] font-semibold text-[#65736A]">
                                {prod.productName} (Category)
                              </label>
                              <select
                                value={prod.categoryName || ''}
                                onChange={(e) =>
                                  setFullEditForm((f: any) => ({
                                    ...f,
                                    products: f.products.map((p: any, i: number) =>
                                      i === idx ? { ...p, categoryName: e.target.value } : p
                                    ),
                                  }))
                                }
                                className="w-full px-3 py-2 border border-[#E1E8E2] rounded-xl bg-white"
                              >
                                <option value="">Select category...</option>
                                {categories.map((cat: any) => (
                                  <option key={cat.id} value={cat.name}>
                                    {cat.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingFullUser(null)}
                    className="px-4 py-2 rounded-xl border border-[#E1E8E2] text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={updateFullUserMutation.isPending}
                    onClick={() =>
                      updateFullUserMutation.mutate({
                        userId: editingFullUser.id,
                        body: fullEditForm,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-[#105C3B] text-white text-xs font-bold cursor-pointer"
                  >
                    {updateFullUserMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Vendor Address Modal */}
          {editingAddressUser && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white border border-[#E1E8E2] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#17231D]">
                    Edit Vendor Address ({editingAddressUser.vendorProfile?.businessName})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingAddressUser(null)}
                    className="p-1 rounded-lg hover:bg-[#F0F4F1] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#65736A]">
                  Correct any spelling errors. This updates both the vendor profile and the shared address picklist.
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#65736A] mb-1">
                      Address 1 *
                    </label>
                    <input
                      type="text"
                      value={editAddress1}
                      onChange={(e) => setEditAddress1(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#65736A] mb-1">
                      Address 2 (Optional)
                    </label>
                    <input
                      type="text"
                      value={editAddress2}
                      onChange={(e) => setEditAddress2(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingAddressUser(null)}
                    className="px-4 py-2 rounded-xl border border-[#E1E8E2] text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={updateAddressMutation.isPending || !editAddress1.trim()}
                    onClick={() =>
                      updateAddressMutation.mutate({
                        userId: editingAddressUser.id,
                        address1: editAddress1,
                        address2: editAddress2,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-[#105C3B] text-white text-xs font-bold cursor-pointer"
                  >
                    {updateAddressMutation.isPending ? 'Saving...' : 'Save Address'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'wholesale-leads' && isAdmin ? (
        <div className="bg-white border border-[#E1E8E2] rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F0F4F1] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#17231D]">
                Wholesale Inquiry & Lead Verification
              </h2>
              <p className="text-xs text-[#65736A]">
                Verify organization details and payment before approving leads to vendors and unlocking direct chat.
              </p>
            </div>
            <button
              type="button"
              onClick={() => refetchAdminB2B()}
              className="px-3 py-1.5 rounded-xl border border-[#E1E8E2] text-xs font-bold text-[#105C3B] hover:bg-[#F8FAF7] self-start cursor-pointer"
            >
              Refresh Leads
            </button>
          </div>

          {!adminB2BInquiries || adminB2BInquiries.length === 0 ? (
            <p className="text-xs text-[#65736A] py-8 text-center">
              No wholesale inquiries submitted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {adminB2BInquiries.map((inq: any) => (
                <div
                  key={inq.id}
                  className="p-4 rounded-2xl border border-[#E1E8E2] bg-[#FAFBF9] flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#17231D]">
                        {inq.organizationName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${inq.status === 'APPROVED_DISPATCHED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inq.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                          }`}
                      >
                        {inq.status.replace(/_/g, ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-[#E1E8E2] text-[#17231D]">
                        Payment: {inq.paymentStatus}
                      </span>
                    </div>
                    <div className="text-[#49574F]">
                      Product: <strong>{inq.product?.name}</strong> • Quantity:{' '}
                      <strong>{Number(inq.quantity)}</strong> • Phone:{' '}
                      <strong>{inq.contactPhone}</strong>
                    </div>
                    <div className="text-[11px] text-[#65736A]">
                      Submitted by: {inq.user?.displayName} ({inq.user?.email})
                      {inq.payment && (
                        <>
                          {' '}
                          • Ref: <strong>{inq.payment.merchantReference}</strong> (
                          {inq.payment.paymentMethod}, {Number(inq.payment.amount)} ETB)
                        </>
                      )}
                    </div>
                  </div>

                  {inq.status === 'PENDING_ADMIN_REVIEW' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <input
                        type="text"
                        placeholder="Rejection reason (if rejecting)"
                        value={b2bRejectInputs[inq.id] || ''}
                        onChange={(e) =>
                          setB2BRejectInputs((prev) => ({ ...prev, [inq.id]: e.target.value }))
                        }
                        className="px-3 py-1.5 rounded-xl border border-[#E1E8E2] bg-white text-xs"
                      />
                      <button
                        type="button"
                        disabled={reviewB2BMutation.isPending}
                        onClick={() =>
                          reviewB2BMutation.mutate({ id: inq.id, decision: 'APPROVE' })
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white font-bold cursor-pointer"
                      >
                        Approve & Dispatch
                      </button>
                      <button
                        type="button"
                        disabled={
                          reviewB2BMutation.isPending ||
                          !(b2bRejectInputs[inq.id] || '').trim()
                        }
                        onClick={() =>
                          reviewB2BMutation.mutate({
                            id: inq.id,
                            decision: 'REJECT',
                            rejectionReason: (b2bRejectInputs[inq.id] || '').trim(),
                          })
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'communications' && isAdmin ? (
        <AdminCommunicationsPanel />
      ) : activeTab === 'hero-images' && isAdmin ? (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center shrink-0">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#17231D]">Homepage Image Carousel</h2>
                <p className="text-xs text-[#65736A]">Manage the rotating images shown on the homepage hero section.</p>
              </div>
            </div>
            <button
              onClick={loadHeroImages}
              disabled={heroImagesLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E1E8E2] bg-white hover:bg-[#F0F4F1] text-xs font-semibold text-[#105C3B] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${heroImagesLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Feedback alerts */}
          {heroImageError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
              <XCircle className="w-4 h-4 shrink-0" />
              {heroImageError}
              <button onClick={() => setHeroImageError(null)} className="ml-auto cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          {heroImageSuccess && (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {heroImageSuccess}
              <button onClick={() => setHeroImageSuccess(null)} className="ml-auto cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Add Photo Form */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 shadow-2xs">
            <h3 className="text-sm font-bold text-[#17231D] mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#105C3B]" />
              Add Photo
            </h3>
            <form onSubmit={handleAddHeroImage} className="space-y-4">
              {/* Image Picker */}
              <div>
                <input
                  ref={heroFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="hidden"
                  id="hero-photo-file-input"
                />

                {!heroImageForm.imageUrl ? (
                  <div
                    onClick={() => heroFileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#C5D5CB] hover:border-[#105C3B] rounded-2xl p-6 text-center cursor-pointer transition-all bg-[#F8FAF8] hover:bg-[#F0F8F3] group select-none"
                  >
                    <div className="w-12 h-12 rounded-xl bg-white text-[#105C3B] border border-[#E1E8E2] group-hover:border-[#105C3B] flex items-center justify-center mx-auto mb-2 shadow-2xs transition-colors">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-[#17231D]">
                      Click to choose a photo
                    </p>
                    <p className="text-[11px] text-[#65736A] mt-0.5">
                      JPG, PNG, WebP or GIF from your device (Max 10MB)
                    </p>
                  </div>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden border border-[#E1E8E2] bg-[#17231D] max-w-sm">
                    <img
                      src={heroImageForm.imageUrl}
                      alt="Selected preview"
                      className="w-full h-44 object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end justify-between p-3">
                      <span className="text-[11px] font-semibold text-white drop-shadow-sm flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Photo ready
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => heroFileInputRef.current?.click()}
                          className="px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white text-[#17231D] text-[11px] font-bold shadow-2xs transition-colors cursor-pointer"
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={handleClearSelectedImage}
                          className="p-1 rounded-lg bg-red-600/90 hover:bg-red-600 text-white shadow-2xs transition-colors cursor-pointer"
                          title="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Short Title (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-[#65736A] mb-1">
                  Short Title <span className="text-[#8E9E94] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={heroImageForm.title}
                  onChange={(e) => setHeroImageForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Merkato Grain Market"
                  className="w-full px-3 py-2 rounded-xl border border-[#E1E8E2] text-xs text-[#17231D] bg-[#F8FAF8] focus:outline-none focus:ring-2 focus:ring-[#105C3B]/30 focus:border-[#105C3B] transition-all"
                />
              </div>

              {/* Submit */}
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isAddingHeroImage || !heroImageForm.imageUrl}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#105C3B] text-white rounded-xl text-xs font-bold hover:bg-[#0d4a2e] transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAddingHeroImage ? 'Adding Photo…' : 'Add Photo'}
                </button>
              </div>
            </form>
          </div>

          {/* Images List */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-2xs overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E1E8E2] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#17231D]">
                Current Images
                <span className="ml-2 text-xs font-normal text-[#65736A]">({heroImages.length} total)</span>
              </h3>
              <span className="text-[10px] text-[#65736A] bg-[#F0F4F1] px-2 py-0.5 rounded-full">Auto-rotates every 2s on homepage</span>
            </div>

            {heroImagesLoading ? (
              <div className="p-10 flex flex-col items-center gap-3 text-[#65736A]">
                <RefreshCw className="w-6 h-6 animate-spin text-[#105C3B]" />
                <span className="text-xs">Loading images…</span>
              </div>
            ) : heroImages.length === 0 ? (
              <div className="p-10 flex flex-col items-center gap-3 text-[#65736A]">
                <ImageIcon className="w-8 h-8 opacity-30" />
                <p className="text-xs text-center">No hero images added yet.<br />Add your first image using the form above.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#E1E8E2]">
                {[...heroImages]
                  .sort((a, b) => a.order - b.order)
                  .map((img: any, idx: number, arr: any[]) => (
                    <div key={img.id} className="flex items-center gap-4 px-5 py-4 hover:bg-[#F8FAF8] transition-colors">
                      {/* Thumbnail */}
                      <div className="w-20 h-14 rounded-xl overflow-hidden border border-[#E1E8E2] shrink-0 bg-[#F0F4F1]">
                        <img
                          src={img.imageUrl}
                          alt={img.title || `Slide ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.opacity = '0.3'; }}
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#17231D] truncate">
                          {img.title || <span className="text-[#A0B0A8] italic">No caption</span>}
                        </p>
                        <p className="text-[10px] text-[#65736A] truncate mt-0.5">
                          {img.imageUrl.startsWith('data:') ? 'Uploaded Photo' : img.imageUrl}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-[10px] font-semibold text-[#65736A] bg-[#F0F4F1] px-1.5 py-0.5 rounded-md">
                            Order #{img.order}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${img.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                            {img.isActive ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        {/* Move Up */}
                        <button
                          onClick={() => handleMoveHeroImage(img, 'up')}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg hover:bg-[#E7F4EE] text-[#65736A] hover:text-[#105C3B] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          title="Move up"
                        >
                          <MoveUp className="w-3.5 h-3.5" />
                        </button>
                        {/* Move Down */}
                        <button
                          onClick={() => handleMoveHeroImage(img, 'down')}
                          disabled={idx === arr.length - 1}
                          className="p-1.5 rounded-lg hover:bg-[#E7F4EE] text-[#65736A] hover:text-[#105C3B] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          title="Move down"
                        >
                          <MoveDown className="w-3.5 h-3.5" />
                        </button>
                        {/* Toggle Active */}
                        <button
                          onClick={() => handleToggleHeroImageActive(img)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${img.isActive ? 'hover:bg-amber-50 text-amber-600' : 'hover:bg-emerald-50 text-emerald-600'}`}
                          title={img.isActive ? 'Hide image' : 'Show image'}
                        >
                          {img.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                        </button>
                        {/* Delete */}
                        <button
                          onClick={() => setDeleteConfirmImage(img)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-[#65736A] hover:text-red-600 transition-colors cursor-pointer"
                          title="Delete image"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Tips */}
          <div className="bg-[#E7F4EE] border border-emerald-200 rounded-2xl p-4">
            <p className="text-xs font-bold text-[#105C3B] mb-1">💡 Tips for best results</p>
            <ul className="text-[11px] text-[#2D6A4A] space-y-1 list-disc list-inside">
              <li>Upload landscape photos (at least 600×400 px) for optimal appearance.</li>
              <li>Recommended photo aspect ratio: 16:9, 4:3, or 3:2.</li>
              <li>Photos automatically cycle every 2 seconds on the homepage hero section.</li>
              <li>Use the Up/Down buttons above to rearrange which photo shows first.</li>
              <li>Click the Toggle button to temporarily hide any photo without deleting it.</li>
            </ul>
          </div>
        </div>
      ) : activeTab === 'subscriptions' && isAdmin ? (
        <div className="space-y-6">
          {/* Subscription & Chapa Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => {
                setKpiModal({
                  type: 'subscribers',
                  title: 'All Subscribers Overview',
                  subtitle: 'Registered users across all subscription tiers',
                  data: adminSubsData?.subscriptions || [],
                });
              }}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs flex items-center justify-between hover:border-[#105C3B]/40 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Total Subscribers</div>
                  <div className="text-2xl font-black text-[#17231D]">
                    {adminSubsData?.metrics?.totalSubscribers ?? 0}
                  </div>
                  <div className="text-[10px] text-[#105C3B] font-semibold">Click to view list &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-[#105C3B] group-hover:translate-x-0.5 transition-all" />
            </div>

            <div
              onClick={() => {
                setKpiModal({
                  type: 'active-subscriptions',
                  title: 'Active Premium Subscribers',
                  subtitle: 'Subscribers with active access and unexpired durations',
                  data: (adminSubsData?.subscriptions || []).filter((s: any) => s.status === 'ACTIVE'),
                });
              }}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs flex items-center justify-between hover:border-emerald-500/40 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Active Subscriptions</div>
                  <div className="text-2xl font-black text-[#17231D]">
                    {adminSubsData?.metrics?.activeSubscriptions ?? 0}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold">Click to view active &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all" />
            </div>

            <div
              onClick={() => {
                setKpiModal({
                  type: 'pending-payments',
                  title: 'Pending Payments Awaiting Verification',
                  subtitle: 'Manual transfers and deposits awaiting administrator review',
                  data: pendingPaymentsData?.items || [],
                });
              }}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs flex items-center justify-between hover:border-amber-500/40 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Pending Payments</div>
                  <div className="text-2xl font-black text-[#17231D]">
                    {adminSubsData?.metrics?.pendingPayments ?? 0}
                  </div>
                  <div className="text-[10px] text-amber-700 font-semibold">Click to review queue &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-amber-700 group-hover:translate-x-0.5 transition-all" />
            </div>

            <div
              onClick={() => {
                setKpiModal({
                  type: 'revenue',
                  title: 'Total Subscription Revenue Analytics',
                  subtitle: 'Detailed revenue breakdown by plan and payment channel',
                  data: adminSubsData?.metrics,
                });
              }}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs flex items-center justify-between hover:border-[#105C3B]/40 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Total Subscription Revenue</div>
                  <div className="text-2xl font-black text-[#105C3B]">
                    {(adminSubsData?.metrics?.totalRevenueEtb ?? 0).toLocaleString()} ETB
                  </div>
                  <div className="text-[10px] text-[#65736A] font-semibold">Click for breakdown &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-[#105C3B] group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>

          {/* Pending Payment Verification Table */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#F0F4F1]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-[#17231D]">
                  Pending Payment Verification Queue ({pendingPaymentsData?.items?.length || 0})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => refetchPendingPayments()}
                className="text-xs text-[#105C3B] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Queue
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-2.5 px-3">Subscriber</th>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3">Reference / Txn Code</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Plan</th>
                    <th className="py-2.5 px-3">Receipt</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {pendingPaymentsData?.items && pendingPaymentsData.items.length > 0 ? (
                    pendingPaymentsData.items.map((payment: any) => (
                      <tr key={payment.id} className="hover:bg-[#F8FAF7]">
                        <td className="py-3 px-3">
                          <span className="font-semibold text-[#17231D] block">
                            {payment.user?.displayName || 'User'}
                          </span>
                          <span className="text-[10px] text-[#65736A]">{payment.user?.email}</span>
                        </td>
                        <td className="py-3 px-3 font-medium text-[#17231D] capitalize">
                          {payment.paymentMethod || 'Manual'}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#17231D] bg-gray-50/80 rounded px-1.5 py-0.5 text-[11px]">
                          {payment.merchantReference}
                        </td>
                        <td className="py-3 px-3 font-black text-[#105C3B]">
                          {payment.amount} {payment.currency}
                        </td>
                        <td className="py-3 px-3 text-[#65736A]">
                          {payment.subscription?.plan?.name || 'Standard Plan'}
                        </td>
                        <td className="py-3 px-3">
                          {payment.receiptUrl ? (
                            <button
                              type="button"
                              onClick={() => setViewReceiptModalUrl(payment.receiptUrl)}
                              className="text-xs font-semibold text-[#105C3B] hover:underline cursor-pointer"
                            >
                              View Receipt
                            </button>
                          ) : (
                            <span className="text-[10px] text-[#8C9A90]">None</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[#65736A] text-[11px]">
                          {new Date(payment.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleApprovePayment(payment.id)}
                              disabled={isProcessingPayment}
                              className="px-2.5 py-1 rounded-lg bg-[#E7F4EE] hover:bg-[#C5E8D6] text-[#105C3B] font-bold text-[11px] transition-colors cursor-pointer"
                              title="Approve & Activate Subscription"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingActionPayment(payment)}
                              disabled={isProcessingPayment}
                              className="px-2.5 py-1 rounded-lg bg-[#FDE8E8] hover:bg-[#FBD5D5] text-[#BC1C21] font-bold text-[11px] transition-colors cursor-pointer"
                              title="Reject Submission"
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-[#65736A] text-xs">
                        No pending payment verification requests in queue.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Plan Configuration & Search Filter Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Plan Configuration Card */}
            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 shadow-2xs">
              <h3 className="text-sm font-bold text-[#17231D] flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-[#105C3B]" />
                Subscription Pricing Plan
              </h3>
              <form onSubmit={handleUpdatePlanConfig} className="space-y-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#65736A] block mb-1">
                    Subscription Price (ETB)
                  </label>
                  <input
                    type="number"
                    value={planPrice}
                    onChange={(e) => setPlanPrice(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-xl border border-[#E1E8E2] focus:border-[#105C3B] focus:outline-none"
                    min={1}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#65736A] block mb-1">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    value={planDuration}
                    onChange={(e) => setPlanDuration(Number(e.target.value))}
                    className="w-full text-xs p-2 rounded-xl border border-[#E1E8E2] focus:border-[#105C3B] focus:outline-none"
                    min={1}
                  />
                </div>
                {planMessage && (
                  <p className="text-[11px] text-emerald-700 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                    {planMessage}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isUpdatingPlan}
                  className="w-full py-2 px-3 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {isUpdatingPlan ? 'Saving...' : 'Save Plan Configuration'}
                </button>
              </form>
            </div>

            {/* Subscribers Search & Filter */}
            <div className="lg:col-span-2 bg-white border border-[#E1E8E2] rounded-2xl p-5 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h3 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#105C3B]" />
                  Active & Expired Subscribers
                </h3>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#8C9A90] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder="Search user email or name..."
                    className="text-xs pl-8 pr-3 py-1.5 rounded-xl border border-[#E1E8E2] focus:border-[#105C3B] focus:outline-none w-full sm:w-64"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                      <th className="py-2.5 px-3">Subscriber</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Expires At</th>
                      <th className="py-2.5 px-3">Payments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F1]">
                    {adminSubsData?.subscriptions && adminSubsData.subscriptions.length > 0 ? (
                      adminSubsData.subscriptions.map((sub: any) => (
                        <tr key={sub.id} className="hover:bg-[#F8FAF7]">
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#17231D] block">
                              {sub.user?.displayName || 'User'}
                            </span>
                            <span className="text-[10px] text-[#65736A]">{sub.user?.email}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${sub.status === 'ACTIVE'
                                ? 'bg-[#E7F4EE] text-[#105C3B]'
                                : 'bg-gray-100 text-[#65736A]'
                                }`}
                            >
                              {sub.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#17231D]">
                            {sub.amount} {sub.currency}
                          </td>
                          <td className="py-2.5 px-3 text-[#65736A]">
                            {sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="py-2.5 px-3 text-[#65736A]">
                            {sub.payments?.length || 0} txn
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#65736A] text-xs">
                          No subscriber records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'payments' && isAdmin ? (
        <div className="space-y-6">
          {/* Payment Metrics Cards (Clickable Filters) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setPaymentFilter('ALL')}
              className={`text-left bg-white rounded-2xl p-4 shadow-2xs border transition-all cursor-pointer ${
                paymentFilter === 'ALL'
                  ? 'border-[#105C3B] ring-2 ring-[#105C3B]/20'
                  : 'border-[#E1E8E2] hover:border-[#105C3B]/40'
              }`}
            >
              <span className="text-[11px] font-semibold text-[#65736A]">Total Payments</span>
              <div className="text-2xl font-black text-[#17231D] mt-1">
                {allPaymentsData?.metrics?.totalPayments ?? 0}
              </div>
              <span className="text-[10px] text-[#65736A]">All recorded payment attempts &rarr;</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentFilter('PENDING')}
              className={`text-left bg-amber-50/30 rounded-2xl p-4 shadow-2xs border transition-all cursor-pointer ${
                paymentFilter === 'PENDING'
                  ? 'border-amber-500 ring-2 ring-amber-500/20'
                  : 'border-amber-200 hover:border-amber-400'
              }`}
            >
              <span className="text-[11px] font-semibold text-amber-700">Awaiting Verification</span>
              <div className="text-2xl font-black text-amber-600 mt-1">
                {allPaymentsData?.metrics?.pendingVerification ?? 0}
              </div>
              <span className="text-[10px] text-amber-700">Requires admin approval &rarr;</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentFilter('VERIFIED')}
              className={`text-left bg-emerald-50/30 rounded-2xl p-4 shadow-2xs border transition-all cursor-pointer ${
                paymentFilter === 'VERIFIED'
                  ? 'border-emerald-600 ring-2 ring-emerald-600/20'
                  : 'border-emerald-200 hover:border-emerald-400'
              }`}
            >
              <span className="text-[11px] font-semibold text-emerald-700">Verified & Approved</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {allPaymentsData?.metrics?.verifiedPayments ?? 0}
              </div>
              <span className="text-[10px] text-emerald-700">Subscriptions activated &rarr;</span>
            </button>

            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-[#65736A]">Total Revenue</span>
              <div className="text-2xl font-black text-[#105C3B] mt-1">
                {(allPaymentsData?.metrics?.totalRevenueEtb ?? 0).toLocaleString()} ETB
              </div>
              <span className="text-[10px] text-[#105C3B]">Verified funds collected</span>
            </div>
          </div>

          {/* Payment Verification Filter & Table */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#F0F4F1] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#17231D]">
                  Payment History & Verification Status
                </h3>
                <p className="text-xs text-[#65736A]">
                  Review, approve, or reject user payments before subscription services are unlocked.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={paymentsFilterStatus}
                  onChange={(e) => setPaymentsFilterStatus(e.target.value)}
                  className="text-xs border border-[#E1E8E2] rounded-xl px-2.5 py-1.5 bg-white text-[#17231D] focus:outline-none"
                >
                  <option value="">All Verification Statuses</option>
                  <option value="AWAITING_VERIFICATION">Awaiting Verification</option>
                  <option value="VERIFIED">Verified / Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>

                <button
                  type="button"
                  onClick={() => refetchAllPayments()}
                  className="px-3 py-1.5 rounded-xl border border-[#E1E8E2] bg-white hover:bg-[#F0F4F1] text-xs font-semibold text-[#105C3B] flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-2.5 px-3">Subscriber</th>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3">Reference / Txn Code</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Receipt</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-center">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {(() => {
                    const filtered = (allPaymentsData?.data || []).filter((payment: any) => {
                      if (paymentFilter === 'PENDING') {
                        return payment.verificationStatus === 'AWAITING_VERIFICATION' || payment.status === 'PENDING';
                      }
                      if (paymentFilter === 'VERIFIED') {
                        return payment.verificationStatus === 'VERIFIED' || payment.status === 'SUCCESS';
                      }
                      return true;
                    });
                    return filtered.length > 0 ? (
                      filtered.map((payment: any) => (
                      <tr key={payment.id} className="hover:bg-[#F8FAF7]">
                        <td className="py-3 px-3">
                          <span className="font-semibold text-[#17231D] block">
                            {payment.user?.displayName || payment.user?.email || 'User'}
                          </span>
                          <span className="text-[10px] text-[#65736A]">{payment.user?.email}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F0F4F1] text-[#17231D]">
                            {payment.paymentMethod || 'MANUAL'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-medium text-[#17231D]">
                          {payment.transactionReference || payment.id.slice(0, 8)}
                        </td>
                        <td className="py-3 px-3 font-bold text-[#105C3B]">
                          {payment.amount} {payment.currency || 'ETB'}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${payment.verificationStatus === 'VERIFIED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : payment.verificationStatus === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                              }`}
                          >
                            {payment.verificationStatus || payment.status}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {payment.receiptImageUrl ? (
                            <button
                              type="button"
                              onClick={() => setViewReceiptModalUrl(payment.receiptImageUrl)}
                              className="text-xs text-[#105C3B] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                          ) : (
                            <span className="text-[10px] text-[#8C9A90] italic">None</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[#65736A]">
                          {new Date(payment.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {payment.verificationStatus === 'VERIFIED' ? (
                            <span className="text-[10px] text-emerald-700 font-bold flex items-center justify-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Approved
                            </span>
                          ) : payment.verificationStatus === 'REJECTED' ? (
                            <span className="text-[10px] text-rose-700 font-bold flex items-center justify-center gap-1">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              Rejected
                            </span>
                          ) : (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleApprovePayment(payment.id)}
                                disabled={isProcessingPayment}
                                className="px-2.5 py-1 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-lg text-[11px] font-bold transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingActionPayment(payment);
                                  setRejectReasonInput('');
                                }}
                                disabled={isProcessingPayment}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-[#65736A] text-xs">
                        No payments found for the selected status.
                      </td>
                    </tr>
                  ); })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'tasks' && isAdmin ? (
        <div className="space-y-6">
          {/* Super Admin Workload & Tasks Dashboard (Task 10) */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#EBF7F0] border border-[#D5EFE0] rounded-2xl p-4">
            <div>
              <h2 className="text-base font-bold text-[#105C3B] flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#178354]" />
                Super Admin Workload Control Center
              </h2>
              <p className="text-xs text-[#2B4B38] mt-0.5">
                Logged in as <strong>{user?.email}</strong> (Role: {user?.role}). Super Admin can assign review work to admins and monitor progress.
              </p>
            </div>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setTaskFormOpen(true)}
                className="px-4 py-2 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Assign New Work
              </button>
            )}
          </div>

          {/* New Task Assignment Modal */}
          {taskFormOpen && (
            <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-2">
                <h3 className="text-sm font-bold text-[#17231D]">Assign Task to Admin</h3>
                <button
                  type="button"
                  onClick={() => setTaskFormOpen(false)}
                  className="text-xs text-[#65736A] hover:text-[#17231D]"
                >
                  Cancel
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newTaskTitle.trim()) return;
                  setIsCreatingTask(true);
                  try {
                    await api.createAdminTask({
                      title: newTaskTitle.trim(),
                      description: newTaskDesc.trim() || undefined,
                      type: newTaskType,
                      priority: newTaskPriority,
                      assignedToId: newTaskAssignee || undefined,
                    });
                    setTaskFormOpen(false);
                    setNewTaskTitle('');
                    setNewTaskDesc('');
                    refetchAdminTasks();
                  } catch (err: any) {
                    alert(err.message || 'Failed to create task');
                  } finally {
                    setIsCreatingTask(false);
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label className="text-xs font-semibold text-[#17231D] block mb-1">
                    Task Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="e.g. Audit high-volume vegetable reports from Arba Minch"
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#105C3B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#17231D] block mb-1">
                      Task Type
                    </label>
                    <select
                      value={newTaskType}
                      onChange={(e) => setNewTaskType(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#105C3B] bg-white"
                    >
                      <option value="PRICE_REPORT_REVIEW">Price Report Review</option>
                      <option value="PAYMENT_VERIFICATION">Payment Verification</option>
                      <option value="PRODUCT_MANAGEMENT">Product Catalog Audit</option>
                      <option value="SYSTEM_AUDIT">System Audit & Quality</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#17231D] block mb-1">
                      Priority
                    </label>
                    <select
                      value={newTaskPriority}
                      onChange={(e) => setNewTaskPriority(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#105C3B] bg-white"
                    >
                      <option value="LOW">Low</option>
                      <option value="NORMAL">Normal</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#17231D] block mb-1">
                      Assign To Admin
                    </label>
                    <select
                      value={newTaskAssignee}
                      onChange={(e) => setNewTaskAssignee(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#105C3B] bg-white"
                    >
                      <option value="">Unassigned (Open Queue)</option>
                      {adminStaffList?.map((staff: any) => (
                        <option key={staff.id} value={staff.id}>
                          {staff.displayName} ({staff.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#17231D] block mb-1">
                    Instructions / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    placeholder="Specific guidelines for the reviewer..."
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#105C3B]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTaskFormOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E1E8E2] text-xs font-semibold text-[#65736A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingTask}
                    className="px-4 py-1.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50"
                  >
                    {isCreatingTask ? 'Assigning...' : 'Confirm Assignment'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tasks Table */}
          <div className="bg-white border border-[#E1E8E2] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#F0F4F1] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#17231D]">Active Admin Tasks</h3>
                <p className="text-xs text-[#65736A]">Track assignments and operational workload distribution</p>
              </div>
              <button
                type="button"
                onClick={() => refetchAdminTasks()}
                className="px-3 py-1.5 rounded-xl border border-[#E1E8E2] bg-white hover:bg-[#F0F4F1] text-xs font-semibold text-[#105C3B] flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Tasks</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAFBF9] text-[#65736A] font-semibold border-b border-[#E1E8E2]">
                    <th className="py-2.5 px-3">Task Title</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Priority</th>
                    <th className="py-2.5 px-3">Assignee</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Created</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {adminTasksList && adminTasksList.length > 0 ? (
                    adminTasksList.map((task: any) => (
                      <tr key={task.id} className="hover:bg-[#F8FAF7]">
                        <td className="py-3 px-3">
                          <span className="font-semibold text-[#17231D] block">{task.title}</span>
                          {task.description && (
                            <span className="text-[10px] text-[#65736A] block mt-0.5">{task.description}</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[11px] text-[#65736A]">
                          {task.type.replace(/_/g, ' ')}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${task.priority === 'URGENT'
                              ? 'bg-rose-100 text-rose-800'
                              : task.priority === 'HIGH'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-[#65736A]'
                              }`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[#17231D]">
                          {task.assignedTo?.displayName || <span className="text-[#8C9A90] italic">Unassigned</span>}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${task.status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : task.status === 'IN_PROGRESS'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                              }`}
                          >
                            {task.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[#65736A]">
                          {new Date(task.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-3 text-right space-x-1">
                          {task.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await api.updateAdminTask(task.id, { status: 'COMPLETED' });
                                refetchAdminTasks();
                              }}
                              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[10px] font-bold border border-emerald-200"
                            >
                              Mark Done
                            </button>
                          )}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (confirm('Delete this task?')) {
                                  await api.deleteAdminTask(task.id);
                                  refetchAdminTasks();
                                }
                              }}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[10px] font-bold border border-rose-200"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#65736A] text-xs">
                        No admin tasks created yet. Click "Assign New Work" above to distribute review tasks.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Top 4 KPI Metric Cards (Image 2) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Pending Reports */}
            <div
              onClick={() => handleOpenKpiReports('pending-reports', 'PENDING')}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-amber-500/40 hover:shadow-md transition-all flex items-center justify-between cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FFF8E7] text-[#B76E00] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Pending Reports</div>
                  <div className="text-2xl font-black text-[#17231D]">
                    {apiSummary?.pendingReports ?? pendingReportsList.length}
                  </div>
                  <div className="text-[10px] text-[#B76E00] font-semibold">Click to inspect &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-[#B76E00] group-hover:translate-x-0.5 transition-all" />
            </div>

            {/* Approved Reports */}
            <div
              onClick={() => handleOpenKpiReports('approved-reports', 'APPROVED')}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-[#105C3B]/40 hover:shadow-md transition-all flex items-center justify-between cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Approved Reports</div>
                  <div className="text-2xl font-black text-[#17231D]">
                    {apiSummary?.approvedReports ?? 0}
                  </div>
                  <div className="text-[10px] text-[#105C3B] font-semibold">Click to view all &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-[#105C3B] group-hover:translate-x-0.5 transition-all" />
            </div>

            {/* Rejected Reports */}
            <div
              onClick={() => handleOpenKpiReports('rejected-reports', 'REJECTED')}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-red-500/40 hover:shadow-md transition-all flex items-center justify-between cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FDE8E8] text-[#BC1C21] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Rejected Reports</div>
                  <div className="text-2xl font-black text-[#17231D]">
                    {apiSummary?.rejectedReports ?? 0}
                  </div>
                  <div className="text-[10px] text-[#BC1C21] font-semibold">Click for reasons &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-[#BC1C21] group-hover:translate-x-0.5 transition-all" />
            </div>

            {/* Needs Correction */}
            <div
              onClick={() => handleOpenKpiReports('needs-correction', 'NEEDS_CORRECTION')}
              className="bg-white border border-[#E1E8E2] rounded-2xl p-4 shadow-xs hover:border-amber-500/40 hover:shadow-md transition-all flex items-center justify-between cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FFF8E7] text-[#B76E00] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#65736A]">Needs Correction</div>
                  <div className="text-2xl font-black text-[#17231D]">
                    {apiSummary?.correctionReports ?? 0}
                  </div>
                  <div className="text-[10px] text-[#B76E00] font-semibold">Click for feedback &rarr;</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C9A90] group-hover:text-[#B76E00] group-hover:translate-x-0.5 transition-all" />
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
                      {pendingReportsList.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-[#65736A] text-xs">
                            <div className="flex flex-col items-center justify-center gap-1.5">
                              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                              <span className="font-semibold text-[#17231D]">All caught up!</span>
                              <span className="text-[11px]">No pending price reports currently awaiting moderation.</span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        pendingReportsList.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-[#F8FAF7] transition-colors">
                            <td className="py-3 px-3 text-[#65736A]">{idx + 1}</td>
                            <td className="py-3 px-4 font-semibold text-[#17231D]">
                              <div className="flex items-center gap-2">
                                <span className="text-base">{item.icon}</span>
                                <span>{item.product}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#17231D]">{typeof item.market === 'string' ? item.market : item.market?.name || 'Market'}</td>
                            <td className="py-3 px-3 font-bold text-[#17231D]">
                              {typeof item.price === 'number' ? item.price.toFixed(2) : item.price}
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
                                  className="p-1.5 rounded-lg bg-[#E7F4EE] hover:bg-[#C5E8D6] text-[#105C3B] transition-colors cursor-pointer"
                                  title="Approve Report"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                {/* Reject Button */}
                                <button
                                  onClick={() => handleOpenAction(item, 'REJECTED')}
                                  className="p-1.5 rounded-lg bg-[#FDE8E8] hover:bg-[#FBD5D5] text-[#BC1C21] transition-colors cursor-pointer"
                                  title="Reject Report"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                {/* View details */}
                                <button
                                  onClick={() => setViewDetailsReport(item)}
                                  className="p-1.5 rounded-lg bg-[#F0F4F1] hover:bg-[#E1E8E2] text-[#65736A] transition-colors cursor-pointer"
                                  title="View Details"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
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
                          <td className="py-3 px-4 text-[#17231D]">{typeof m.market === 'string' ? m.market : (m.market as any)?.name || 'Market'}</td>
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
                          <div className="text-[10px] text-[#65736A]">{typeof f.market === 'string' ? f.market : (f.market as any)?.name || 'Market'}</div>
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
        </>
      )}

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
                <strong>Market:</strong> {typeof selectedReport.market === 'string' ? selectedReport.market : selectedReport.market?.name || 'Market'}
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

            <div className="flex items-center justify-between pt-2 border-t border-[#E1E8E2]">
              <button
                type="button"
                onClick={() => {
                  const rep = selectedReport;
                  setSelectedReport(null);
                  setThreeStepModal({
                    isOpen: true,
                    step: 1,
                    action: 'DELETE',
                    report: rep,
                    reason: '',
                    confirmPhrase: '',
                    isExecuting: false,
                  });
                }}
                className="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Report (3-Step)
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="px-3 py-1.5 border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#65736A] hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isModerating}
                  className="px-4 py-1.5 bg-[#105C3B] text-white rounded-xl text-xs font-semibold hover:bg-[#0c472d] disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  {isModerating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Decision…</span>
                    </>
                  ) : (
                    <span>Confirm Moderation</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* Task 1: 3-Step Confirmation Modal (Approve Rejected, Delete Approved/Any, Re-moderate) */}
      {threeStepModal.isOpen && (
        <Modal
          isOpen={threeStepModal.isOpen}
          onClose={() =>
            !threeStepModal.isExecuting &&
            setThreeStepModal((prev) => ({ ...prev, isOpen: false }))
          }
          title={`3-Step Confirmation: ${threeStepModal.action} Report`}
        >
          <div className="space-y-4">
            {/* Step Progress Indicator */}
            <div className="flex items-center justify-between border-b border-[#F0F4F1] pb-3 text-xs">
              <div
                className={`flex items-center gap-1.5 font-bold ${threeStepModal.step >= 1 ? 'text-[#105C3B]' : 'text-[#8C9A90]'
                  }`}
              >
                <span className="w-5 h-5 rounded-full bg-[#E7F4EE] flex items-center justify-center text-[11px]">
                  1
                </span>
                <span>Action & Impact</span>
              </div>
              <span className="text-[#D5E0D8]">&rarr;</span>
              <div
                className={`flex items-center gap-1.5 font-bold ${threeStepModal.step >= 2 ? 'text-[#105C3B]' : 'text-[#8C9A90]'
                  }`}
              >
                <span className="w-5 h-5 rounded-full bg-[#E7F4EE] flex items-center justify-center text-[11px]">
                  2
                </span>
                <span>Mandatory Reason</span>
              </div>
              <span className="text-[#D5E0D8]">&rarr;</span>
              <div
                className={`flex items-center gap-1.5 font-bold ${threeStepModal.step >= 3 ? 'text-[#105C3B]' : 'text-[#8C9A90]'
                  }`}
              >
                <span className="w-5 h-5 rounded-full bg-[#E7F4EE] flex items-center justify-center text-[11px]">
                  3
                </span>
                <span>Phrase Verification</span>
              </div>
            </div>

            {/* STEP 1: Action Selection & Impact Review */}
            {threeStepModal.step === 1 && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl space-y-1">
                  <div className="font-semibold text-[#17231D]">
                    Product: {threeStepModal.report?.product?.name || threeStepModal.report?.product || 'Produce'}
                  </div>
                  <div className="text-[#65736A]">
                    Market: {threeStepModal.report?.market?.name || threeStepModal.report?.market || 'Market'} | Price:{' '}
                    {threeStepModal.report?.originalPrice || threeStepModal.report?.price} ETB
                  </div>
                  <div className="text-[#65736A]">
                    Current Status:{' '}
                    <span className="font-bold uppercase text-[#17231D]">
                      {threeStepModal.report?.status || 'UNKNOWN'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-[#17231D] block">Select Action to Apply</label>
                  <select
                    value={threeStepModal.action}
                    onChange={(e: any) =>
                      setThreeStepModal((prev) => ({ ...prev, action: e.target.value }))
                    }
                    className="w-full p-2.5 bg-white border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#17231D] focus:outline-none focus:border-[#105C3B]"
                  >
                    <option value="APPROVE">Approve (Even if previously rejected)</option>
                    <option value="REJECT">Reject (Decline submission)</option>
                    <option value="NEEDS_CORRECTION">Request Correction (Notify author)</option>
                    <option value="DELETE">Delete Record (Remove from benchmark calculations)</option>
                    <option value="RESTORE">Restore Deleted Record</option>
                  </select>
                </div>

                <div
                  className={`p-3 rounded-xl border text-xs leading-relaxed ${threeStepModal.action === 'DELETE'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                >
                  <strong>Impact Warning:</strong>{' '}
                  {threeStepModal.action === 'DELETE'
                    ? 'This report will be soft-deleted and immediately excluded from all price trends, averages, medians, and public feeds.'
                    : threeStepModal.action === 'APPROVE'
                      ? 'This report will become publicly verified and will recalculate median benchmarks across all market charts.'
                      : 'This action will adjust data visibility and be permanently recorded in the moderation audit log.'}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setThreeStepModal((prev) => ({ ...prev, isOpen: false }))}
                    className="px-3.5 py-1.5 border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#65736A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setThreeStepModal((prev) => ({ ...prev, step: 2 }))}
                    className="px-4 py-1.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold shadow-2xs"
                  >
                    Proceed to Step 2 &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Mandatory Moderation Reason */}
            {threeStepModal.step === 2 && (
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-[#17231D] block">
                    Step 2: Enter Mandatory Justification Reason *
                  </label>
                  <p className="text-[11px] text-[#65736A]">
                    Every override, reinstatement, or deletion requires a clear audit trail rationale.
                  </p>
                </div>

                <textarea
                  required
                  rows={3}
                  value={threeStepModal.reason}
                  onChange={(e) =>
                    setThreeStepModal((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  placeholder="Explain why this action is being taken (e.g., Re-verified with market master, duplicate entry, or corrected survey)..."
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs focus:outline-none focus:border-[#105C3B]"
                />

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setThreeStepModal((prev) => ({ ...prev, step: 1 }))}
                    className="px-3.5 py-1.5 border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#65736A]"
                  >
                    &larr; Back
                  </button>
                  <button
                    type="button"
                    disabled={threeStepModal.reason.trim().length < 5}
                    onClick={() => setThreeStepModal((prev) => ({ ...prev, step: 3 }))}
                    className="px-4 py-1.5 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-bold shadow-2xs disabled:opacity-40"
                  >
                    Proceed to Step 3 &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Explicit Phrase Verification */}
            {threeStepModal.step === 3 && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-amber-900">
                  <span className="font-bold block text-xs">
                    Step 3: Final Security Phrase Confirmation
                  </span>
                  <p className="text-[11px] leading-relaxed">
                    To finalize and commit this action to the immutable audit database, please type{' '}
                    <strong className="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-300">
                      {threeStepModal.action === 'DELETE' ? 'DELETE' : 'CONFIRM'}
                    </strong>{' '}
                    below.
                  </p>
                </div>

                <input
                  type="text"
                  value={threeStepModal.confirmPhrase}
                  onChange={(e) =>
                    setThreeStepModal((prev) => ({ ...prev, confirmPhrase: e.target.value }))
                  }
                  placeholder={`Type "${threeStepModal.action === 'DELETE' ? 'DELETE' : 'CONFIRM'}"`}
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2] font-mono text-xs focus:outline-none focus:border-[#105C3B]"
                />

                <div className="flex justify-between items-center pt-2 border-t border-[#F0F4F1]">
                  <button
                    type="button"
                    onClick={() => setThreeStepModal((prev) => ({ ...prev, step: 2 }))}
                    className="px-3.5 py-1.5 border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#65736A]"
                  >
                    &larr; Back
                  </button>
                  <button
                    type="button"
                    disabled={
                      threeStepModal.isExecuting ||
                      threeStepModal.confirmPhrase.trim().toUpperCase() !==
                      (threeStepModal.action === 'DELETE' ? 'DELETE' : 'CONFIRM')
                    }
                    onClick={async () => {
                      setThreeStepModal((prev) => ({ ...prev, isExecuting: true }));
                      try {
                        const repId = threeStepModal.report?.id;
                        if (threeStepModal.action === 'DELETE') {
                          await api.adminDeleteReport(repId, threeStepModal.reason);
                        } else if (threeStepModal.action === 'RESTORE') {
                          await api.adminRestoreReport(repId);
                        } else {
                          await api.moderateReport(repId, {
                            status:
                              threeStepModal.action === 'APPROVE'
                                ? 'APPROVED'
                                : threeStepModal.action === 'REJECT'
                                  ? 'REJECTED'
                                  : 'NEEDS_CORRECTION',
                            moderationReason: threeStepModal.reason,
                          });
                        }
                        setThreeStepModal({
                          isOpen: false,
                          step: 1,
                          action: 'APPROVE',
                          report: null,
                          reason: '',
                          confirmPhrase: '',
                          isExecuting: false,
                        });
                        refetchPending();
                        queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
                        queryClient.invalidateQueries({ queryKey: ['adminAllPayments'] });
                        alert(`Action ${threeStepModal.action} executed successfully!`);
                      } catch (err: any) {
                        alert(err.message || 'Action failed');
                        setThreeStepModal((prev) => ({ ...prev, isExecuting: false }));
                      }
                    }}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold text-white transition-all shadow-2xs disabled:opacity-40 ${threeStepModal.action === 'DELETE'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-[#105C3B] hover:bg-[#0c472d]'
                      }`}
                  >
                    {threeStepModal.isExecuting ? 'Committing...' : `Commit ${threeStepModal.action}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Delete Hero Photo Professional Confirmation Modal */}
      {deleteConfirmImage && (
        <Modal
          isOpen={!!deleteConfirmImage}
          onClose={() => setDeleteConfirmImage(null)}
          title="Delete Hero Photo"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 bg-red-50 border border-red-200 rounded-2xl">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-red-900">Are you sure you want to delete this photo?</h4>
                <p className="text-[11px] text-red-700 mt-0.5 leading-snug">
                  This photo will be permanently removed from the homepage rotating carousel. This action cannot be undone.
                </p>
              </div>
            </div>

            {/* Thumbnail Preview */}
            <div className="rounded-2xl overflow-hidden border border-[#E1E8E2] bg-[#17231D] max-w-xs mx-auto shadow-sm">
              <img
                src={deleteConfirmImage.imageUrl}
                alt={deleteConfirmImage.title || 'Hero image'}
                className="w-full h-36 object-cover"
              />
              {deleteConfirmImage.title && (
                <div className="p-2 bg-black/70 text-white text-[11px] font-semibold truncate text-center backdrop-blur-xs">
                  {deleteConfirmImage.title}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F0F4F1]">
              <button
                type="button"
                onClick={() => setDeleteConfirmImage(null)}
                className="px-3.5 py-2 border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#65736A] hover:bg-[#F8FAF8] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteHeroImage}
                disabled={isDeletingHeroImage}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isDeletingHeroImage ? 'Deleting Photo…' : 'Delete Photo'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Clickable KPI Metrics Details Modal */}
      {kpiModal && (
        <Modal
          isOpen={!!kpiModal}
          onClose={() => setKpiModal(null)}
          title={kpiModal.title}
        >
          <div className="space-y-4">
            <p className="text-xs text-[#65736A] -mt-1">{kpiModal.subtitle}</p>

            {kpiModalLoading ? (
              <div className="p-8 text-center text-[#65736A]">
                <RefreshCw className="w-6 h-6 animate-spin text-[#105C3B] mx-auto mb-2" />
                <p className="text-xs">Loading records from database…</p>
              </div>
            ) : kpiModal.type === 'revenue' ? (
              /* Revenue breakdown details */
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-[#E7F4EE] border border-emerald-200 rounded-xl">
                    <span className="text-[10px] text-emerald-800 font-semibold block">Total Verified Revenue</span>
                    <span className="text-lg font-black text-[#105C3B]">
                      {(kpiModal.data?.totalRevenueEtb ?? 0).toLocaleString()} ETB
                    </span>
                  </div>
                  <div className="p-3 bg-white border border-[#E1E8E2] rounded-xl">
                    <span className="text-[10px] text-[#65736A] font-semibold block">Settled Transactions</span>
                    <span className="text-lg font-black text-[#17231D]">
                      {kpiModal.data?.successfulPayments ?? 0} verified
                    </span>
                  </div>
                  <div className="p-3 bg-white border border-[#E1E8E2] rounded-xl">
                    <span className="text-[10px] text-[#65736A] font-semibold block">Active Premium Users</span>
                    <span className="text-lg font-black text-emerald-700">
                      {kpiModal.data?.activeSubscriptions ?? 0} subscribers
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-[#17231D]">Accepted Ethiopian Payment Channels</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="p-2 bg-white rounded-lg border border-[#E1E8E2]">
                      <span className="font-bold text-[#17231D] block">Telebirr</span>
                      <span className="text-[10px] text-[#65736A]">0964257718</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-[#E1E8E2]">
                      <span className="font-bold text-[#17231D] block">CBE</span>
                      <span className="text-[10px] text-[#65736A]">1000592682641</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-[#E1E8E2]">
                      <span className="font-bold text-[#17231D] block">Bank of Abyssinia</span>
                      <span className="text-[10px] text-[#65736A]">163 730 502</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-[#E1E8E2]">
                      <span className="font-bold text-[#17231D] block">Awash Bank</span>
                      <span className="text-[10px] text-[#65736A]">013351442751200</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-[#E1E8E2]">
                      <span className="font-bold text-[#17231D] block">Dashen Bank</span>
                      <span className="text-[10px] text-[#65736A]">5052031955011</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-[#E1E8E2]">
                      <span className="font-bold text-[#17231D] block">Chapa Hosted</span>
                      <span className="text-[10px] text-[#65736A]">Card / Mobile</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : kpiModal.type === 'subscribers' || kpiModal.type === 'active-subscriptions' ? (
              /* Subscribers list */
              <div className="max-h-[60vh] overflow-y-auto border border-[#E1E8E2] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFBF9] border-b border-[#E1E8E2] text-[#65736A] font-semibold sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Subscriber</th>
                      <th className="py-2.5 px-3">Plan</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Expires</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F1]">
                    {(kpiModal.data || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[#65736A]">No subscriber records found.</td>
                      </tr>
                    ) : (
                      (kpiModal.data || []).map((s: any) => (
                        <tr key={s.id} className="hover:bg-[#F8FAF7]">
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#17231D] block">{s.user?.displayName || 'Subscriber'}</span>
                            <span className="text-[10px] text-[#65736A]">{s.user?.email}</span>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#17231D]">{s.plan?.name || 'Standard'}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                              }`}>
                              {s.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[#65736A]">
                            {s.expiresAt ? new Date(s.expiresAt).toLocaleDateString() : 'N/A'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : kpiModal.type === 'pending-payments' ? (
              /* Pending Payments */
              <div className="max-h-[60vh] overflow-y-auto border border-[#E1E8E2] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFBF9] border-b border-[#E1E8E2] text-[#65736A] font-semibold sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Subscriber</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Method / Ref</th>
                      <th className="py-2.5 px-3 text-center">Receipt</th>
                      <th className="py-2.5 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F1]">
                    {(kpiModal.data || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#65736A]">No pending payments awaiting verification.</td>
                      </tr>
                    ) : (
                      (kpiModal.data || []).map((p: any) => (
                        <tr key={p.id} className="hover:bg-[#F8FAF7]">
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#17231D] block">{p.user?.displayName || 'User'}</span>
                            <span className="text-[10px] text-[#65736A]">{p.user?.email}</span>
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#105C3B]">
                            {p.amount} {p.currency}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#17231D] block">{p.paymentMethod || 'Manual'}</span>
                            <span className="font-mono text-[10px] text-[#65736A]">{p.merchantReference}</span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {p.receiptUrl ? (
                              <button
                                onClick={() => {
                                  setViewReceiptModalUrl(p.receiptUrl);
                                }}
                                className="px-2 py-0.5 rounded-lg bg-[#E7F4EE] hover:bg-[#C5E8D6] text-[#105C3B] font-bold text-[10px] cursor-pointer"
                              >
                                View
                              </button>
                            ) : (
                              <span className="text-[10px] text-[#A0B0A8]">None</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => {
                                  setKpiModal(null);
                                  handleApprovePayment(p.id);
                                }}
                                className="p-1 rounded-md bg-[#E7F4EE] hover:bg-[#C5E8D6] text-[#105C3B] transition-colors cursor-pointer"
                                title="Approve"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setKpiModal(null);
                                  setPendingActionPayment(p);
                                }}
                                className="p-1 rounded-md bg-[#FDE8E8] hover:bg-[#FBD5D5] text-[#BC1C21] transition-colors cursor-pointer"
                                title="Reject"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Reports list (Pending, Approved, Rejected, Needs Correction) */
              <div className="max-h-[60vh] overflow-y-auto border border-[#E1E8E2] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFBF9] border-b border-[#E1E8E2] text-[#65736A] font-semibold sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">Market</th>
                      <th className="py-2.5 px-3">Price</th>
                      <th className="py-2.5 px-3">Submitted by</th>
                      <th className="py-2.5 px-3">Status / Notes</th>
                      {(kpiModal.type === 'pending-reports' || isSuperAdmin) && (
                        <th className="py-2.5 px-3 text-center">Action</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F1]">
                    {kpiModalData.length === 0 ? (
                      <tr>
                        <td colSpan={kpiModal.type === 'pending-reports' || isSuperAdmin ? 6 : 5} className="py-6 text-center text-[#65736A]">
                          No records found for this category.
                        </td>
                      </tr>
                    ) : (
                      kpiModalData.map((r: any) => (
                        <tr key={r.id} className="hover:bg-[#F8FAF7]">
                          <td className="py-2.5 px-3 font-semibold text-[#17231D]">
                            {r.product?.name || r.product || 'Produce'}
                          </td>
                          <td className="py-2.5 px-3 text-[#17231D]">
                            {r.market?.name ? `${r.market.name} (${r.market.city || ''})` : (r.market || 'Market')}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#105C3B]">
                            {typeof r.price === 'number' ? r.price.toFixed(2) : r.originalPrice} ETB
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-[#65736A]">
                            {r.contributor?.displayName || r.submittedBy || 'Contributor'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${(r.status || '').toUpperCase() === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : (r.status || '').toUpperCase() === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : (r.status || '').toUpperCase() === 'NEEDS_CORRECTION'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-blue-50 text-blue-800'
                              }`}>
                              {r.status}
                            </span>
                            {(r.moderationReason || r.notes) && (
                              <p className="text-[10px] text-[#65736A] mt-0.5 max-w-xs truncate">
                                {r.moderationReason || r.notes}
                              </p>
                            )}
                          </td>
                          {(kpiModal.type === 'pending-reports' || isSuperAdmin) && (
                            <td className="py-2.5 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {(r.status || '').toUpperCase() !== 'APPROVED' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setKpiModal(null);
                                      handleOpenAction(r, 'APPROVED');
                                    }}
                                    className="p-1 rounded-md bg-[#E7F4EE] hover:bg-[#C5E8D6] text-[#105C3B] transition-colors cursor-pointer"
                                    title="Approve"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {(r.status || '').toUpperCase() !== 'REJECTED' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setKpiModal(null);
                                      handleOpenAction(r, 'REJECTED');
                                    }}
                                    className="p-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors cursor-pointer"
                                    title="Reject"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {isSuperAdmin && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!window.confirm('Delete / remove this report?')) return;
                                      await api.adminDeleteReport(r.id, 'Removed by SuperAdmin');
                                      setKpiModalData((prev) => prev.filter((item) => item.id !== r.id));
                                      queryClient.invalidateQueries({ queryKey: ['platformSummary'] });
                                      queryClient.invalidateQueries({ queryKey: ['pendingReports'] });
                                    }}
                                    className="p-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer"
                                    title="Delete / Remove"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
    </tr>
  ))
                    )}
          </tbody >
        </table >
              </div >
  )
}

<div className="flex justify-end pt-2 border-t border-[#E1E8E2]">
  <button
    type="button"
    onClick={() => setKpiModal(null)}
    className="px-4 py-2 bg-[#105C3B] hover:bg-[#0c472d] text-white rounded-xl text-xs font-semibold cursor-pointer shadow-2xs"
  >
    Close
  </button>
</div>
          </div >
        </Modal >
      )}
{/* Reject Payment Confirmation Modal */ }
{
  pendingActionPayment && (
    <Modal
      isOpen={!!pendingActionPayment}
      onClose={() => setPendingActionPayment(null)}
      title={`Reject Payment Submission: ${pendingActionPayment.merchantReference}`}
    >
      <form onSubmit={handleRejectPayment} className="space-y-4">
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs space-y-1 text-red-900">
          <div>
            <strong>Subscriber:</strong> {pendingActionPayment.user?.displayName} ({pendingActionPayment.user?.email})
          </div>
          <div>
            <strong>Amount:</strong> {pendingActionPayment.amount} {pendingActionPayment.currency} ({pendingActionPayment.paymentMethod})
          </div>
          <div>
            <strong>Reference Code:</strong> {pendingActionPayment.merchantReference}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#17231D]">
            Rejection Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            value={rejectReasonInput}
            onChange={(e) => setRejectReasonInput(e.target.value)}
            placeholder="e.g. Reference code not found on bank statement, or deposit amount incomplete"
            rows={3}
            required
            className="w-full p-2 bg-[#F8FAF7] border border-[#E1E8E2] rounded-xl text-xs text-[#17231D] focus:border-[#105C3B] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E1E8E2]">
          <button
            type="button"
            onClick={() => setPendingActionPayment(null)}
            className="px-3 py-1.5 border border-[#E1E8E2] rounded-xl text-xs font-semibold text-[#65736A]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isProcessingPayment}
            className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            {isProcessingPayment ? 'Processing...' : 'Confirm Rejection'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

{/* View Receipt Image Modal */ }
{
  viewReceiptModalUrl && (
    <Modal
      isOpen={!!viewReceiptModalUrl}
      onClose={() => setViewReceiptModalUrl(null)}
      title="Payment Receipt Screenshot"
    >
      <div className="space-y-4 text-center">
        <div className="max-h-[60vh] overflow-auto rounded-xl border border-[#E1E8E2] bg-gray-50 p-2">
          <img
            src={viewReceiptModalUrl}
            alt="Payment Receipt"
            className="max-w-full h-auto mx-auto rounded-lg shadow-2xs"
          />
        </div>
        <div className="flex justify-end">
          <button
            onClick={() => setViewReceiptModalUrl(null)}
            className="px-4 py-2 bg-[#105C3B] text-white rounded-xl text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}

{/* View Details Modal */ }
{
  viewDetailsReport && (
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
              {typeof viewDetailsReport.price === 'number' ? viewDetailsReport.price.toFixed(2) : viewDetailsReport.price} ETB / {typeof viewDetailsReport.unit === 'string' ? viewDetailsReport.unit : 'kg'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[#65736A] block">Market</span>
            <span className="font-medium text-[#17231D]">{typeof viewDetailsReport.market === 'string' ? viewDetailsReport.market : viewDetailsReport.market?.name || 'Market'}</span>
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
  )
}
    </div >
  );
};

export default AdminDashboardPage;
