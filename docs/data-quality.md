# MarketLens ET — Data Quality & Trustworthiness Specification

This document formalizes the statistical, normalization, and moderation rules enforced by MarketLens ET to guarantee reliable market intelligence.

---

## 1. Core Principles

1. **Observed vs. Guaranteed**: MarketLens ET reports observed price observations submitted by community contributors and vendors, not legally binding or guaranteed market prices.
2. **Provenance & Freshness**: Every price display must expose observation timestamp, sample count ($n$), and verification status.
3. **Canonical Unit Normalization**: Price comparisons are conducted only after mathematically rigorous conversion to the product's canonical measurement unit.

---

## 2. Unit System & Compatibility Matrix

Measurement units are strictly partitioned into three physical dimensions:

| Dimension | Base Unit | Supported Units & Conversion Factors |
| :--- | :--- | :--- |
| **MASS** | Kilogram (`kg`) | `kg` (1.0), `g` (0.001), `quintal` (100.0) |
| **VOLUME** | Litre (`L`) | `L` (1.0), `ml` (0.001) |
| **COUNT** | Piece (`piece`) | `piece` (1.0), `dozen` (12.0) |

### Strict Dimension Isolation Rule
$$\text{Conversion}(\text{Unit}_A \rightarrow \text{Unit}_B) = \text{Valid} \iff \text{Dimension}(\text{Unit}_A) = \text{Dimension}(\text{Unit}_B)$$

- Volume cannot be converted to Mass (e.g., Litre of cooking oil to Kilogram) without an explicit density factor defined in the product catalog.
- Packaged goods cannot be compared directly with bulk goods unless package size and unit are identical or strictly convertible.

---

## 3. Moderation Status Lifecycle

```
[ Contributor Submits Report ]
               │
               ▼
          [ PENDING ] ──(Duplicate or Outlier Flagged)
               │
      ┌────────┴────────┐
      ▼                 ▼
 [ APPROVED ]      [ REJECTED ]
      │                 │
      ▼                 ▼
(Visible in       (Excluded from
 Public Feeds &    Comparisons &
 Comparisons)      Analytics)
      │
      ▼ (If minor issue)
 [ NEEDS_CORRECTION ] ──> Contributor edits and resubmits
```

- **PENDING**: Default status upon submission. Excluded from public comparisons, visible only to contributor and moderators.
- **APPROVED**: Formally reviewed or passed automated trusted-tier validation. Included in aggregations and historical trends.
- **REJECTED**: Confirmed spam, abusive, or wildly inaccurate. Excluded from all metrics.
- **NEEDS_CORRECTION**: Flagged with moderator notes (e.g., wrong unit or mistyped digit); contributor can revise and resubmit.

---

## 4. Aggregation & Statistical Metrics

To resist skewing by accidental typo or manipulation, MarketLens ET prioritizes the **Median** over the mean:

$$\text{Median Price} = \tilde{x}$$

For sample $X = [x_1, x_2, \dots, x_n]$ sorted in ascending order:
- If $n$ is odd: $x_{(n+1)/2}$
- If $n$ is even: $\frac{x_{n/2} + x_{n/2 + 1}}{2}$

### Data Freshness & Reliability Badges
- **Fresh**: Observed within the last 7 days.
- **Stale / Outdated**: Observed $> 14$ days ago. UI must display an *Outdated Data* badge.
- **Sparse Sample**: $n < 3$ observations. UI must display a *Sparse Sample Warning* to prevent premature conclusions.
- **Reliable Sample**: $n \ge 5$ observations with IQR spread within expected bounds.

---

## 5. Anomaly & Outlier Flagging

During submission and moderation triage, observations are evaluated against historical IQR (Interquartile Range):
$$\text{IQR} = Q_3 - Q_1$$
$$\text{Lower Bound} = \max(1, Q_1 - 1.5 \times \text{IQR})$$
$$\text{Upper Bound} = Q_3 + 1.5 \times \text{IQR}$$

- If $x < \text{Lower Bound}$ or $x > \text{Upper Bound}$, the report is flagged with `UNUSUAL_PRICE` for prioritized human review. It is NOT silently discarded, recognizing real hyper-inflation or sudden shortages.
- **Duplicate Detection**: Reports matching $(\text{Contributor}, \text{Product}, \text{Market}, \text{ObservationDate})$ within $\pm 24$ hours are flagged with `DUPLICATE_CANDIDATE`.
