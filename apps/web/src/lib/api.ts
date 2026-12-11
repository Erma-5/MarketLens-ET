/**
 * MarketLens ET Frontend API Client
 * Automatically sends HttpOnly cookies with `credentials: 'include'`
 * Handles base URLs, JSON serialization, and structured API error responses.
 */

const API_BASE_URL = '/api/v1';

export class ApiError extends Error {
  statusCode: number;
  error?: string;
  constructor(message: string, statusCode: number, error?: string) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.error = error;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // sends and receives HttpOnly cookies
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const rawMsg =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    const messages = Array.isArray(rawMsg) ? rawMsg : [String(rawMsg)];
    const cleaned = messages
      .map((m) => String(m).trim())
      .filter(Boolean)
      .map((m) =>
        m.includes('should not exist')
          ? 'Some submitted fields are invalid for the selected account type. Please check your form and try again.'
          : m,
      );
    const displayMsg = Array.from(new Set(cleaned)).join(' • ');
    throw new ApiError(displayMsg, response.status, data?.error);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (body: {
    displayName: string;
    email: string;
    password: string;
    confirmPassword?: string;
    role: 'USER' | 'VENDOR';
    businessName?: string;
    contactPhone?: string;
    address1?: string;
    address2?: string;
    isCustomAddress1?: boolean;
    isCustomAddress2?: boolean;
    mapLink?: string;
  }) =>
    request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getAddressPicklist: () =>
    request<Array<{ id: string; label: string; isCustom: boolean }>>('/auth/addresses'),

  getGoogleAuthConfig: () =>
    request<{ enabled: boolean; clientId: string | null }>('/auth/google/config'),

  googleAuth: (body: {
    idToken?: string;
    email?: string;
    displayName?: string;
    googleId?: string;
    role?: 'USER' | 'VENDOR';
    businessName?: string;
    contactPhone?: string;
    address1?: string;
    address2?: string;
    isCustomAddress1?: boolean;
    isCustomAddress2?: boolean;
    mapLink?: string;
  }) =>
    request<{
      requiresProfileCompletion: boolean;
      googleProfile?: { email: string; displayName: string; googleId: string | null };
      user?: any;
      token?: string;
    }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
    }),

  getMe: () => request<{ user: any }>('/auth/me'),
  updateMyProfile: (body: {
    displayName?: string;
    email?: string;
    mapLink?: string;
    businessName?: string;
    contactPhone?: string;
    address1?: string;
    address2?: string;
  }) => request<{ message: string; user: any }>('/auth/me', { method: 'PATCH', body: JSON.stringify(body) }),

  // Products & Categories
  getProducts: (params?: { categoryId?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.categoryId) query.set('categoryId', params.categoryId);
    if (params?.search) query.set('search', params.search);
    return request<any[]>(`/products?${query.toString()}`);
  },

  getProduct: (id: string) => request<any>(`/products/${id}`),

  getCategories: () => request<any[]>('/categories'),

  getUnits: () => request<any[]>('/units'),

  // Markets
  getMarkets: (params?: { city?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.city) query.set('city', params.city);
    if (params?.search) query.set('search', params.search);
    return request<any[]>(`/markets?${query.toString()}`);
  },

  getMarket: (id: string) => request<any>(`/markets/${id}`),

  createMarket: (body: {
    name: string;
    city: string;
    region: string;
    description?: string;
    latitude?: number;
    longitude?: number;
  }) =>
    request<any>('/markets', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Price Reports
  getPublicPreview: (params?: { productId?: string; marketId?: string }) => {
    const query = new URLSearchParams();
    if (params?.productId) query.set('productId', params.productId);
    if (params?.marketId) query.set('marketId', params.marketId);
    return request<{
      isPreview: boolean;
      freeItemLimit: number;
      totalAvailable: number;
      requiresSubscriptionForMore: boolean;
      data: any[];
    }>(`/price-reports/preview?${query.toString()}`);
  },

  getSubmissionEligibility: () =>
    request<{
      isExemptAdmin: boolean;
      hasActiveSubscription: boolean;
      subscriptionPlanName: string | null;
      isFirstTimeFree: boolean;
      priorReportCount: number;
      requiresPayment: boolean;
      canSubmitNow: boolean;
      feeAmount: number;
      currency: string;
      verifiedPayment: { id: string; merchantReference: string; amount: number } | null;
      pendingPayment: { id: string; merchantReference: string; amount: number; createdAt: string } | null;
    }>('/price-reports/submission-eligibility'),

  submitSubmissionFee: (body: {
    paymentMethod: string;
    transactionReference: string;
    notes?: string;
  }) =>
    request<any>('/price-reports/submission-fee', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  createPriceReport: (body: {
    productId: string;
    marketId: string;
    originalPrice: number;
    originalUnitId: string;
    quantity?: number;
    observationDate: string;
    notes?: string;
    paymentId?: string;
  }) =>
    request<any>('/price-reports', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getApprovedReports: (params?: {
    productId?: string;
    marketId?: string;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.productId) query.set('productId', params.productId);
    if (params?.marketId) query.set('marketId', params.marketId);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    return request<{ data: any[]; pagination: any }>(`/price-reports?${query.toString()}`);
  },

  getMyReports: () => request<any[]>('/users/me/price-reports'),

  updatePriceReport: (
    id: string,
    body: {
      originalPrice?: number;
      originalUnitId?: string;
      quantity?: number;
      notes?: string;
    },
  ) =>
    request<any>(`/price-reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Comparisons & Analytics
  comparePrices: (params: {
    productId: string;
    marketIds?: string[];
    startDate?: string;
    endDate?: string;
  }) => {
    const query = new URLSearchParams();
    query.set('productId', params.productId);
    if (params.marketIds && params.marketIds.length > 0) {
      query.set('marketIds', params.marketIds.join(','));
    }
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    return request<any>(`/comparisons/prices?${query.toString()}`);
  },

  getPriceHistory: (params: { productId: string; marketId?: string; days?: number }) => {
    const query = new URLSearchParams();
    query.set('productId', params.productId);
    if (params.marketId) query.set('marketId', params.marketId);
    if (params.days) query.set('days', String(params.days));
    return request<any>(`/analytics/price-history?${query.toString()}`);
  },

  getSummary: () => request<any>('/analytics/summary'),

  // Moderation
  getPendingReports: (limit?: number) =>
    request<any[]>(`/admin/price-reports/pending${limit ? `?limit=${limit}` : ''}`),

  getAdminReports: (params?: { status?: string; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<any[]>(`/admin/price-reports${qs ? `?${qs}` : ''}`);
  },

  moderateReport: (id: string, body: { status: string; moderationReason?: string }) =>
    request<any>(`/admin/price-reports/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getAuditLogs: (limit?: number) =>
    request<any[]>(`/admin/audit-logs${limit ? `?limit=${limit}` : ''}`),

  // Subscriptions & Chapa Payments
  getSubscriptionPlans: () => request<any[]>('/subscriptions/plans'),

  getMySubscription: () =>
    request<{
      hasActiveSubscription: boolean;
      subscription: any;
      daysRemaining: number;
      paymentHistory: any[];
    }>('/subscriptions/me'),

  createCheckoutSession: (body: { planId?: string }) =>
    request<{
      checkoutUrl: string;
      merchantReference: string;
      amount: number;
      currency: string;
    }>('/subscriptions/checkout', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getPaymentStatus: (reference: string) =>
    request<{
      reference: string;
      status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
      amount: number;
      currency: string;
      paymentMethod?: string;
      subscriptionActive: boolean;
      expiresAt?: string;
      message: string;
    }>(`/payments/${reference}/status`),

  getPaymentMethods: () =>
    request<{
      chapaMethods: Array<{ id: string; name: string; type: string; popular?: boolean }>;
      manualAccounts: Array<{
        id: string;
        name: string;
        accountName: string;
        accountNumber: string;
        instructions: string;
        popular?: boolean;
      }>;
    }>('/payments/methods'),

  submitManualPayment: (body: {
    planId: string;
    paymentMethod: string;
    transactionReference: string;
    receiptUrl?: string;
    notes?: string;
  }) =>
    request<{
      success: boolean;
      message: string;
      paymentId: string;
      reference: string;
      status: string;
    }>('/payments/submit', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMyPayments: () => request<any[]>('/payments/me'),

  getAdminAllPayments: (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    return request<{
      data: any[];
      total: number;
      page: number;
      limit: number;
      metrics: {
        totalPayments: number;
        pendingVerification: number;
        verifiedPayments: number;
        rejectedPayments: number;
        totalRevenueEtb: number;
      };
    }>(`/payments/admin/all?${query.toString()}`);
  },

  getAdminPendingPayments: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    return request<{
      items: any[];
      pagination: { total: number; page: number; limit: number; totalPages: number };
    }>(`/payments/admin/pending?${query.toString()}`);
  },

  adminApprovePayment: (paymentId: string) =>
    request<{ success: boolean; message: string; payment: any; subscription: any }>(
      `/payments/admin/${paymentId}/approve`,
      { method: 'PATCH' },
    ),

  // Direct Mobile Money Push API (Chapa Instant USSD Trigger)
  initializeDirectPayment: (body: { amount?: number; phoneNumber: string; planId?: string }) =>
    request<{
      success: boolean;
      txRef: string;
      amount: number;
      currency: string;
      phoneNumber: string;
      status: string;
      checkoutUrl: string;
    }>('/payments/initialize', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getDirectPaymentStatus: (txRef: string) =>
    request<{
      txRef: string;
      status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REJECTED';
      amount: number;
      currency: string;
      phoneNumber: string;
      createdAt: string;
    }>(`/payments/status/${txRef}`),

  adminRejectPayment: (paymentId: string, reason: string) =>
    request<{ success: boolean; message: string; payment: any }>(
      `/payments/admin/${paymentId}/reject`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      },
    ),

  adminCreatePlan: (body: { name: string; price: number; durationDays: number; currency?: string }) =>
    request<any>('/admin/subscription-plans', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getAdminSubscriptions: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    return request<{
      metrics: {
        totalSubscribers: number;
        activeSubscriptions: number;
        expiredSubscriptions: number;
        pendingPayments: number;
        successfulPayments: number;
        totalRevenueEtb: number;
      };
      subscriptions: any[];
      plans: any[];
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    }>(`/admin/subscriptions?${query.toString()}`);
  },

  adminUpdateSubscription: (id: string, body: { status?: string; expiresAt?: string }) =>
    request<any>(`/admin/subscriptions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  adminUpdatePlan: (
    id: string,
    body: { price?: number; durationDays?: number; isActive?: boolean },
  ) =>
    request<any>(`/admin/subscription-plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  adminDeleteReport: (id: string, reason: string) =>
    request<any>(`/admin/price-reports/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ reason }),
    }),

  adminRestoreReport: (id: string) =>
    request<any>(`/admin/price-reports/${id}/restore`, {
      method: 'PATCH',
    }),

  // Admin Tasks & Work Assignment
  getAdminTasks: (params?: { assignedToId?: string; status?: string; type?: string }) => {
    const query = new URLSearchParams();
    if (params?.assignedToId) query.set('assignedToId', params.assignedToId);
    if (params?.status) query.set('status', params.status);
    if (params?.type) query.set('type', params.type);
    return request<any[]>(`/admin/tasks?${query.toString()}`);
  },

  getAdminStaff: () => request<any[]>('/admin/tasks/staff'),

  createAdminTask: (body: {
    title: string;
    description?: string;
    type: string;
    priority?: string;
    assignedToId?: string;
    targetId?: string;
    dueDate?: string;
  }) =>
    request<any>('/admin/tasks', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateAdminTask: (
    id: string,
    body: {
      status?: string;
      notes?: string;
      assignedToId?: string;
      priority?: string;
    },
  ) =>
    request<any>(`/admin/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteAdminTask: (id: string) =>
    request<any>(`/admin/tasks/${id}`, {
      method: 'DELETE',
    }),

  // Hero Carousel Images
  getHeroImages: () => request<any[]>('/hero-images'),

  getAdminHeroImages: () => request<any[]>('/hero-images/admin'),

  createHeroImage: (body: {
    imageUrl: string;
    title?: string;
    order?: number;
    isActive?: boolean;
  }) =>
    request<any>('/hero-images', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateHeroImage: (
    id: string,
    body: {
      imageUrl?: string;
      title?: string;
      order?: number;
      isActive?: boolean;
    },
  ) =>
    request<any>(`/hero-images/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteHeroImage: (id: string) =>
    request<{ success: boolean; message: string }>(`/hero-images/${id}`, {
      method: 'DELETE',
    }),

  // Marketplace & Vendor Product Discovery
  getMarketplaceAds: (params?: {
    search?: string;
    categoryId?: string;
    marketId?: string;
    maxBudget?: number;
    minPrice?: number;
    qualityGrade?: string;
    condition?: string;
    sortBy?: 'price_asc' | 'price_desc' | 'discount' | 'newest';
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.categoryId) query.set('categoryId', params.categoryId);
    if (params?.marketId) query.set('marketId', params.marketId);
    if (params?.maxBudget) query.set('maxBudget', String(params.maxBudget));
    if (params?.minPrice) query.set('minPrice', String(params.minPrice));
    if (params?.qualityGrade) query.set('qualityGrade', params.qualityGrade);
    if (params?.condition) query.set('condition', params.condition);
    if (params?.sortBy) query.set('sortBy', params.sortBy);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    return request<{
      items: any[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/marketplace/ads?${query.toString()}`);
  },

  getBestMarketRecommendation: (productIds: string[]) => {
    return request<{
      recommendation: any;
      allEvaluatedMarkets: any[];
      criteriaExplanation: string;
    }>(`/marketplace/recommend-best-market?productIds=${encodeURIComponent(productIds.join(','))}`);
  },

  getVendorDirectory: (params?: { search?: string; marketId?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.marketId) query.set('marketId', params.marketId);
    return request<any[]>(`/marketplace/vendors?${query.toString()}`);
  },

  createVendorAdvertisement: (body: any) =>
    request<any>('/marketplace/ads', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateVendorAdStatus: (adId: string, status: 'ACTIVE' | 'PAUSED' | 'EXPIRED') =>
    request<any>(`/marketplace/ads/${adId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  quickUpdateVendorPrice: (adId: string, price: number, availableQuantity?: number) =>
    request<any>(`/marketplace/ads/${adId}/quick-price`, {
      method: 'PATCH',
      body: JSON.stringify({ price, availableQuantity }),
    }),

  getCustomerShoppingLists: () => request<any[]>('/marketplace/shopping-lists'),

  createCustomerShoppingList: (body: { title: string; targetBudget?: number }) =>
    request<any>('/marketplace/shopping-lists', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  addCustomerShoppingListItem: (
    listId: string,
    body: { productId: string; advertisementId?: string; quantity?: number },
  ) =>
    request<any>(`/marketplace/shopping-lists/${listId}/items`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Watchlist & Price Alerts
  toggleWatchlist: (productId: string, targetPrice?: number) =>
    request<{ isWatching: boolean; message: string; item?: any }>('/marketplace/watchlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId, targetPrice }),
    }),

  getMyWatchlist: () => request<any[]>('/marketplace/watchlist'),

  // B2B Wholesale Inquiries
  createB2BInquiry: (body: {
    productId: string;
    quantity: number;
    organizationName: string;
    contactPhone: string;
    targetBudget?: number;
    notes?: string;
    vendorProfileId?: string;
  }) =>
    request<{ success: boolean; message: string; inquiry: any }>('/marketplace/b2b/inquiries', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Market Pulse & Leaderboard
  getMarketPulse: () =>
    request<{
      currentScore: number;
      weeklyChangePercent: number;
      trendSummary: string;
      data: Array<{
        date: string;
        basketIndex: number;
        vegetables: number;
        staples: number;
        oilAndSpices: number;
      }>;
    }>('/marketplace/market-pulse'),

  getCommunityLeaderboard: () =>
    request<
      Array<{
        id: string;
        displayName: string;
        reputationScore: number;
        approvedReports: number;
        badge: string;
      }>
    >('/marketplace/leaderboard'),

  // Notifications
  getMyNotifications: () => request<any[]>('/notifications/me'),
  markNotificationAsRead: (id: string) =>
    request<{ count: number }>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsAsRead: () =>
    request<{ count: number }>('/notifications/read-all', { method: 'PATCH' }),

  // User Notification Preferences
  updateNotificationPreferences: (prefs: { smsAlerts?: boolean; emailAlerts?: boolean; pushAlerts?: boolean }) =>
    request<{ message: string; user: any }>('/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    }),

  // Market Hub & Expansion
  getMarketHub: (slugOrId: string) => request<any>(`/markets/hub/${slugOrId}`),
  createExpansionLead: (body: {
    city: string;
    vendorName: string;
    phoneNumber: string;
    category: string;
    notes?: string;
  }) =>
    request<any>('/markets/expansion-leads', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Phase 4 Intelligence & Recommendations
  recordProductView: (productId: string, userId?: string) =>
    request<{ success: boolean; viewId: string }>(`/marketplace/products/${productId}/view`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  getSmartBasketSuggestions: (productId: string) =>
    request<
      Array<{
        id: string;
        name: string;
        category: string;
        unit: string;
        cheapestAd: {
          id: string;
          price: number;
          marketName?: string;
          vendorName?: string;
        } | null;
      }>
    >(`/marketplace/products/${productId}/smart-basket`),

  getPersonalizedRecommendations: (userId?: string) =>
    request<any[]>(`/marketplace/feed/personalized${userId ? `?userId=${userId}` : ''}`),

  getVendorAnalytics: () => request<any>('/marketplace/vendor/analytics'),

  // Phase 5 Trust Infrastructure & On-Site Verification
  verifyShopOnsite: (shopId: string, coords?: { latitude?: number; longitude?: number }) =>
    request<{ success: boolean; message: string; onsiteVerifications: number; isGoldVerified: boolean }>(
      `/marketplace/shops/${shopId}/verify-onsite`,
      {
        method: 'POST',
        body: JSON.stringify(coords || {}),
      },
    ),

  createShopReview: (shopId: string, body: { rating: number; comment?: string }) =>
    request<any>(`/marketplace/shops/${shopId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getShopReviews: (shopId: string) => request<any[]>(`/marketplace/shops/${shopId}/reviews`),

  // Community Product Q&A
  askProductQuestion: (productId: string, question: string) =>
    request<any>(`/marketplace/products/${productId}/questions`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  answerProductQuestion: (questionId: string, answer: string) =>
    request<any>(`/marketplace/questions/${questionId}/answers`, {
      method: 'POST',
      body: JSON.stringify({ answer }),
    }),

  getProductQuestions: (productId: string) =>
    request<any[]>(`/marketplace/products/${productId}/questions`),

  // Logistics & Transport Matching (Bajaj / Porter)
  getTransportPartners: (market?: string) =>
    request<any[]>(`/marketplace/transport/partners${market ? `?market=${encodeURIComponent(market)}` : ''}`),

  registerTransportPartner: (body: {
    partnerName: string;
    vehicleType: string;
    plateNumber?: string;
    phoneContact: string;
    operatingMarket: string;
    capacityKg?: number;
    baseFeeETB?: number;
  }) =>
    request<any>('/marketplace/transport/partners', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  createTransportBooking: (body: {
    transportPartnerId?: string;
    pickupMarket: string;
    destination: string;
    estimatedWeightKg: number;
    notes?: string;
  }) =>
    request<any>('/marketplace/transport/bookings', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMyTransportBookings: () => request<any[]>('/marketplace/transport/bookings'),

  // Custom Measurement Units (Requirement 11)
  createCustomUnit: (body: {
    name: string;
    symbol: string;
    measurementType: 'MASS' | 'VOLUME' | 'COUNT' | 'AREA' | 'LENGTH';
    conversionToBase: number;
    description?: string;
  }) =>
    request<any>('/units/custom', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Contributor Transparency (Requirement 4)
  getContributorPublicProfile: (contributorId: string) =>
    request<any>(`/marketplace/contributors/${contributorId}/public`),

  // =========================================================================
  // Direct Messaging, Offers & Email Preferences
  // =========================================================================
  createConversation: (body: {
    recipientId?: string;
    productId?: string;
    demandId?: string;
    advertisementId?: string;
    conversationType?: string;
    subject?: string;
    initialMessage?: string;
  }) =>
    request<any>('/messaging/conversations', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getConversations: (params?: { search?: string; includeArchived?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.includeArchived) qs.set('includeArchived', 'true');
    const q = qs.toString();
    return request<any[]>(`/messaging/conversations${q ? `?${q}` : ''}`);
  },

  getUnreadMessageCount: () => request<{ unreadCount: number }>('/messaging/unread-count'),

  getConversationDetails: (id: string) => request<any>(`/messaging/conversations/${id}`),

  getConversationMessages: (id: string, params?: { cursor?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.cursor) qs.set('cursor', params.cursor);
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return request<{ items: any[]; hasMore: boolean; nextCursor: string | null }>(
      `/messaging/conversations/${id}/messages${q ? `?${q}` : ''}`,
    );
  },

  sendMessage: (
    conversationId: string,
    body: {
      content: string;
      messageType?: string;
      attachmentUrl?: string;
      attachmentName?: string;
      attachmentMimeType?: string;
      attachmentSize?: number;
    },
  ) =>
    request<any>(`/messaging/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  markConversationRead: (conversationId: string) =>
    request<any>(`/messaging/conversations/${conversationId}/read`, { method: 'PATCH' }),

  archiveConversation: (conversationId: string, archive: boolean) =>
    request<any>(`/messaging/conversations/${conversationId}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ archive }),
    }),

  reportMessage: (messageId: string, reason: string) =>
    request<any>(`/messaging/messages/${messageId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  deleteMessage: (messageId: string) =>
    request<any>(`/messaging/messages/${messageId}`, { method: 'DELETE' }),

  blockUser: (blockedUserId: string, reason?: string) =>
    request<any>('/messaging/blocks', {
      method: 'POST',
      body: JSON.stringify({ blockedUserId, reason }),
    }),

  unblockUser: (blockedUserId: string) =>
    request<any>(`/messaging/blocks/${blockedUserId}`, { method: 'DELETE' }),

  getBlockedUsers: () => request<any[]>('/messaging/blocks'),

  uploadMessageAttachment: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{
      attachmentUrl: string;
      attachmentName: string;
      attachmentMimeType: string;
      attachmentSize: number;
    }>('/messaging/attachments', {
      method: 'POST',
      body: formData,
    });
  },

  // Purchase Offers & Negotiation
  createPurchaseOffer: (body: {
    conversationId: string;
    productId: string;
    quantity: number;
    proposedPrice: number;
    currency?: string;
    deliveryLocation?: string;
    expectedDeliveryDate?: string;
    deliveryTerms?: string;
    supportingDocUrl?: string;
    parentOfferId?: string;
  }) =>
    request<any>('/offers', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getConversationOffers: (conversationId: string) =>
    request<any[]>(`/offers/conversation/${conversationId}`),

  respondPurchaseOffer: (
    offerId: string,
    body: {
      action: 'ACCEPT' | 'REJECT' | 'COUNTER' | 'REQUEST_INFO' | 'ATTACH_CONTRACT';
      responseNote?: string;
      counterPrice?: number;
      counterQuantity?: number;
      counterDeliveryTerms?: string;
      contractDocUrl?: string;
    },
  ) =>
    request<any>(`/offers/${offerId}/respond`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Email Preferences & History
  getEmailPreferences: () => request<any>('/email/preferences'),

  updateEmailPreferences: (body: {
    smsAlerts?: boolean;
    emailAlerts?: boolean;
    pushAlerts?: boolean;
    emailPrefNewMessage?: boolean;
    emailPrefOfferUpdates?: boolean;
    emailPrefListings?: boolean;
    emailPrefAnnouncements?: boolean;
  }) =>
    request<any>('/email/preferences', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getEmailHistory: (limit = 30) => request<any[]>(`/email/history?limit=${limit}`),

  // Admin Communications & Moderation
  adminSendAnnouncement: (body: {
    title: string;
    message: string;
    targetRole?: string;
    sendEmail?: boolean;
  }) =>
    request<any>('/admin/communications/announce', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  adminSendDirectMessage: (body: {
    recipientId: string;
    subject?: string;
    message: string;
  }) =>
    request<any>('/admin/communications/direct', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  adminGetReportedMessages: (status?: string) =>
    request<any[]>(`/admin/communications/reports${status ? `?status=${status}` : ''}`),

  adminInspectReportedConversation: (conversationId: string) =>
    request<{ items: any[] }>(`/admin/communications/reports/${conversationId}/messages`),

  adminResolveMessageReport: (
    reportId: string,
    body: { status: 'INVESTIGATING' | 'RESOLVED' | 'DISMISSED'; adminNotes?: string },
  ) =>
    request<any>(`/admin/communications/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  adminSetMessagingPrivilege: (
    userId: string,
    body: { suspended: boolean; reason: string },
  ) =>
    request<any>(`/admin/communications/users/${userId}/messaging-privilege`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  adminGetEmailLogs: (params?: { status?: string; notificationType?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.notificationType) qs.set('notificationType', params.notificationType);
    const q = qs.toString();
    return request<any[]>(`/admin/communications/email-logs${q ? `?${q}` : ''}`);
  },

  // Independent Admin Notification Campaigns (Section 12)
  adminSearchUsersForCampaign: (search?: string, role?: string) => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (role) qs.set('role', role);
    const q = qs.toString();
    return request<any[]>(`/admin/communications/users/search${q ? `?${q}` : ''}`);
  },

  adminPreviewCampaign: (body: {
    targetGroup: string;
    targetUserIds?: string[];
    targetAttributeFilter?: {
      role?: string;
      vendorVerificationStatus?: string;
      hasActiveSubscription?: boolean;
    };
  }) =>
    request<{
      estimatedCount: number;
      targetGroup: string;
      audienceLabel: string;
      sampleRecipients: { id: string; displayName: string; role: string }[];
    }>('/admin/communications/campaigns/preview', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  adminCreateCampaign: (body: {
    title: string;
    message: string;
    priority?: string;
    deliveryChannel?: string;
    targetGroup: string;
    targetUserIds?: string[];
    targetAttributeFilter?: {
      role?: string;
      vendorVerificationStatus?: string;
      hasActiveSubscription?: boolean;
    };
    attachmentUrl?: string;
    attachmentName?: string;
    actionLabel?: string;
    actionUrl?: string;
    scheduledFor?: string;
  }) =>
    request<any>('/admin/communications/campaigns', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  adminListCampaigns: (params?: { targetGroup?: string; status?: string; priority?: string }) => {
    const qs = new URLSearchParams();
    if (params?.targetGroup) qs.set('targetGroup', params.targetGroup);
    if (params?.status) qs.set('status', params.status);
    if (params?.priority) qs.set('priority', params.priority);
    const q = qs.toString();
    return request<any[]>(`/admin/communications/campaigns${q ? `?${q}` : ''}`);
  },

  adminGetCampaignDetails: (id: string) =>
    request<any>(`/admin/communications/campaigns/${id}`),

  adminRetryCampaignFailed: (id: string) =>
    request<{ retried: number; succeeded: number }>(
      `/admin/communications/campaigns/${id}/retry-failed`,
      { method: 'POST' },
    ),

  adminCancelCampaign: (id: string) =>
    request<any>(`/admin/communications/campaigns/${id}/cancel`, { method: 'PATCH' }),

  // AI-Powered Personalized Recommendations
  getForYouRecommendations: (limit = 8) =>
    request<{
      isPersonalized: boolean;
      personalizationEnabled: boolean;
      isColdStart: boolean;
      strategyLabel: string;
      recommendedProducts: any[];
      recommendedSuppliers: any[];
      marketOpportunities: any[];
    }>(`/recommendations/for-you?limit=${limit}`),

  trackBehavior: (body: {
    eventType:
      | 'SEARCH'
      | 'VIEW'
      | 'CLICK'
      | 'FAVORITE'
      | 'SHOPPING_LIST_ADD'
      | 'MESSAGE_SENT'
      | 'INQUIRY'
      | 'OFFER_SENT';
    searchQuery?: string;
    productId?: string;
    categoryId?: string;
    marketId?: string;
    vendorProfileId?: string;
    advertisementId?: string;
  }) =>
    request<{ tracked: boolean }>('/recommendations/track', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getPersonalizationProfile: () =>
    request<{
      personalizationEnabled: boolean;
      totalInteractions: number;
      lastResetAt: string | null;
      topCategories: { id: string; name: string; affinity: number }[];
      topMarkets: { id: string; name: string; city: string; affinity: number }[];
      topKeywords: { keyword: string; score: number }[];
    }>('/recommendations/profile'),

  setPersonalizationPrivacy: (personalizationEnabled: boolean) =>
    request<{ personalizationEnabled: boolean }>('/recommendations/privacy', {
      method: 'PATCH',
      body: JSON.stringify({ personalizationEnabled }),
    }),

  resetRecommendationHistory: () =>
    request<{ success: boolean; message: string }>('/recommendations/history', {
      method: 'DELETE',
    }),

  // Paid Wholesale Inquiries & Admin Review
  getB2BFeeInfo: () =>
    request<{ isExemptAdmin: boolean; feeAmount: number; currency: string }>(
      '/marketplace/b2b/fee-info',
    ),

  getMyB2BInquiries: () => request<any[]>('/marketplace/b2b/inquiries/me'),

  getAdminB2BInquiries: (status?: string) =>
    request<any[]>(
      `/marketplace/admin/b2b/inquiries${status ? `?status=${encodeURIComponent(status)}` : ''}`,
    ),

  reviewB2BInquiry: (
    id: string,
    body: { decision: 'APPROVE' | 'REJECT'; rejectionReason?: string },
  ) =>
    request<any>(`/marketplace/admin/b2b/inquiries/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Admin Registered Users Management
  getAdminRegisteredUsers: (limit = 100) =>
    request<{ users: any[]; unreadRegistrationAlerts: number }>(
      `/admin/registered-users?limit=${limit}`,
    ),

  markAdminRegistrationAlertsRead: () =>
    request<{ success: boolean }>('/admin/registered-users/alerts-read', {
      method: 'PATCH',
    }),

  updateAdminVendorAddress: (
    userId: string,
    body: { address1?: string; address2?: string },
  ) =>
    request<any>(`/admin/registered-users/${userId}/address`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  updateAdminUserFullInfo: (userId: string, body: any) =>
    request<any>(`/admin/registered-users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  reviewAdminRegisteredUser: (
    userId: string,
    body: { action: 'APPROVE' | 'REJECT'; reason?: string },
  ) =>
    request<any>(`/admin/registered-users/${userId}/review`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  removeAdminRegisteredUser: (userId: string) =>
    request<{ success: boolean; message: string; id: string }>(
      `/admin/registered-users/${userId}`,
      { method: 'DELETE' },
    ),

  // Price Reports Active/Inactive & Own Delete
  setPriceReportActiveState: (id: string, isActive: boolean) =>
    request<{ id: string; isActive: boolean; closedAt: string | null; availabilityStatus: string }>(
      `/price-reports/${id}/active`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      },
    ),

  deleteOwnPriceReport: (id: string) =>
    request<{ success: boolean; id: string }>(`/price-reports/${id}`, {
      method: 'DELETE',
    }),

  // Product & Supplier Engagement (Rate, Like, Favourite)
  engageProduct: (
    productId: string,
    body: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) =>
    request<any>(`/engagement/product/${productId}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getProductEngagement: (productId: string) =>
    request<any>(`/engagement/product/${productId}`),

  engageSupplier: (
    vendorProfileId: string,
    body: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) =>
    request<any>(`/engagement/supplier/${vendorProfileId}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getSupplierEngagement: (vendorProfileId: string) =>
    request<any>(`/engagement/supplier/${vendorProfileId}`),

  getMyFavourites: () =>
    request<{ productIds: string[]; vendorProfileIds: string[] }>('/engagement/my-favourites'),

  // Contract-Based Price Protection
  createPriceContract: (body: {
    supplierId?: string;
    customerId?: string;
    productId: string;
    unitSymbol?: string;
    agreedPrice: number;
    quantity: number;
    terms?: string;
    endDate: string;
  }) =>
    request<any>('/contracts', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMyContracts: () => request<any[]>('/contracts/me'),

  proposeContractPrice: (contractId: string, body: { newPrice: number; reason?: string }) =>
    request<any>(`/contracts/${contractId}/propose-price`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  respondContractPrice: (contractId: string, decision: 'ACCEPT' | 'REJECT') =>
    request<any>(`/contracts/${contractId}/respond-price`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    }),

  updateContractStatus: (contractId: string, status: 'COMPLETED' | 'TERMINATED' | 'EXPIRED') =>
    request<any>(`/contracts/${contractId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Vendor-Scoped Ads
  getMyVendorAds: () => request<{ items: any[]; total: number }>('/marketplace/vendor/my-ads'),

  deleteVendorAd: (id: string) =>
    request<{ success: boolean; id: string }>(`/marketplace/ads/${id}`, {
      method: 'DELETE',
    }),

  getPromotionRequests: () => request<any[]>('/marketplace/admin/promotions'),

  reviewPromotionRequest: (id: string, decision: 'APPROVE' | 'REJECT') =>
    request<any>(`/marketplace/admin/ads/${id}/promotion`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    }),
};
