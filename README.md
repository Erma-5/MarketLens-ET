# MarketLens ET — Ethiopian Market Price Intelligence Platform
> **“Better Prices. Stronger Communities.”**

MarketLens ET is a full-stack, mobile-first market intelligence platform designed for Ethiopian local markets. The platform enables consumers, vendors, and community researchers to submit, compare, verify, and understand observed prices of everyday food staples.

Initial launch focus: **Arba Minch**, Gamo Zone, South Ethiopia (Sikela Central Market, Secha Highland Market  , Limat Farmers Market, and Nech Sar Outpost Market).

---

## 🏛️ System Architecture

MarketLens ET is structured as a TypeScript monorepo using npm workspaces:

```
marketlens-et/
├── apps/
│   ├── web/                     # React 18 + Vite + Tailwind CSS + TanStack Query + React Router + Recharts
│   └── api/                     # NestJS + Prisma ORM + PostgreSQL + Swagger + Helmet + Throttler
├── packages/
│   └── shared/                  # Shared domain contracts, Zod schemas, unit conversion, and IQR stats
├── prisma/
│   ├── schema.prisma            # PostgreSQL normalized schema (User, Product, Market, PriceReport, AuditLog)
│   ├── migrations/              # Prisma migration records
│   └── seed.ts                  # Comprehensive illustrative Arba Minch seed dataset
├── docs/
│   ├── data-quality.md          # Formal statistical, IQR anomaly, and unit normalization rules
│   ├── architecture.md          # Architecture decisions, ERD, and component diagrams
│   └── security.md              # Security controls, auth, CSRF, and RBAC model
├── .github/
│   └── workflows/ci.yml         # GitHub Actions automated test & build pipeline
├── docker-compose.yml           # PostgreSQL 16 Alpine container configuration
├── .env.example                 # Documented environment variable template
├── package.json                 # Monorepo workspace configuration
└── README.md
```

---

## 🚀 Key Features

1. **Community Price Submissions**:
   - Touch-friendly, mobile-first price reporting form.
   - Live price-per-canonical unit preview (e.g. 500g at 26 ETB $\rightarrow$ 52.00 ETB / kg).
   - Strict validation: rejects non-positive prices, future observation dates, and dates $> 90$ days old.
   - Immediate confirmation with moderation status badge (`PENDING`).
2. **Cross-Market Price Comparisons**:
   - Interactive matrix comparing prices across Arba Minch markets.
   - Calculates **Median Price**, range spread (Min – Max), and total observation counts ($n$).
   - Explicit data trustworthiness indicators: **Sparse Sample Warning ($n < 3$)** and **Outdated Data Warning ($> 14$ days)**.
3. **Price Trends & Historical Analytics**:
   - Interactive Recharts line chart illustrating daily median trajectories over 7d, 30d, or 90d.
   - Non-continuous plotting across gaps to avoid misleading interpolations.
   - Expandable table of underlying verified community observations.
4. **Moderator Control Center & Triage**:
   - Incoming submission triage queue for moderators and administrators.
   - Automated system flags for **Price Anomalies ($> 1.5\times$ IQR)** and **Duplicate Candidates**.
   - One-click workflow to **Approve**, **Reject** (with mandatory reason), or **Request Correction**.
   - Immutable audit trail recording administrative actions.
5. **Contributor Portal**:
   - Submission history tracking with real-time moderation status pills.
   - Edit-and-resubmit workflow for reports flagged with `NEEDS_CORRECTION`.

---

## 🔒 Security & Data Trust Guarantees

MarketLens ET adheres to rigorous production security practices:

- **Password Hashing**: Memory-hard `crypto.scrypt` with unique 16-byte cryptographically random salts.
- **Session Architecture**: Secure server-managed sessions using `HttpOnly`, `SameSite=Lax`, and `Secure` (production) cookies.
- **RBAC**: Strict server-side role validation hierarchy (`ADMIN` $\rightarrow$ `MODERATOR` $\rightarrow$ `USER`).
- **Resource Ownership**: Users can only access and modify their own unpublished submissions.
- **Rate Limiting**: Built-in Throttler protecting authentication and submission endpoints against abuse.
- **HTTP Security Headers**: `Helmet` enforcing Content Security Policy (CSP), `X-Content-Type-Options: nosniff`, and clickjacking protection (`X-Frame-Options: SAMEORIGIN`).
- **Network Isolation**: Applications bind to `127.0.0.1` (localhost) rather than insecure `0.0.0.0`.
- **Zero Secrets Committed**: Zero production secrets in code. Multi-tiered resolution from environment variables.

---

## 🛠️ Quick Start & Local Setup

### Prerequisites
- **Node.js** (v20+ recommended)
- **npm** (v10+)
- **Docker & Docker Compose** (for PostgreSQL)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/marketlens-et.git
cd marketlens-et
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Start PostgreSQL Database
```bash
docker compose up -d
```

### 4. Run Migrations & Seed Database
```bash
# Generate Prisma Client
npm run db:generate

# Run Migrations
npm run db:migrate

# Seed illustrative Arba Minch data and demo accounts
npm run db:seed
```

### 5. Start Development Servers
```bash
# Starts both Backend API (port 4000) and Web App (port 5173) concurrently
npm run dev
```

Visit the web application at: **`http://localhost:5173`**  
Access Swagger API documentation at: **`http://localhost:4000/api/docs`**

---

## 👤 Illustrative Demo Accounts (Development Only)

For rapid recruiter evaluation and testing, the seed script provisions the following accounts:

| Role | Email | Password | Access Rights |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@marketlens.et` | `Admin@12345` | Full system access, audit logs, catalog management |
| **Moderator** | `moderator@marketlens.et` | `Mod@12345` | Pending review queue, report approval/rejection |
| **Contributor** | `tadesse@marketlens.et` | `User@12345` | Price submissions, personal submission history |
| **Vendor** | `chaltu@marketlens.et` | `User@12345` | Market stall price contributor |

*(Note: The login page includes convenient one-click "Demo Quick-Fill" buttons for these development accounts.)*

---

## 🧪 Automated Testing

MarketLens ET includes comprehensive test suites across the entire stack:

```bash
# Run all tests (Backend unit tests + Frontend component & validation tests)
npm test

# Run backend unit & integration tests only
npm run test --workspace=marketlens-api

# Run frontend tests only
npm run test --workspace=marketlens-web
```

### Automated Test Coverage Highlights
- **Mathematical Unit Normalization**: Tests valid mass-to-mass conversions (grams to kg), volume-to-volume conversions, and verifies that cross-dimensional conversions (mass to volume) are strictly rejected.
- **IQR & Anomaly Rules**: Tests odd/even sample median calculation, Interquartile Range boundaries, and outlier detection.
- **Duplicate Detection**: Tests candidate duplicate flagging when observations share contributor, market, and date within 24 hours.
- **Role Hierarchy & RBAC**: Tests that `ADMIN` satisfies moderator endpoints, `MODERATOR` satisfies staff routes, and unprivileged `USER` requests are blocked.
- **Frontend Form Validation**: Verifies client-side validation rules for negative prices, future dates, and required fields.

---

## 📚 API Endpoints Summary

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register contributor account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate and receive HttpOnly cookie |
| `POST` | `/api/v1/auth/logout` | Authenticated | Invalidate session cookies |
| `GET` | `/api/v1/auth/me` | Authenticated | Retrieve current session profile |
| `GET` | `/api/v1/products` | Public | List active products with canonical units |
| `GET` | `/api/v1/markets` | Public | List active markets with observation counts |
| `POST` | `/api/v1/price-reports` | Authenticated | Submit observed market price report |
| `GET` | `/api/v1/price-reports` | Public | List approved public price observations |
| `GET` | `/api/v1/users/me/price-reports` | Authenticated | View current user's submitted reports |
| `PATCH` | `/api/v1/price-reports/:id` | Owner | Update report under correction request |
| `GET` | `/api/v1/comparisons/prices` | Public | Cross-market price matrix & benchmarks |
| `GET` | `/api/v1/analytics/price-history` | Public | Historical price trajectories over time |
| `GET` | `/api/v1/analytics/summary` | Public | Platform-wide intelligence summary |
| `GET` | `/api/v1/admin/price-reports/pending` | Moderator / Admin | Triage queue of pending submissions |
| `PATCH` | `/api/v1/admin/price-reports/:id/moderate` | Moderator / Admin | Approve, reject, or request correction |
| `GET` | `/api/v1/admin/audit-logs` | Admin | View immutable system audit records |

---

## 📄 License
This project is open-source under the [MIT License](LICENSE).
