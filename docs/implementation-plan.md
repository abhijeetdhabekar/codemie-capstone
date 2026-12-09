# Implementation Plan — EPMCDMETST-77366 / EPMCDMETST-77367

**Repo:** https://github.com/abhijeetdhabekar/codemie-capstone.git  
**Jira Epic:** [EPMCDMETST-77366](https://jiraeu.epam.com/browse/EPMCDMETST-77366) — *Enable online payments with provider confirmation (Card/UPI)*  
**Jira Story:** [EPMCDMETST-77367](https://jiraeu.epam.com/browse/EPMCDMETST-77367) — *As a Shopper/Customer, I want to pay online during checkout, so that my order is confirmed immediately*

---

## 1) Summary
Implement an online-payment checkout flow for **Card/UPI** that produces explicit **success / failure / cancel** outcomes, keeps the existing **COD** flow intact, and ensures an order is **only shown as Paid when payment succeeds**, per **EPMCDMETST-77367**.

## 2) Scope (Approved Stories Only)
- **EPMCDMETST-77366 (Epic)** — planning umbrella
- **EPMCDMETST-77367 (Story)** — online payment initiation + UX handling for success/failure/cancel, and correct paid-state behavior

## 3) Assumptions & Constraints
### Assumptions
- A payment provider (or provider sandbox) will be available, but the exact provider is not fixed in Jira; we will implement a **provider-adapter boundary** so the team can plug in a concrete provider with minimal churn.
- Auth remains required for checkout (no guest checkout work is included).

### Constraints observed in codebase (relevant paths)
- Checkout currently posts directly to order creation: `ecommerce-store/client/src/pages/CheckoutPage.jsx` → `POST /api/orders`.
- Order creation is **Private** and depends on JWT auth: `ecommerce-store/server/routes/orderRoutes.js` (`router.route('/').post(protect, createOrder)`), `ecommerce-store/server/middleware/authMiddleware.js`.
- Server already re-validates item prices/stock and calculates totals: `ecommerce-store/server/controllers/orderController.js`.
- Order paid state is represented by `isPaid` and `paidAt`: `ecommerce-store/server/models/Order.js`.

## 4) Story Sequencing & Dependencies
Only one approved story; sequencing is internal:

| Order | Jira Key | Approach | Dependencies | Area |
|---:|---|---|---|---|
| 1 | EPMCDMETST-77367 | Add payment-attempt API + update checkout to follow success/failure/cancel paths; ensure Paid state only on success | Payment provider decision / sandbox creds (external) | Backend + Frontend |

## 5) Detailed, Ordered Tasks
Estimates use **ideal days**.

### 5.1 Design/Decision (required to avoid rework)
1. **Decide payment-flow contract and provider integration approach**
   - **Covers:** EPMCDMETST-77367
   - **Affected modules/files:** (decision influences) `ecommerce-store/client/src/pages/CheckoutPage.jsx`, `ecommerce-store/server/controllers/orderController.js`
   - **Execution order / dependencies:** Must be done before implementing API + UI
   - **Effort:** 0.5 day
   - **Notes:** Confirm whether we create the Order **before** payment (then set `isPaid=true` on success) or create the Order **after** payment success. Given current architecture (stock decrement happens at order creation in `orderController.js`), prefer **create order only after payment success** to avoid stock decremented for failed/cancelled payments.

### 5.2 Backend (API)
2. **Introduce payment attempt endpoint (server-side) for Card/UPI**
   - **Covers:** EPMCDMETST-77367
   - **Affected modules/files:**
     - New: `ecommerce-store/server/controllers/paymentController.js`
     - New: `ecommerce-store/server/routes/paymentRoutes.js`
     - Update: `ecommerce-store/server/server.js` (mount `/api/payments`)
     - Reuse: `ecommerce-store/server/middleware/authMiddleware.js` (`protect`)
   - **Execution order / dependencies:** After Task 1
   - **Effort:** 1–1.5 days
   - **Implementation intent (plan-level):** Endpoint validates request shape and returns a normalized response such as `{ outcome: 'success'|'failed'|'cancelled', reason?, providerRef? }`. Exact provider calls remain behind an adapter function (internal), not exposed to client.

3. **Guardrails: ensure server never marks an order Paid on failed/cancelled attempts**
   - **Covers:** EPMCDMETST-77367
   - **Affected modules/files:**
     - `ecommerce-store/server/controllers/orderController.js`
     - `ecommerce-store/server/models/Order.js`
   - **Execution order / dependencies:** After Task 2 (and aligned with Task 5 frontend changes)
   - **Effort:** 1–2 days
   - **Execution details (plan-level):**
     - Keep `isPaid/paidAt` exclusively server-controlled.
     - For Card/UPI flow, only set `isPaid=true` when the payment attempt outcome is `success`.
     - Ensure stock decrement in `createOrder` only happens for actually created orders (and avoid creating orders for failed/cancelled outcomes).

4. **API error-handling for payment outcomes**
   - **Covers:** EPMCDMETST-77367
   - **Affected modules/files:**
     - `ecommerce-store/server/middleware/errorMiddleware.js`
     - New/updated payment controller
   - **Execution order / dependencies:** After Task 2
   - **Effort:** 0.5 day
   - **Notes:** Return actionable errors for failure/cancel that the UI can show (“Payment cancelled”, “Payment failed, please retry”, etc.).

### 5.3 Frontend (UI)
5. **Update Checkout UI flow to handle online payment attempt + outcomes**
   - **Covers:** EPMCDMETST-77367
   - **Affected modules/files:**
     - `ecommerce-store/client/src/pages/CheckoutPage.jsx`
     - `ecommerce-store/client/src/api/axios.js` (if additional error mapping is needed; keep minimal)
     - `ecommerce-store/client/src/components/Message.jsx` (reuse for user messaging)
   - **Execution order / dependencies:** After Task 2; must align with Task 3 server behavior
   - **Effort:** 1.5–2 days
   - **Execution details (plan-level):**
     - If `paymentMethod === 'COD'`: keep current flow.
     - If `paymentMethod === 'Card' || 'UPI'`: call `POST /api/payments/attempt` first.
       - On `success`: proceed to `POST /orders` (order creation) and navigate to `/orders/:id`.
       - On `failed` or `cancelled`: show message + allow retry or switching payment method; do **not** clear cart; do **not** navigate.

6. **Confirm payment status is clear on order details screen**
   - **Covers:** EPMCDMETST-77367
   - **Affected modules/files:** `ecommerce-store/client/src/pages/OrderDetailsPage.jsx`
   - **Execution order / dependencies:** After Task 3 (server guarantees paid state)
   - **Effort:** 0.5 day
   - **Notes:** Ensure the UI shows Paid vs Not Paid consistently for online payments, based on `order.isPaid`.

### 5.4 Verification
7. **Manual test matrix (since no automated test harness is currently present)**
   - **Covers:** EPMCDMETST-77367
   - **Affected modules/files:** N/A (document as checklist in PR description or developer notes)
   - **Execution order / dependencies:** After Tasks 2–6
   - **Effort:** 0.5–1 day
   - **Test cases:**
     - COD happy path (regression)
     - Card success → order created → order shows Paid
     - UPI success → order created → order shows Paid
     - Card failure → no order created/paid; message displayed; retry possible
     - UPI cancelled → no order created/paid; message displayed; retry possible

## 6) Effort Estimates (rolled up)
- **EPMCDMETST-77366:** Epic container (no direct effort)
- **EPMCDMETST-77367:** ~5.5–8 ideal days total
  - Design decision: 0.5
  - Backend: 2.5–4
  - Frontend: 2–2.5
  - Verification: 0.5–1

## 7) Risks & Impact Notes
- **Order vs payment sequencing risk:** current `createOrder` decrements stock immediately (`orderController.js`), so creating orders before payment success risks stock issues on failed/cancelled payments.
- **Idempotency risk:** payment retries can produce duplicate payment attempts; keep server endpoints safe to retry.
- **Security risk:** do not accept any client-provided “paid” flags; paid state must remain server-controlled.

## 8) Milestones / Sprint Grouping
- **Milestone 1:** Task 1 + backend scaffold (Task 2)
- **Milestone 2:** Backend guardrails (Tasks 3–4)
- **Milestone 3:** Frontend integration + UX (Tasks 5–6)
- **Milestone 4:** Verification (Task 7)

## 9) Branching Convention
- Plan branch: `plan/EPMCDMETST-77366-implementation-plan`
- Implementation branch: `feature/EPMCDMETST-77367-online-payment-checkout`
