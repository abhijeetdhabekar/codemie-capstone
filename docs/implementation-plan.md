# Implementation Plan — EPMCDMETST-74639 (Wishlist & Saved Items)

## 1. Summary
This epic delivers a basic authenticated-user wishlist feature so customers can save products for later and manage those saved items via API endpoints and a dedicated Wishlist UI page, including entry points from product listing and product detail views.

## 2. Scope (Approved Stories Only)
- **EPMCDMETST-74642** — As a Shopper/Customer, I want to save products to a wishlist, so that I can come back later and purchase after comparing options
- **EPMCDMETST-74643** — As a Shopper/Customer, I want to view and manage my wishlist in the UI, so that I can easily buy saved items later

## 3. Assumptions & Constraints
### Assumptions
- Authenticated-only wishlist is sufficient (guest wishlist via localStorage is explicitly optional in the epic description and is **not planned** unless added as an approved story).
- The backend uses MongoDB/Mongoose and has a `User` model we can extend to persist a wishlist (per story technical notes).
- Product data already exists and can be referenced by ObjectId (server model `ecommerce-store/server/models/Product.js`).

### Constraints / Notes from Jira
- Must support add/remove/list for the logged-in user.
- Must persist across sessions for authenticated users.
- Must prevent duplicates (or handle them gracefully).
- UI must include wishlist page, remove action, and empty state.

### Repo-based observations (for realism)
- Auth middleware exists at `ecommerce-store/server/middleware/authMiddleware.js`.
- A wishlist controller already exists at `ecommerce-store/server/controllers/wishlistController.js` with routes documented in comments (`GET /api/wishlist`, `POST/DELETE /api/wishlist/:productId`).
- `User` schema currently does **not** include a `wishlist` field (`ecommerce-store/server/models/User.js`), so persistence likely isn’t wired yet.
- Server route mounting currently includes auth/products/orders only (`ecommerce-store/server/server.js`), so wishlist routes likely need to be mounted.
- Client routes are managed in `ecommerce-store/client/src/App.jsx`; there is currently no Wishlist page/route.

## 4. Story Sequencing & Dependencies
| Order | Story | Approach (high level) | Dependencies | Primary Area |
|---:|---|---|---|---|
| 1 | **EPMCDMETST-74642** | Implement/finish wishlist persistence and API (list/add/remove) for authenticated users; ensure idempotency and duplicate prevention. | Requires existing auth + Product model | Backend |
| 2 | **EPMCDMETST-74643** | Add Wishlist page + navigation entry points and wire UI actions to the wishlist API; implement empty state and remove-from-wishlist UX. | Depends on **EPMCDMETST-74642** API | Frontend |

## 5. Effort Estimates (Ideal Days)
- **EPMCDMETST-74642**: 2–3 ideal days
- **EPMCDMETST-74643**: 2–3 ideal days

## 6. Risks & Impact Notes
- **User schema change**: Adding `wishlist` to `User` (`ecommerce-store/server/models/User.js`) is a persistent data shape change. While MongoDB is schema-flexible, we must ensure code handles users with missing `wishlist` (treat as empty).
- **API auth consistency**: Wishlist endpoints are private; ensure all routes apply `authMiddleware` consistently and return 401/403 appropriately.
- **Populate/performance**: Returning populated products from wishlist (as done in `wishlistController.js`) can increase payload size; keep the UI’s needs in mind (may prefer returning minimal fields, but only if it doesn’t break expected UX).
- **Breaking API changes**: If any existing clients already rely on a different wishlist API shape, keep responses backward compatible. (Currently there is no evidence of a wishlist client, but validate before changing response structure.)
- **Concurrency/idempotency**: Use set-based updates (`$addToSet`) and idempotent deletes (`$pull`) to avoid duplicates and simplify UX retries.

## 7. Milestones / Sprint Grouping
### Milestone/Sprint 1 — Backend foundation (EPMCDMETST-74642)
- Confirm desired persistence approach: extend `User` model with `wishlist` array of `Product` references.
- Add/validate wishlist routes and mount them under `/api/wishlist`.
- Ensure endpoints:
  - `GET /api/wishlist` returns current user wishlist
  - `POST /api/wishlist/:productId` adds idempotently
  - `DELETE /api/wishlist/:productId` removes idempotently
- Add basic negative-path handling: invalid ObjectId, product not found.
- Validate acceptance criteria: persistence across sessions, duplicate prevention.

### Milestone/Sprint 2 — UI + integration (EPMCDMETST-74643)
- Add Wishlist page route under authenticated area.
- Add API client wrapper(s) for wishlist calls.
- Add entry points:
  - Product listing card: toggle/save action
  - Product detail page: toggle/save action
  - Header navigation link to Wishlist
- Implement remove action, empty state, and “Continue shopping” link.
- Smoke test end-to-end flow: add → view → remove → empty.

## 8. Implementation Notes per Story (Task Breakdown)
### EPMCDMETST-74642 — Wishlist persistence + API
Planned tasks:
1. **Data model**
   - Extend `ecommerce-store/server/models/User.js` to include `wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }]`.
   - Ensure default behavior when field is missing (treat as empty).
2. **Routing**
   - Create `ecommerce-store/server/routes/wishlistRoutes.js`.
   - Wire routes to controller functions from `ecommerce-store/server/controllers/wishlistController.js`.
   - Protect routes with `authMiddleware` (`ecommerce-store/server/middleware/authMiddleware.js`).
   - Mount in `ecommerce-store/server/server.js` as `app.use('/api/wishlist', wishlistRoutes);`.
3. **Controller validation / alignment to AC**
   - Verify `wishlistController.js` meets acceptance criteria:
     - `addToWishlist` uses `$addToSet` (duplicate prevention)
     - `removeFromWishlist` uses `$pull` (idempotent)
     - `getWishlist` returns persisted items
   - Confirm returned JSON format is stable and sufficient for UI.
4. **Basic verification**
   - Manual test plan (or automated if project already has a test harness):
     - Add product, refresh session/token, list includes product
     - Add same product twice results in single entry
     - Remove product results in absence

### EPMCDMETST-74643 — Wishlist UI page + manage saved items
Planned tasks:
1. **Routing / page**
   - Add `ecommerce-store/client/src/pages/WishlistPage.jsx`.
   - Add route in `ecommerce-store/client/src/App.jsx` under `<PrivateRoute />` (wishlist is for logged-in users).
2. **API client layer**
   - Add wishlist API module under `ecommerce-store/client/src/api/` (e.g., `wishlist.js`) using existing axios setup `ecommerce-store/client/src/api/axios.js`.
   - Functions: `fetchWishlist()`, `addToWishlist(productId)`, `removeFromWishlist(productId)`.
3. **Navigation entry point**
   - Add Wishlist link/icon in `ecommerce-store/client/src/components/Header.jsx`.
4. **Entry points from product surfaces**
   - Product listing: update `ecommerce-store/client/src/components/ProductCard.jsx` to include a save/toggle action.
   - Product detail: update `ecommerce-store/client/src/pages/ProductDetailsPage.jsx` to include a save/toggle action.
   - Ensure UI respects logged-in state (use `AuthContext` at `ecommerce-store/client/src/context/AuthContext.jsx`).
5. **Wishlist page UX**
   - Display list of saved products with basic details (name, price, image if available in product data).
   - Allow remove action from list.
   - Empty state with message + “Continue shopping” CTA (link to `/`).

## 9. Branching Convention
- **Plan branch**: `plan/EPMCDMETST-74639-implementation-plan` (note: this PR uses `plan/EPMCDMETST-74639-implementation-plan-v2` because the base plan branch already existed)
- **Feature branches**: `feature/<STORY-KEY>-<slug>`
  - Example: `feature/EPMCDMETST-74642-wishlist-api`
  - Example: `feature/EPMCDMETST-74643-wishlist-ui`
