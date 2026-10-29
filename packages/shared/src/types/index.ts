export enum UserRole {
  USER = 'USER',
  MODERATOR = 'MODERATOR',
  ADMIN = 'ADMIN',
}

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum ReportStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  NEEDS_CORRECTION = 'NEEDS_CORRECTION',
}

export enum MeasurementType {
  MASS = 'MASS',
  VOLUME = 'VOLUME',
  COUNT = 'COUNT',
}

export interface UserSummary {
  id: string;
  displayName: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: string | Date;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface MeasurementUnit {
  id: string;
  name: string;
  symbol: string;
  measurementType: MeasurementType;
  conversionToBase: number; // e.g., 1 kg = 1, 1 g = 0.001
  isActive: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  category?: ProductCategory;
  description?: string | null;
  canonicalUnitId: string;
  canonicalUnit?: MeasurementUnit;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface Market {
  id: string;
  name: string;
  slug: string;
  city: string;
  region: string;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count?: {
    priceReports?: number;
  };
}

export interface PriceReport {
  id: string;
  productId: string;
  product?: Product;
  marketId: string;
  market?: Market;
  contributorId: string;
  contributor?: {
    id: string;
    displayName: string;
  };
  originalPrice: number;
  originalUnitId: string;
  originalUnit?: MeasurementUnit;
  normalizedPrice?: number | null;
  normalizedUnitId?: string | null;
  normalizedUnit?: MeasurementUnit;
  quantity: number;
  observationDate: string | Date;
  notes?: string | null;
  status: ReportStatus;
  moderationReason?: string | null;
  moderatedById?: string | null;
  moderatedBy?: {
    id: string;
    displayName: string;
  };
  moderatedAt?: string | Date | null;
  isOutlier?: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface AuditLog {
  id: string;
  actorId?: string | null;
  actor?: {
    id: string;
    displayName: string;
    email: string;
  };
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string | Date;
}

export interface PriceComparisonSummary {
  productId: string;
  productName: string;
  canonicalUnit: string;
  markets: {
    marketId: string;
    marketName: string;
    city: string;
    reportCount: number;
    medianPrice: number;
    minPrice: number;
    maxPrice: number;
    latestObservationDate: string;
    isSparse: boolean;
    isOutdated: boolean;
  }[];
  overallMedian: number;
  overallMin: number;
  overallMax: number;
  totalObservations: number;
}

export interface PriceHistoryPoint {
  date: string;
  marketId: string;
  marketName: string;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
  observationCount: number;
}

export interface PlatformSummaryStats {
  totalReports: number;
  approvedReports: number;
  pendingReports: number;
  activeMarkets: number;
  trackedProducts: number;
  registeredContributors: number;
  lastUpdated: string;
}
