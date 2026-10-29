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
    const errorMsg =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    const displayMsg = Array.isArray(errorMsg) ? errorMsg.join(', ') : String(errorMsg);
    throw new ApiError(displayMsg, response.status, data?.error);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (body: { displayName: string; email: string; password: string }) =>
    request<{ user: any; token: string }>('/auth/register', {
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

  // Price Reports
  createPriceReport: (body: {
    productId: string;
    marketId: string;
    originalPrice: number;
    originalUnitId: string;
    quantity?: number;
    observationDate: string;
    notes?: string;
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
  comparePrices: (params: { productId: string; marketIds?: string[] }) => {
    const query = new URLSearchParams();
    query.set('productId', params.productId);
    if (params.marketIds && params.marketIds.length > 0) {
      query.set('marketIds', params.marketIds.join(','));
    }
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

  moderateReport: (id: string, body: { status: string; moderationReason?: string }) =>
    request<any>(`/admin/price-reports/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getAuditLogs: (limit?: number) =>
    request<any[]>(`/admin/audit-logs${limit ? `?limit=${limit}` : ''}`),
};
