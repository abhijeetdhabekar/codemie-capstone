# Implementation Plan — EPMCDMETST-74639 (Wishlist & Saved Items)

## 1. Summary
This epic introduces a Wishlist capability to the e-commerce store so authenticated customers can save products for later, with persistence across sessions. The current approved scope for implementation planning is limited to backend persistence and API endpoints for add/remove/list operations for the logged-in user.

## 2. Scope (Approved Stories Only)
- **EPMCDMETST-74642** — *As a Shopper/Customer, I want to save products to a wishlist, so that I can come back later and purchase after comparing options*

**Explicitly excluded for now (per request):** EPMCDMETST-74643.

## 3. Assumptions & Constraints
### Assumptions
- Authentication is already implemented via JWT Bearer tokens and can be reused for wishlist endpoints.
  - Evidence: `ecommerce-store/server/middleware/authMiddleware.js` and `ecommerce-store/server/routes/authRoutes.js`.
- Products exist as MongoDB documents and can be referenced by ObjectId.
  - Evidence: `ecommerce-store/server/models/Product.js`.
- User persistence is MongoDB/Mongoose; the wishlist can be stored either on the User document or as a separate collection. This plan assumes **extending the User schema** unless constraints emerge during implementation.
  - Evidence: `ecommerce-store/server/models/User.js`.

### Constraints
- Plan must include **only** Epic **EPMCDMETST-74639** and Story **EPMCDMETST-74642**.
- Only **authenticated users** are in scope (guest wishlist via localStorage is mentioned in the Epic but is not approved via an included Story).
- Duplicate wishlist entries must be prevented or handled gracefully (Acceptance Criteria).

## 4. Story Sequencing & Dependencies
| Order | Story | Approach (brief) | Dependencies | Primary area |
|---:|---|---|---|---|
| 1 | EPMCDMETST-74642 | Add wishlist persistence + secured API endpoints: add/remove/list for logged-in user; prevent duplicates | Reuse existing auth (`protect`) and existing Product model | Backend |

### EPMCDMETST-74642 — Detailed approach
**Data model (preferred option): Extend User schema**
- Add a `wishlist` field to `User` (array of Product ObjectIds). Example shape: `wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }]`.
- Use MongoDB update operators (e.g., `$addToSet`) to prevent duplicates at write time.

**API endpoints** (names are suggestions; final paths should match existing route conventions)
- `GET /api/wishlist` — list wishlist items for `req.user._id`.
- `POST /api/wishlist/:productId` — add product to wishlist (idempotent add).
- `DELETE /api/wishlist/:productId` — remove product from wishlist.

**Routing & controller placement**
- Create `ecommerce-store/server/routes/wishlistRoutes.js` using `protect` middleware.
- Create `ecommerce-store/server/controllers/wishlistController.js` to keep responsibilities separate from auth/product controllers.
- Register the route in `ecommerce-store/server/server.js` (similar to `/api/products`, `/api/orders`).

**Validation / error handling**
- Verify the product exists before add/remove (lookup via `Product.findById`).
- Return consistent API payloads aligned with existing controllers’ style (e.g., `{ success: true, ... }`).
- Handle edge cases:
  - Add existing item: return 200 (idempotent) with updated list/count.
  - Remove missing item: return 200 (idempotent) with unchanged list/count.
  - Invalid productId format: return 400.

**Testing strategy (within repo constraints)**
- Add lightweight request-level checks using manual curl/Postman steps (document in PR description or README snippet), since the repo currently has no explicit test runner configured.
- (Optional, if team agrees) introduce a test framework in a separate story/effort; **not included** here.

## 5. Effort Estimates (Ideal Days)
- **EPMCDMETST-74642:** **2–3 ideal days**
  - 0.5d: model update + migration considerations
  - 1.0–1.5d: routes/controllers + auth integration + error handling
  - 0.5d: manual API verification + documentation updates

## 6. Risks & Impact Notes
- **Schema change risk:** Extending `User` with a wishlist array can increase user document size; acceptable for basic wishlists but may need a separate model if growth is high.
- **Duplicate prevention:** Relying on application logic alone can be error-prone; using `$addToSet` reduces race-condition duplication risk.
- **Backward compatibility:** Adding a new optional `wishlist` field should be backward-compatible for existing users.
- **Authn/Authz:** Endpoints must strictly use `protect` middleware to ensure wishlist operations are per-user.

## 7. Milestones / Sprint Grouping
- **Sprint / Milestone 1:** Implement Story **EPMCDMETST-74642** (model + secured API + manual verification)

## 8. Branching Convention
- Feature branches: `feature/<STORY-KEY>-<slug>` (e.g., `feature/EPMCDMETST-74642-wishlist-api`)
- Plan branch: `plan/<EPIC-KEY>-implementation-plan` (e.g., `plan/EPMCDMETST-74639-implementation-plan`)
