# Implementation Plan — EPMCDMETST-74639 (Wishlist & Saved Items)

## 1) Summary
This epic delivers a **Wishlist** capability for authenticated shoppers: users can add/remove products to a personal wishlist that persists across sessions, and can view/manage those saved items through a dedicated UI page with basic empty-state guidance.

## 2) Scope (Approved Stories Only)
- **EPMCDMETST-74642** — As a Shopper/Customer, I want to save products to a wishlist, so that I can come back later and purchase after comparing options
- **EPMCDMETST-74643** — As a Shopper/Customer, I want to view and manage my wishlist in the UI, so that I can easily buy saved items later

## 3) Assumptions & Constraints
### Assumptions (based on current repo state)
- Backend is an Express + MongoDB (Mongoose) app under `ecommerce-store/server/` (e.g., `ecommerce-store/server/server.js`, `ecommerce-store/server/config/db.js`).
- Auth for private APIs is handled by `ecommerce-store/server/middleware/authMiddleware.js` (as referenced in the story).
- Products are stored in `ecommerce-store/server/models/Product.js`; wishlist items will reference Product documents (ObjectId refs).
- There is already a wishlist controller stub/implementation at `ecommerce-store/server/controllers/wishlistController.js` (present on `main`). The plan assumes we will **validate it against the story acceptance criteria** and wire it into routes + user model.
- The User schema currently does **not** include a wishlist field (`ecommerce-store/server/models/User.js`), so persistence work is still required.
- Frontend is React with routing in `ecommerce-store/client/src/App.jsx`, shared components in `ecommerce-store/client/src/components/`, and pages in `ecommerce-store/client/src/pages/`.

### Constraints (from Jira)
- Scope-in: add/remove/list capability, wishlist page, entry points from product listing/detail.
- Scope-out: advanced wishlist sharing/social features.
- Guest wishlist support is optional per epic description; **not included** in the two approved stories and therefore **not planned**.

## 4) Story Sequencing & Dependencies
| Order | Story | Approach (high-level) | Dependencies | Primary area |
|---:|---|---|---|---|
| 1 | EPMCDMETST-74642 | Add wishlist persistence to User model (or dedicated model if already decided), expose private API endpoints to add/remove/list wishlist items, enforce idempotency/duplicate prevention. Add tests (API-level). | Auth middleware (`authMiddleware.js`), Product model | Backend |
| 2 | EPMCDMETST-74643 | Add wishlist UI page + navigation route, call wishlist APIs, allow remove from UI, show empty state. Add “Save to wishlist” entry points from product list/detail. | Requires wishlist API (EPMCDMETST-74642) | Frontend |

## 5) Effort Estimates (Ideal Days)
- **EPMCDMETST-74642 (Backend API + persistence): 2–3 ideal days**
  - Includes schema update, routes wiring, basic validation/idempotency, and minimal tests.
- **EPMCDMETST-74643 (UI page + entry points): 2–4 ideal days**
  - Includes route/page, header/nav update, add/remove interactions, empty states, and light UI QA.

## 6) Risks & Impact Notes
- **Schema change risk (User model):** Adding `wishlist` to `User.js` requires careful defaulting and verifying that existing user documents load properly.
- **API contract risk:** Decide and document response shape (e.g., `{ success, count, wishlist }`) and keep it consistent across list/add/remove.
- **Authn/authz:** Wishlist endpoints must be private. Ensure routes are protected with `authMiddleware.js` and rely on `req.user._id`.
- **Populate/performance:** Populating wishlist products (`populate('wishlist')`) can be expensive for large lists; acceptable for MVP but consider pagination/limits if needed later (not in scope now).
- **Frontend state consistency:** Ensure the UI handles race conditions (rapid add/remove) and reflects server truth (re-fetch or optimistic update with rollback).

## 7) Milestones / Sprint Grouping
### Milestone / Sprint 1 — Backend foundations (EPMCDMETST-74642)
1. **Model decision & persistence**
   - Preferred for MVP: add `wishlist: [{ type: ObjectId, ref: 'Product' }]` to `ecommerce-store/server/models/User.js`.
   - Ensure default is an empty array.
2. **API endpoints**
   - Implement / validate controller logic in `ecommerce-store/server/controllers/wishlistController.js` against acceptance criteria:
     - `GET /api/wishlist` (list)
     - `POST /api/wishlist/:productId` (add, idempotent)
     - `DELETE /api/wishlist/:productId` (remove, idempotent)
   - Add a route file (planned): `ecommerce-store/server/routes/wishlistRoutes.js` and mount it in `ecommerce-store/server/server.js`.
3. **Validation & error handling**
   - Validate `productId` format; return 400 for invalid ObjectId and 404 for missing product.
   - Prevent duplicates via `$addToSet` (or equivalent) to satisfy “prevents duplicates” criterion.
4. **Testing / verification**
   - Add minimal API-level tests (or Postman collection instructions if no test framework exists yet) covering list/add/remove and duplicate add behavior.

### Milestone / Sprint 2 — Frontend wishlist experience (EPMCDMETST-74643)
1. **API client helpers**
   - Add wishlist API wrappers under `ecommerce-store/client/src/api/` (e.g., `wishlist.js`) using existing axios instance (`ecommerce-store/client/src/api/axios.js`).
2. **Wishlist page + route**
   - Add a page (planned): `ecommerce-store/client/src/pages/WishlistPage.jsx`.
   - Add route to `ecommerce-store/client/src/App.jsx` under `<PrivateRoute />`.
3. **Navigation entry point**
   - Add “Wishlist” link/icon in `ecommerce-store/client/src/components/Header.jsx` (visible when logged in).
4. **List + remove UI**
   - Fetch wishlist on page load; show product cards/basic details.
   - Provide remove action per item; update UI after remove.
5. **Empty state**
   - Show empty state when wishlist is empty with a “Continue shopping” action routing to `/`.
6. **Entry points to save items**
   - Product listing: add a “Save” action to `ecommerce-store/client/src/components/ProductCard.jsx` (or wherever product list cards are rendered).
   - Product detail: add a “Save to wishlist” action to `ecommerce-store/client/src/pages/ProductDetailsPage.jsx`.
   - Ensure actions are only available to logged-in users (or redirect to `/login`).

## 8) Branching Convention
- Plan branch: `plan/EPMCDMETST-74639-implementation-plan`
- Feature branches:
  - `feature/EPMCDMETST-74642-wishlist-api`
  - `feature/EPMCDMETST-74643-wishlist-ui`

