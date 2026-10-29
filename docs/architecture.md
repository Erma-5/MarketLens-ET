# MarketLens ET — Architecture & Implementation Plan
**Ethiopian Market Price Intelligence Platform**
*“Better Prices. Stronger Communities.”*

---

## 1. System Architecture Overview

MarketLens ET is structured as a TypeScript monorepo using npm workspaces:

```
marketlens-et/
├── apps/
│   ├── web/                     # React + Vite + Tailwind CSS + TanStack Query + React Router
│   └── api/                     # NestJS + Prisma ORM + PostgreSQL + Swagger + Helmet
├── packages/
│   └── shared/                  # Shared types, Zod schemas, validation contracts & conversion math
├── prisma/
│   ├── schema.prisma            # PostgreSQL normalized database schema
│   ├── migrations/              # Prisma migration history
│   └── seed.ts                  # Comprehensive illustrative seed data
├── docs/
│   ├── data-quality.md          # Unit conversion, outlier detection, and aggregation rules
│   ├── architecture.md          # Architecture decisions, ERD, and component diagrams
│   └── security.md              # Security controls, auth, CSRF, and RBAC model
├── docker-compose.yml           # PostgreSQL 16 service for local dev and testing
├── .env.example                 # Documented template for environment variables
├── package.json                 # Monorepo root scripts and workspace orchestration
└── README.md                    # Setup, testing, and deployment guide
```

---

## 2. Database Schema Design (Prisma / PostgreSQL)

### Normalized Entities & Relations
1. **User**: Contributor, Moderator, or Admin. Password hashed with Argon2id. Never exposed in public responses.
2. **ProductCategory**: Food staples, Vegetables, Fruits, Grains & Flours, Edible Oils, etc.
3. **MeasurementUnit**: Mass (`kg`, `g`), Volume (`L`, `ml`), Count (`piece`). Holds `conversionToBase` (e.g., 1000g = 1kg).
4. **Product**: Belongs to a Category, references a Canonical Unit (e.g., Tomatoes -> kg).
5. **Market**: Ethiopian markets initially starting in Arba Minch (Sikela Market, Secha Market, Limat Market, Nech Sar Market). Supports city, region, coordinates (optional), and active flag.
6. **PriceReport**: Core transaction model.
   - Original reported price & unit (`Decimal`, `originalUnitId`).
   - Normalized price & unit in canonical base (`Decimal`, `normalizedPrice`, `normalizedUnitId`).
   - Quantity (`Decimal`, default 1).
   - Observation date (`DateTime`) distinct from creation/moderation dates.
   - Status: `PENDING`, `APPROVED`, `REJECTED`, `NEEDS_CORRECTION`.
   - Moderation metadata: `moderatedById`, `moderatedAt`, `moderationReason`.
7. **AuditLog**: Immutable append-only log recording actor, action, entity type, entity ID, and non-sensitive metadata.

---

## 3. Data Trustworthiness & Price Intelligence Domain Logic

- **Unit Normalization**: Only converts between identical measurement dimensions (Mass <-> Mass, Volume <-> Volume). Cross-dimension conversion is blocked without explicit density metadata.
- **Price Aggregation**:
  - Excludes rejected reports.
  - Public comparison endpoints display approved reports only.
  - Calculates Median, Min, Max, and Interquartile range (IQR) to reduce vulnerability to rogue outliers.
  - Computes data freshness and explicit sample sizes (n). Displays "Sparse Data" badges when n < 3 and "Outdated" badges when the latest observation exceeds 14 days.
- **Duplicate & Outlier Detection**: Flags reports with extreme deviation (> 2.5x IQR or > 3 sigma) or duplicate submissions within the same market, product, and observation window for moderator inspection.

---

## 4. Security Architecture

1. **Authentication**:
   - Argon2id hashing for all passwords.
   - Secure HttpOnly, SameSite=Lax, Secure cookies (`__Host-marketlens_session` or standard fallback).
   - Server-side session verification.
2. **Authorization & RBAC**:
   - `RolesGuard` protecting moderator/admin endpoints (`USER`, `MODERATOR`, `ADMIN`).
   - Ownership guard preventing users from editing or accessing private submissions of other contributors.
3. **Input Validation**:
   - Strict DTO validation with class-validator / Zod.
   - Numeric range checks: strictly positive prices (> 0), reasonable date bounds (cannot be in the future, cannot exceed 90 days in past).
4. **Protection Mechanisms**:
   - Rate limiting on auth (`/auth/login`, `/auth/register`) and submissions (`/price-reports`).
   - CSRF tokens for mutating cookie-backed requests.
   - Security headers with `Helmet` (CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`).
   - CORS restricted to verified frontend origin.

---

## 5. UI/UX Design System & Mobile-First Approach

- **Color Palette**:
  - Background: `#F8FAF7` (warm off-white)
  - Primary Green: `#178354` (forest green, reflecting Ethiopian agricultural vibrancy)
  - Dark Green: `#105C3B` (rich contrast for headers and hover states)
  - Main Text: `#17231D` (high readability dark charcoal)
  - Secondary Text: `#65736A`
  - Border: `#E1E8E2`
  - Accent Gold: `#D6A32A` (warm Ethiopian golden yellow)
- **Typography & Layout**:
  - Modern sans-serif (Inter / system fallback), responsive fluid sizing, 44px minimum touch targets on mobile.
- **Core Screens**:
  1. *Home Page*: Product quick-search, market picker, recent verified prices, summary analytics, trust banner.
  2. *Submit Price Page*: Polished, intuitive form with live price-per-unit preview, duplicate warnings, and instant status confirmation.
  3. *Market Comparison Page*: Cross-market price comparison matrix, median badges, data freshness indicators.
  4. *Price History Page*: Interactive Recharts line chart with observation tooltips, sample counts, and data table.
  5. *Markets Page*: Directory of Arba Minch markets with active observation metrics.
  6. *Contributor Dashboard*: Personal submission tracking, status pills, moderator feedback.
  7. *Moderation Dashboard*: Triage queue for pending reports, outlier inspection modal, audit logs, and status update controls.

---

## 6. Verification Plan

### Automated Security Check
- **Security Scanner**: Run a scan on all newly created backend and frontend source files to identify common vulnerabilities (e.g., XSS, SQL injection, hardcoded secrets). If findings are detected, auto-apply the fix and document the results.
- **Security Audit**: Audit the code for design-level security issues (input validation, secrets handling, auth checks, CSRF, rate limiting). Document findings and remediations in the final project documentation.

### Automated Functional & Integration Tests
- **Unit Tests**: Unit conversion logic, IQR outlier detection, price normalization, and duplicate detection.
- **API Tests**: Authentication, role permissions, price submission validation, anonymous public filtering, moderator approval workflow.
- **Frontend Tests**: Submit price form validation, price comparison table rendering, and authenticated route guards.
