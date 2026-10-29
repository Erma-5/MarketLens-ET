# MarketLens ET — Security Architecture & Threat Model

This document specifies the threat model, security controls, and defensive engineering practices implemented in MarketLens ET to ensure data authenticity, user privacy, and system integrity.

---

## 1. Threat Model & Assets

### Protected Assets
1. **User Credentials & Identity**: Passwords, email addresses, session tokens.
2. **Observation Provenance**: Immutability of contributor timestamps, original units, and reported values.
3. **Market Benchmark Integrity**: Defense against artificial price inflation/deflation, spam bot attacks, and fraudulent data injection.
4. **Administrative & Moderation Authority**: Guarding moderator status toggles and audit trails.

### Primary Threat Vectors & Countermeasures

| Threat Vector | Potential Impact | Implemented Countermeasure |
| :--- | :--- | :--- |
| **SQL Injection (SQLi)** | Unauthorized DB read/write | Fully parameterized queries via Prisma ORM; zero raw string SQL concatenation. |
| **Cross-Site Scripting (XSS)** | Session theft, UI defacement | Framework-native React JSX escaping; strict Content Security Policy (`script-src 'self'`); zero use of `dangerouslySetInnerHTML`. |
| **Session Hijacking / XSS Theft** | Account takeover | `HttpOnly`, `SameSite=Lax`, `Secure` cookies; tokens never stored in `localStorage`. |
| **Privilege Escalation** | Regular user grants self admin role | Hardcoded server-side assignment `role: Role.USER` on registration; `RolesGuard` strictly validates server session role. |
| **Insecure Direct Object Reference (IDOR)** | Editing other users' submissions | Strict server-side ownership verification (`report.contributorId === user.id`) before permitting edits. |
| **Data Manipulation / Typo Skew** | Skewed market median prices | Interquartile Range (IQR) outlier detection flags observations $> 1.5\times$ IQR for human review. |
| **Brute-Force & Denial of Service** | Resource exhaustion, credential stuffing | `@nestjs/throttler` rate limiting (120 req/min) on public and submission endpoints. |
| **Credential Leakage** | Database compromise exposure | Memory-hard `crypto.scrypt` with unique 16-byte random salts per user. |

---

## 2. Authentication & Session Security

- **Password Hashing**:
  $$\text{Hash} = \text{scrypt}(\text{password}, \text{salt}_{16\text{B}}, N=16384, r=8, p=1, \text{keyLen}=64)$$
  Passwords are never stored in plaintext and never logged, even on failed login attempts.
- **Constant-Time Comparison**:
  Uses `crypto.timingSafeEqual` to eliminate timing attack side-channels during credential verification.
- **Cookie Security**:
  ```http
  Set-Cookie: marketlens_token=<jwt>; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800
  ```
- **Session Termination**:
  On `/auth/logout`, cookies are invalidated and client state is completely reset with a hard redirect.

---

## 3. Role-Based Access Control (RBAC)

Hierarchical role model:

$$\text{ADMIN} \subset \text{MODERATOR} \subset \text{USER}$$

```
                ┌─────────────┐
                │    ADMIN    │ ── Full audit trail, user role management
                └──────┬──────┘
                       │ inherits
                ┌──────▼──────┐
                │  MODERATOR  │ ── Review queue, approve, reject, flag anomalies
                └──────┬──────┘
                       │ inherits
                ┌──────▼──────┐
                │    USER     │ ── Submit price observations, edit own pending reports
                └─────────────┘
```

- Endpoint protection is enforced at the controller layer via `@UseGuards(JwtAuthGuard, RolesGuard)`.
- Client-side role checks are strictly for UI presentation and never treated as a security boundary.

---

## 4. Input Sanitization & Validation

1. **DTO Whitelisting**:
   NestJS `ValidationPipe` is configured with `whitelist: true` and `forbidNonWhitelisted: true`, discarding unknown fields to prevent mass assignment vulnerabilities.
2. **Monetary Precision**:
   All monetary calculations use `Prisma.Decimal` (mapped to PostgreSQL `DECIMAL(12, 2)`), preventing floating-point rounding errors.
3. **Date Boundary Checks**:
   - Rejects future observation dates (allowing maximum 1-hour clock drift).
   - Rejects stale observation dates older than 90 days.
4. **Dimension Isolation**:
   Unit conversion is mathematically restricted to matching physical dimensions (MASS $\leftrightarrow$ MASS, VOLUME $\leftrightarrow$ VOLUME). Mass cannot be converted to volume without an explicit density specification.

---

## 5. Network & Deployment Hardening

- **Host Binding**: Applications listen exclusively on `127.0.0.1` (localhost) rather than `0.0.0.0` during local testing.
- **HTTP Security Headers (via Helmet)**:
  - `Content-Security-Policy`: Restricts scripts, objects, and connect sources.
  - `X-Frame-Options: SAMEORIGIN`: Prevents iframe clickjacking attacks.
  - `X-Content-Type-Options: nosniff`: Prevents MIME-type sniffing exploits.
- **CORS Policy**: Restricted strictly to authorized frontend origins (`http://localhost:5173`, `http://127.0.0.1:5173`) with credentials allowed.
