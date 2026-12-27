# Prototype QA Checklist

Update this checklist during implementation. Do not mark an item complete until it has actually been tested.

## Visual Fidelity

- [x] Every reference image has a matching screen or documented reason it is not implemented.
- [x] The target phone viewport is recorded in `SCREEN_INVENTORY.md`.
- [x] Header, navigation, spacing, card sizes, typography, colors, and icons have been compared against the references.
- [x] All visible copy is Arabic and the interface is RTL.
- [x] The page does not show the raw reference screenshot as a full-page background.
- [x] The intended phone viewport has no clipped controls or horizontal overflow.
- [x] A slightly narrower phone width has been checked for overflow only; no desktop or tablet redesign was added.

## Orders

- [x] The initial orders are in the required status groups.
- [x] Order cards are sorted oldest first within each tab.
- [x] Opening a card shows the correct order details. (Verified via bottom-sheet Order Review Modal with mock InstaPay receipt and payment confirmation)
- [x] The primary action does not also trigger card navigation.
- [x] Payment must be confirmed before preparation.
- [x] Valid operational transitions advance one step at a time.
- [x] Counts and visible orders update after each transition.
- [x] Payment reference and receipt preview are clearly fictional.
- [x] Empty states are present for every order tab.

## Menu (Phase 1 Dashboard UI)

- [x] Dedicated Menu page connected to Bottom Navigation without page reloads.
- [x] Page header displays title "القائمة" / "Menu" and primary "+ إضافة عنصر" ("+ Add Item") button.
- [x] Category tabs (All [7], Main Dishes [3], Appetizers [2], Drinks [2]) render with live product counts.
- [x] Horizontal category scrolling functions smoothly without page-level overflow.
- [x] Search input box renders with magnifying glass icon and localized placeholder.
- [x] Filter trigger button renders with sliders icon.
- [x] All 7 mock presentation products are displayed with accurate prices, categories, and availability.
- [x] Caesar Salad is visibly dimmed (`opacity: 0.72`) and labeled with "غير متوفر" status badge.
- [x] Available products display green check status badge and active toggle switch.
- [x] Phase 1 interactions trigger localized placeholder toasts for Add Item, Search, Filter, Toggle, Edit, and More actions.
- [x] Seamless Dark Theme and Light Theme compatibility across all cards, inputs, tabs, and action buttons.
- [x] Complete bilingual support with Arabic RTL and English LTR layouts.
- [x] Zero console errors; production build (`tsc && vite build`) passed with 0 errors.

## Menu (Phase 2 Data Model, Store & Persistence)

- [x] Strongly typed data models in `src/types/menu.ts` supporting `id`, bilingual `name: { ar, en }`, `category`, `price`, `currency`, `imageType`, and `isAvailable`.
- [x] Product names decoupled from UI translation files into dynamic domain objects.
- [x] Centralized observable store in `src/data/menuStore.ts` with React hook `useMenuStore()`.
- [x] Initial seed products moved into single source of truth in `src/data/menuStore.ts`.
- [x] Initial launch initializes store and persists 7 products to `localStorage['menu_items']`.
- [x] Subsequent launches restore saved menu data without overwriting valid items.
- [x] Malformed or corrupt storage payloads handled safely with defensive fallback.
- [x] Category badge counts derived dynamically from live store menu data.
- [x] Product cards consume store items and display localized names based on active language.
- [x] Switching language does not mutate stored menu data.
- [x] Zero regression on Orders, Settings, Working Hours, Notifications, and Themes.
- [x] 0 console errors; production build succeeded.

## Menu (Phase 3A Add New Product Interface)

- [x] Dedicated Add Product screen accessible from "+ Add Item" button in Menu header.
- [x] Sub-page navigation provides Back header arrow (with RTL mirror) and Cancel button returning to Menu dashboard.
- [x] Required Arabic name input (`dir="rtl"`) and English name input (`dir="ltr"`).
- [x] Category selection buttons for Main Dishes (`main`), Appetizers (`appetizers`), and Drinks (`drinks`).
- [x] Numeric price input with decimal support, negative sign prevention, and validation > 0.
- [x] Image selector grid supporting 7 culinary icon types with active selection indicator.
- [x] Live product preview card updating in real time with selected image, name, category, price, and availability.
- [x] Availability toggle switch defaulting to enabled with reactive status badge ("متوفر" / "غير متوفر").
- [x] Required fields validation displays localized warning toasts and inline errors.
- [x] Cancel discards entered input and returns to Menu dashboard.
- [x] Submitting valid form provides localized placeholder feedback (`addProduct.placeholderSaveSuccess`) without mutating `menuStore`.
- [x] 100% Arabic and English localization with natural terminology.
- [x] Light and Dark theme compatibility via design system tokens.
- [x] Production build succeeded with zero errors.

## Demo Tools

- [x] Simulating an order creates a pending-payment order with valid mock data.
- [x] The simulated order uses only available menu items.
- [x] The transaction reference is a unique 12-digit mock value.
- [x] The new-order banner appears and the pending count changes.
- [x] The sound toggle behaves as documented without external services.
- [x] Reset asks for confirmation and restores the exact initial seed.

## Technical Verification

- [x] The application starts with the documented command.
- [x] `npm run build` succeeds.
- [x] Available lint or test scripts have been run.
- [x] Browser console contains no uncaught errors during the primary flow.
- [x] Screenshots were captured for each implemented reference screen.
- [x] Remaining issues are recorded honestly in the handover.

## Working Hours & Design System Tokens

- [x] Shared `--color-primary-dark` design token in `src/styles/tokens.css` unified with the active footer button (`#111827` / `rgb(17, 24, 39)`).
- [x] Save Changes button in Working Hours reuses `var(--color-primary-dark)` for its background.
- [x] Active state of daily working-hours toggle switches reuses `var(--color-primary-dark)`.
- [x] Changing `--color-primary-dark` dynamically propagates to the active footer button, Save Changes button, and active daily toggles in unison.
- [x] Blue accents on info icon and input focus border remain unaffected.
- [x] Save button hover, active, focus, and disabled states verified across RTL Arabic and LTR English.

## Notifications & Alerts Preferences

- [x] Both preferences (`newOrdersEnabled`, `paymentConfirmationsEnabled`) default to `true`.
- [x] Preferences persist in `localStorage` under key `notification_preferences`.
- [x] Disabling new-order notifications suppresses the header bell dot indicator and toast without impacting order lists.
- [x] Disabling payment confirmation notifications suppresses only the payment confirmation toast; the payment transition itself still advances order state normally.
- [x] Both preferences persist independently across page reloads.
- [x] Cancel discards unsaved toggle changes.
- [x] Full Arabic RTL and English LTR coverage verified with 0 console errors.

## Appearance & Theme Settings (Phase 1 & 2)

- [x] Connected Settings row "Appearance & Theme" ("المظهر والسمة") to dedicated editing screen.
- [x] Light Mode ("فاتح" / "Light") is selected by default on initial application load.
- [x] Dark Mode ("داكن" / "Dark") can be selected with clear active radio indicators and border highlights.
- [x] Selected theme is persisted in `localStorage` under key `app_theme`.
- [x] Global theme attribute `data-theme="light"` / `data-theme="dark"` applied directly on document root without page reload.
- [x] Theme restored synchronously on application launch and refresh before rendering to prevent FOUC.
- [x] Cancel discards unsaved theme selections without modifying the applied theme.
- [x] Reopening Settings displays the active theme badge on the Appearance row.
- [x] Complete semantic tokens defined in `tokens.css` for both light and dark modes.
- [x] Light mode remains 100% visually identical to original design.
- [x] Dark mode verified across all surfaces: TopHeader, BottomNavigation, Orders, Cards, Tabs, SummaryModal, MockReceipt, Lightbox, Settings, and all Sub-pages.
- [x] Arabic RTL and English LTR layouts verified across both themes.
- [x] 0 console errors logged; production build passed with 0 errors.

## Menu Management — Phase 3B: Product Creation Logic & Persistence

- [x] Add New Product form connected to `menuStore.addItem()`.
- [x] Form submission creates a conformant `MenuItem` object with safe, unique sequential ID (`menu-item-8`, `menu-item-9`, etc.).
- [x] Bilingual name inputs validated: requires both Arabic and English names.
- [x] Category selection strictly validated against allowed values (`'main' | 'appetizers' | 'drinks'`).
- [x] Numeric price validation strictly enforces positive value (`price > 0`) and supports decimals.
- [x] Currency is set to `'EGP'`.
- [x] Selected culinary `imageType` preserved and validated across all 7 asset types.
- [x] Initial availability switch state (`isAvailable`) preserved accurately.
- [x] New items immediately appended to store state and persisted to `localStorage['menu_items']`.
- [x] Menu dashboard updates reactively upon creation without full page reload.
- [x] Dynamic category counts in tab pills update automatically (both category count and "All" count).
- [x] Reloading or refreshing the page faithfully restores created products alongside seed items.
- [x] Original seed products (`menu-item-1` to `menu-item-7`) are preserved without mutation or overwrite.
- [x] Successful submission shows localized success toast (`addProduct.createSuccess`) and returns to Menu dashboard.
- [x] Cancel button discards all entered inputs without saving or mutating store state.
- [x] Zero regressions across Orders, Settings, Working Hours, Notifications, and Appearance/Theme features.
- [x] TypeScript compilation and production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 3C: Edit Product Interface & Live Preview

- [x] Clicking Edit (`btn-edit-item`) on any menu card opens dedicated `EditProductScreen` for the selected product.
- [x] Selected product object correctly passed and loaded using `key={editingItem.id}` to isolate component state.
- [x] All 7 seed products verified for accurate initial field pre-population (Arabic/English names, category, price, image type, availability).
- [x] Initially unavailable products (e.g. `menu-item-5` Caesar Salad) correctly initialize with `isAvailable = false`.
- [x] Each form field can be edited locally without mutating store or other products.
- [x] Live Preview card updates in real-time as user types names, adjusts price, selects category, or toggles availability.
- [x] Client-side validation catches missing Arabic name, missing English name, missing category, and non-positive price.
- [x] Inline localized validation error messages (`AlertCircle` icon + red borders) displayed, and entered values preserved.
- [x] Cancel button discards local modifications and returns to Menu dashboard with existing data intact.
- [x] Save Changes validates form, displays localized placeholder toast (`editProduct.placeholderSaveSuccess`), and returns to Menu without modifying `menuStore` (deferred to Phase 3D).
- [x] Bilingual RTL Arabic and LTR English layouts verified.
- [x] Light and Dark theme styling verified with semantic CSS tokens.
- [x] Mobile viewport at 390 × 844 CSS pixels verified with 0 horizontal overflow.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 3D: Product Edit Logic & Persistence

- [x] Form submission in `EditProductScreen` connected to `menuStore.updateItem(id, updates)`.
- [x] Updated Arabic and English names applied accurately to target product.
- [x] Price updates (including decimals like `135.5` and `38.25`) applied and formatted in EGP.
- [x] Category changes update product data and automatically recalculate dynamic category counts.
- [x] Image type modifications applied from all 7 supported culinary asset types.
- [x] Availability toggle modifications update both status pill/badge and card toggle switch.
- [x] Corresponding menu card on dashboard updates immediately upon returning to Menu.
- [x] Product ordering is preserved in place.
- [x] Original product ID (`menu-item-1`, etc.) is strictly preserved and cannot be overwritten.
- [x] Edits survive full browser reload and session restart via `localStorage['menu_items']`.
- [x] Multiple products can be edited independently without mutual interference or side-effects.
- [x] All unedited products remain completely intact.
- [x] Cancel button discards uncommitted modifications without mutating store or persistent storage.
- [x] Form validation blocks invalid submissions (negative prices, missing names, invalid categories) and preserves user-entered data.
- [x] Successful update displays localized success toast (`editProduct.editSuccess`) and returns to dashboard.
- [x] Bilingual RTL Arabic and LTR English layouts verified with edited data.
- [x] Light and Dark modes render edited cards without visual regressions.
- [x] 0 uncaught errors in browser console.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 3E: Delete Product Confirmation Interface

- [x] More Actions button (`btn-more-actions`) connected to `ProductActionsSheet` across all cards.
- [x] Selected product ID and data correctly identified when opening More Actions for different products.
- [x] Selecting "Delete Product" from actions sheet opens `DeleteProductDialog`.
- [x] Confirmation dialog displays the selected product's name in bold.
- [x] Dialog clearly explains that the deletion will remove the product from the menu.
- [x] Dialog features destructive Confirm Delete button (`var(--color-crimson)`) and Cancel button.
- [x] Cancel button closes dialog without mutating product data or persistent storage.
- [x] Backdrop click and `Escape` key dismiss both action sheet and confirmation dialog cleanly.
- [x] Confirm Delete shows localized placeholder feedback toast (`deleteProduct.placeholderSuccess`).
- [x] Product remains present in `menuStore` and `localStorage['menu_items']` (actual deletion deferred to Phase 3F).
- [x] Bilingual RTL Arabic and LTR English layouts verified.
- [x] Light and Dark theme styling verified with semantic CSS tokens.
- [x] Mobile viewport at 390 × 844 CSS pixels verified with 0 horizontal overflow.
- [x] 0 uncaught console errors.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 3F: Implement Actual Product Deletion Logic

- [x] Implement `deleteItem(id)` in `src/data/menuStore.ts` with strict ID validation.
- [x] Connect `DeleteProductDialog` confirmation to `menuStore.deleteItem(id)`.
- [x] Deletion removes only the selected product and preserves all other products and their IDs.
- [x] Deletion updates `localStorage['menu_items']` immediately.
- [x] Dashboard card disappears immediately upon deletion confirmation without page refresh.
- [x] Category tabs count badges recalculate automatically across all categories.
- [x] Action sheet and confirmation dialog close immediately after deletion.
- [x] Localized success toast displays product name after deletion.
- [x] Cancel, backdrop click, or Escape dismisses dialog without mutating store or storage.
- [x] Handling of invalid or missing product IDs rejects safely without partial modification.
- [x] Deleting an original seed product verified.
- [x] Deleting a user-created product verified.
- [x] Refreshing the browser verifies persistent deletion in `localStorage`.
- [x] Verified across Arabic RTL, English LTR, Light Theme, and Dark Theme.
- [x] 0 uncaught console errors.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 4: Product Availability Management

- [x] Connect availability toggle switch (`.menu-toggle-switch`) to `menuStore.updateItem(item.id, { isAvailable })`.
- [x] Toggling an available product to unavailable immediately updates card state (switch turns inactive, badge updates to "غير متوفر" / "Unavailable", card dims).
- [x] Toggling an unavailable product back to available immediately restores card state (switch turns active, badge updates to "متوفر" / "Available" with checkmark, opacity restored).
- [x] Updating only the selected product and leaving all other products unmutated.
- [x] Multiple consecutive toggles on the same card function reliably and keep state consistent.
- [x] Toggling multiple different products preserves their independent states.
- [x] Changes persist to `localStorage['menu_items']` immediately.
- [x] Full page reload preserves the toggled availability state.
- [x] Localized feedback toast confirms availability status change in Arabic (`toasts.availabilityAvailable` / `toasts.availabilityUnavailable`).
- [x] Localized feedback toast confirms availability status change in English.
- [x] Verified across Light and Dark themes.
- [x] Verified across 390×844 mobile viewport with zero horizontal overflow.
- [x] 0 uncaught console errors.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 5: Menu Search & Filters

- [x] Arabic name search (e.g. "برجر", "دجاج").
- [x] English name search while the interface is Arabic (e.g. "burger", "chicken").
- [x] Arabic name search while the interface is English.
- [x] Case-insensitive English search ("bUrGeR", "BURGER", "burger").
- [x] Leading and trailing whitespace trimming (" burger ").
- [x] Category filtering for all tabs: All, Main Dishes, Appetizers, Drinks.
- [x] Available-only filtering via filter sheet.
- [x] Unavailable-only filtering via filter sheet.
- [x] Combined search, category, and availability filters work together concurrently.
- [x] Clearing the search via clear button or empty input restores results.
- [x] Resetting all filters from empty state restores all menu items.
- [x] Empty results state with localized messaging and reset action.
- [x] Correct category counts on horizontal tabs reflecting actual store data.
- [x] Newly created products appear in matching search/filter results immediately.
- [x] Edited product names are searchable immediately.
- [x] Deleted products disappear from search/filter results immediately.
- [x] Availability changes immediately affect filtered results.
- [x] Arabic RTL and English LTR layouts verified.
- [x] Light and Dark themes supported on filter sheet, empty state, and search controls.
- [x] 0 uncaught console errors.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 6: Menu Integration & Visual QA

- [x] Workflow A: Product creation ("فطيرة دجاج كريسبي" / "Crispy Chicken Pie"), category count increment (All: 8, Main: 4), Arabic & English search.
- [x] Workflow B: Editing product (renaming to "Crunchy Chicken Wrap", category migration to Appetizers, price update), old keyword no longer matches, new keyword searchable, category counts update (Main: 3, Apps: 3).
- [x] Workflow C: Availability management (toggling to unavailable updates badge/switch, Available-only filter hides item, Unavailable-only filter displays item, toggling back in-place dynamically unmounts it).
- [x] Workflow D: Product deletion & cancellation (cancel keeps product in memory/storage, confirm permanently deletes item, counts decrement back to 7).
- [x] Workflow E: Persistence across hard browser reload (all 7 seed products retain values and sequence, deleted product remains deleted, no corrupted records).
- [x] Regression: Multi-axis concurrent filters (Category + Availability + Search).
- [x] Regression: Empty search state and Reset All button.
- [x] Regression: Zero-product empty menu state with "+ Add Product" action.
- [x] Visual QA: Mobile viewport (390 × 844 CSS px) verified with 0 horizontal overflow.
- [x] Visual QA: Desktop viewport (1280 × 800 CSS px) renders mobile shell as centered frame without layout breakage.
- [x] Visual QA: Arabic RTL and English LTR layouts and typography.
- [x] Visual QA: Light and Dark theme styling across all Menu views and dialogs.
- [x] 0 uncaught console errors.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Management — Phase 7: Menu UI Visual Refinement

- [x] Overall visual direction aligns with Reference Image 1 (clean, bright, modern, subtle borders, soft shadows, blue primary actions).
- [x] Header refined with stronger visual hierarchy for restaurant brand, green status dot glow, and improved spacing.
- [x] Demo notice strip refined to be visually secondary without omitting useful information.
- [x] Prominent "+ Add Item" header button styled with primary blue tokens (`#2563eb`), clear icon, and hover/active states.
- [x] Category tabs redesigned with meaningful icons (`LayoutGrid`, `Utensils`, `Salad`, `CupSoda`) and clear count badges.
- [x] Selected category tab displays light blue background (`#eff6ff`), blue text/icon, and blue badge styling.
- [x] Inactive category tabs maintain neutral styling with subtle borders.
- [x] Search input box expanded to spacious 42px height with subtle borders, clear icon, and soft focus ring.
- [x] Filter trigger styled as separate outlined square button (42x42px) with active-filter blue dot and state.
- [x] Product cards redesigned as cohesive horizontal compositions without disconnected bottom action rows.
- [x] Arabic RTL product cards: thumbnail on right, details beside it, switch and action buttons aligned together on opposite side (left).
- [x] English LTR product cards: naturally mirrored layout.
- [x] Consistent 64x64px image thumbnail dimensions with culinary icon themes.
- [x] Strong product name typography, muted category text, and prominent price in EGP.
- [x] Compact green availability status badge with checkmark icon when available, gray badge when unavailable.
- [x] Blue active availability toggle switch with standardized physical left/right translation.
- [x] Subtle outlined Edit and More Actions buttons with touch-friendly hit areas.
- [x] Bottom navigation displays both icons and text labels across all 4 tabs.
- [x] Bottom navigation active tab features soft light-blue background and blue primary icon and label.
- [x] Bottom navigation inactive tabs remain muted with preserved order, badges, and navigation behavior.
- [x] Zero horizontal overflow verified at 390x844 CSS px mobile baseline.
- [x] Desktop centered mobile canvas verified at 1280x800 CSS px.
- [x] Verified across Arabic Light, Arabic Dark, English Light, and English Dark themes.
- [x] Full regression test suite passed with 0 console errors.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Phase 7.2: Menu UI Input Controls & Toggle Polish

- [x] Price input native spinners hidden across AddProductScreen and EditProductScreen (`appearance: textfield`).
- [x] Currency indicator (`ج.م` / `EGP`) padded cleanly without overlapping input value in RTL and LTR.
- [x] Availability toggle physical knob strictly mapped to left for OFF and right for ON across both RTL and LTR.

## Analytics Dashboard Phase 2: Data Layer & Calculation Utilities

- [x] Test 1: Today date range boundaries start at local midnight and end at start of tomorrow (24h span `[start, end)`).
- [x] Test 2: Saturday week start: business week starts Saturday 00:00:00 local time.
- [x] Test 3: Friday week end: business week ends Friday 23:59:59.999 (exclusive boundary Saturday 00:00:00, 7 days).
- [x] Test 4: Week transitions across months bridge cleanly (e.g. Oct 31 to Nov 7).
- [x] Test 5: Month and year boundaries: Jan 15 compares to Dec 2026; leap year February has 29 days vs 28 days.
- [x] Test 6: Custom range: start inclusive, end exclusive next-day boundary, prior comparison duration matches exactly.
- [x] Test 7: Local timezone-safe calculations: midnight boundaries calculated without UTC offset skew.
- [x] Test 8: Confirmed vs pending order qualification: `pendingConfirmation` orders strictly excluded from calculations.
- [x] Test 9: Total Sales calculation: accurately sums gross order totals with floating-point precision.
- [x] Test 10: Total Orders calculation: accurately counts qualified confirmed orders.
- [x] Test 11: Items Sold calculation: accurately sums line item quantities across all qualified orders.
- [x] Test 12: Average Order Value calculation: correctly computes Total Sales / Total Orders.
- [x] Test 13: Zero-order handling: safe execution returning 0 with no NaN or Division-by-Zero errors.
- [x] Test 14: Percentage change calculations: accurately computes positive and negative percentage changes.
- [x] Test 15: Missing comparison-period handling: zero prior data returns status `no_prior_data` with `null` percentage.
- [x] Test 16: Sales aggregation: 10 AM strictly covers 10:00-12:00, boundary tests pass, out-of-chart-hours tracked explicitly with full conservation.
- [x] Test 17: Orders aggregation: counts qualifying orders per time bucket.
- [x] Test 18: Top-selling product ranking: sorts by quantity sold descending with revenue as deterministic tiebreaker.
- [x] Test 19: Product name normalization: casing and whitespace variants merge into a single item group.
- [x] Test 20: Order status distribution: accurately calculates counts and percentages for 4 operational statuses (excluding pending).
- [x] Test 21: Zero-data chart aggregation: empty orders returns clean 7-bucket zero template (10 AM to 10 PM) with `hasData: false`.
- [x] Test 22: Seed data integrity: the original 10 seed orders remain completely intact and unmodified (8 confirmed, 2 pending).
- [x] Automated test runner (`node scratch/run_phase2_verification.mjs`) passed 22/22 tests with exit code 0.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Analytics Dashboard Phase 3: Page Structure, Date Filters & KPI Cards

- [x] Test 1: Analytics navigation activation (AnalyticsPage rendered, notice interceptor removed).
- [x] Test 2: Analytics page rendering (TopHeader, AnalyticsHeader, KpiCardGrid, CustomDateRangeModal).
- [x] Test 3: Correct four KPI cards (Total Sales, Total Orders, Items Sold, Avg. Order Value).
- [x] Test 4: Correct 2×2 grid layout (`grid-template-columns: repeat(2, 1fr)`).
- [x] Test 5: Today filter: accurately calculates sales (861 EGP), orders (8), items (25), and AOV (107.63 EGP).
- [x] Test 6: Saturday-start This Week filter: starts on Saturday, spans 7 days.
- [x] Test 7: This Month filter: spans 1st of month to start of next month.
- [x] Test 8: Custom date range application: applies arbitrary custom start/end boundaries.
- [x] Test 9: Custom date range cancellation: closing without apply triggers `onClose` and preserves state.
- [x] Test 10: Invalid date-range prevention: validates `endDate >= startDate` and disables Apply.
- [x] Test 11: Reactive KPI updates: changing date preset immediately recalculates all 4 KPIs without page reload.
- [x] Test 12: Confirmed vs pending order qualification: strictly excludes `#1044` and `#1045` from revenue KPIs.
- [x] Test 13: Correct values against calculation engine: exact identity with Phase 2 pure calculation functions.
- [x] Test 14: No fabricated percentage comparisons: returns status `no_prior_data` with null percentage.
- [x] Test 15: Arabic RTL translation completeness.
- [x] Test 16: English LTR translation completeness.
- [x] Test 17: Light theme styling: four distinct pastel backgrounds with matching icon badges.
- [x] Test 18: Dark theme styling: comprehensive `[data-theme="dark"]` overrides.
- [x] Test 19: Mobile layout at 390×844: scroll container with bottom-nav clearance and 390×844 baseline.
- [x] Test 20: Code integrity: production build compiled cleanly with zero TypeScript errors or missing imports.
- [x] Automated test runner (`node scratch/run_phase3_verification.mjs`) passed 20/20 tests with exit code 0.
- [x] Actual browser screenshots captured at 390×844 for Arabic Light, English Light, Custom Modal, and Arabic Dark.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Analytics Dashboard Phase 4: Sales Overview Interactive SVG Chart

- [x] Test 1: Reference Y-axis scaling for 1050 EGP generates 7 ticks `[0, 200, 400, 600, 800, 1000, 1200]` matching `Restaurant Analytics Dashboard.png`.
- [x] Test 2: Y-axis currency formatting in English (`EGP 1,200` to `EGP 0`).
- [x] Test 3: Y-axis currency formatting in Arabic (`١,٢٠٠ ج.م` / `1,200 ج.م` to `0 ج.م`).
- [x] Test 4: Y-axis scale adaptability for smaller revenue values with positive step intervals.
- [x] Test 5: Y-axis integer-only scale for Orders mode (strictly no fractional orders).
- [x] Test 6: Zero orders fallback provides clean default scale `[0, 2, 4, 6, 8, 10]`.
- [x] Test 7: Smooth cubic Bezier path generation (`buildSmoothBezierPath`) with valid `M` and `C` commands.
- [x] Test 8: Gradient area path closure along baseline back to origin (`buildAreaPath`).
- [x] Test 9: Zero-data flat path stability without `NaN` coordinates or distortion.
- [x] Test 10: X-axis time label localization (`10 AM` to `10 ص`, `8 PM` to `8 م`, `Sat` to `السبت`).
- [x] Test 11: Tooltip 12-hour time formatting matching reference image (`8:00 PM` / `8:00 م`).
- [x] Test 12: Visual composition: full-width card, trend icon, SVG canvas, Bezier curve, area fill, guideline, data points, and floating tooltip.
- [x] Test 13: Accessible segmented toggle (`ChartMetricToggle`) for Sales and Orders with active pill styling.
- [x] Test 14: Metric mode state preservation in `AnalyticsPage` without resetting date preset.
- [x] Test 15: Design token adherence (`14px` radius, `--color-card-bg`, `--color-divider`, complete dark mode).
- [x] Test 16: Segmented toggle button styling (blue active pill `#2563eb`, white text, muted inactive).
- [x] Test 17: Dedicated chart localization strings registered in both Arabic and English.
- [x] Test 18: Dual-metric 7-bucket alignment for Today preset (10 AM to 10 PM).
- [x] Test 19: Strict financial conservation (`displayedBucketSales + outOfChartHours === totalSales`).
- [x] Test 20: Clean zero-data fallback template (`hasData: false`).
- [x] Automated test runner (`node scratch/run_phase4_verification.mjs`) passed 20/20 tests with exit code 0.
- [x] Actual browser screenshots captured at 390×844:
  - `analytics-sales-chart-ar-390x844.png` (Arabic Light, Sales mode)
  - `analytics-sales-chart-en-390x844.png` (English Light, Sales mode matching Reference)
  - `analytics-orders-chart-en-390x844.png` (English Light, Orders mode)
  - `analytics-sales-chart-dark-390x844.png` (Arabic Dark, Sales mode)
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Analytics Dashboard Phase 5: Business Performance & Insights

- [x] Test 1: Top 3 product ranking aggregates correctly from qualifying orders.
- [x] Test 2: Products strictly ranked in descending order by quantity sold.
- [x] Test 3: Deterministic revenue tiebreaker ranks identical quantity items by revenue descending.
- [x] Test 4: Product mapping safely identifies unmapped items without guessing and preserves original name.
- [x] Test 5: Pending confirmation orders strictly excluded from top selling totals.
- [x] Test 6: Orders by status accurately counts all 4 confirmed operational statuses (3, 1, 2, 2).
- [x] Test 7: Orders by status percentages calculate accurately to 1 decimal place.
- [x] Test 8: Zero qualifying orders returns safe empty distribution with 0% and no division errors.
- [x] Test 9: Donut segments sum strictly to 100.0% when confirmed orders exist.
- [x] Test 10: Insights correctly generates positive sales growth message with best selling product.
- [x] Test 11: Insights correctly generates negative sales growth message.
- [x] Test 12: Insights accurately reports comparison data unavailable without fabricating percentage.
- [x] Test 13: Best-selling product insight accurately highlights top product name and quantity.
- [x] Test 14: Empty period generates localized empty-state message without crashing.
- [x] Test 15: All three performance outputs synchronize reactively with selected date range presets.
- [x] Test 16: Arabic translations fully defined for all Performance and Insights sections.
- [x] Test 17: English translations fully defined for all Performance and Insights sections.
- [x] Test 18: Light theme styling adheres to 14px radius, soft blue insights panel, and design tokens.
- [x] Test 19: Dark theme styling provides comprehensive `[data-theme="dark"]` overrides for cards and donut slices.
- [x] Test 20: Two-column lower performance grid defined with `repeat(2, 1fr)` and 12px gap.
- [x] Test 21: Card containers enforce `calc(100% - 32px)` margin bounds to prevent mobile horizontal overflow.
- [x] Test 22: AnalyticsPage seamlessly composes TopSellingItems, OrdersByStatusDonut, and AnalyticsInsights.
- [x] Test 23: OrdersByStatusDonut displays 1-decimal-place percentages summing to 100.0% and exact SVG slice proportions (regression test for 37.5%, 12.5%, 25.0%, 25.0%).
- [x] Automated test runner (`node scratch/run_phase5_verification.mjs`) passed 23/23 tests with exit code 0.
- [x] Regression test suites passed (Phase 2: 22/22, Phase 3: 20/20, Phase 4: 20/20).
- [x] Actual browser screenshots captured at 390×844:
  - `analytics-phase5-full-ar-light-390x844.png` (Arabic Light, full top view)
  - `analytics-phase5-scrolled-performance-ar-390x844.png` (Arabic Light, performance grid & insights)
  - `analytics-phase5-scrolled-performance-en-390x844.png` (English Light, performance grid & insights matching reference)
  - `analytics-phase5-ar-dark-390x844.png` (Arabic Dark, performance grid & insights)
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Analytics Dashboard Phase 6: Final Integration & Visual QA

- [x] End-to-End preset switching: Today, This Week, This Month, and Custom Date Range update all metrics reactively.
- [x] KPI cards integrity: Total Sales (861 EGP), Total Orders (8), Items Sold (25), Average Order Value (107.63 EGP) strictly verified.
- [x] Dual chart metric modes: Segmented toggle switches seamlessly between Sales (currency) and Orders (integer counts).
- [x] Cross-section financial reconciliation: Displayed chart buckets + out-of-chart-hours exactly equal Total Sales and Total Orders KPIs.
- [x] Donut distribution agreement: Total confirmed orders in Donut chart strictly equals Total Orders KPI (8 orders).
- [x] Top selling products reconciliation: Sum of item quantities sold across all products equals Items Sold KPI (25 units).
- [x] Ranking tiebreakers: Products with identical quantities sold break ties deterministically by total revenue descending.
- [x] Exact 1-decimal percentage precision: Orders by status percentages display 37.5%, 12.5%, 25.0%, and 25.0%, strictly summing to 100.0%.
- [x] Pending order isolation: Pending confirmation orders (#1044 and #1045) strictly excluded from all revenue, items, and operational distribution.
- [x] No fabricated comparison data: Zero-prior-period metrics return `no_prior_data` with null percentage rather than invented metrics.
- [x] Custom Date Range validation: Start/end boundaries validated; invalid ranges (`endDate < startDate`) prevented.
- [x] Empty-period handling: Zero order records produce clean 0 values and localized empty messaging without application crashes.
- [x] Mobile viewport baseline (390 × 844 CSS px): Perfect 0-horizontal-overflow layout with 16px lateral card bounds (`calc(100% - 32px)`).
- [x] Bottom navigation clearance: Scrolling container provides `72px + env(safe-area-inset-bottom, 16px)` clearance.
- [x] Desktop centered shell: 1280 × 800 viewport renders mobile shell centered without layout breakage.
- [x] Complete localization: Dedicated translation namespaces in both Arabic RTL and English LTR without missing keys.
- [x] Complete theming: Full semantic light and dark theme contrast across cards, SVG curves, donut slices, and modals.
- [x] Automated test runner (`node scratch/run_phase6_verification.mjs`) passed 18/18 tests with exit code 0.
- [x] Full regression test suite passed (Phase 2: 22/22, Phase 3: 20/20, Phase 4: 20/20, Phase 5: 23/23, Phase 6: 18/18; 103/103 total).
- [x] Actual browser screenshots captured across all language and theme combinations:
  - `analytics-phase6-ar-light-top.png` (Arabic Light, Top View)
  - `analytics-phase6-ar-light-scrolled.png` (Arabic Light, Scrolled Performance View)
  - `analytics-phase6-ar-dark-top.png` (Arabic Dark, Top View)
  - `analytics-phase6-ar-dark-scrolled.png` (Arabic Dark, Scrolled Performance View)
  - `analytics-phase6-en-light-top.png` (English Light, Top View matching Reference)
  - `analytics-phase6-en-light-scrolled.png` (English Light, Scrolled Performance View matching Reference)
  - `analytics-phase6-en-dark-top.png` (English Dark, Top View)
  - `analytics-phase6-en-dark-scrolled.png` (English Dark, Scrolled Performance View)
  - `analytics-phase6-custom-modal.png` (Custom Date Range Modal View)
  - `analytics-phase6-desktop-centered.png` (Desktop Centered Frame View)
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Analytics UI: Border Radius Consistency Fix

- [x] Inspected Settings and Menu source-of-truth radius values: `var(--radius-card)` = 6px, `var(--radius-btn)` = 5px, `var(--radius-badge)` = 4px.
- [x] Card containers unified to `var(--radius-card, 6px)`: KPI cards, Sales Overview card, Top Selling Items card, Orders by Status card, and Analytics Insights panel.
- [x] Buttons and inputs unified to `var(--radius-btn, 5px)`: Date preset tabs, custom calendar button, chart metric toggle buttons, custom range inputs, cancel button, and apply button.
- [x] Segmented pill wrappers unified to `var(--radius-card, 6px)`: Date filter segmented wrap and chart metric toggle wrap.
- [x] Thumbnail containers unified to `var(--radius-card, 6px)`: Top selling product thumbnail wraps matching Menu's product image thumbnail containers.
- [x] Badges unified to `var(--radius-badge, 4px)`: Analytics custom date range badge matching Menu category count badges.
- [x] Circular elements preserved at 50%: KPI icon badges, status legend dots, and custom modal close button.
- [x] Bottom sheet modal header preserved at `16px 16px 0 0`, matching Menu filter sheet.
- [x] Verified at 390 × 844 CSS pixels across Arabic RTL, English LTR, Light theme, and Dark theme.
- [x] Zero layout breakage, text truncation, or horizontal clipping.
- [x] All 5 automated test runners passed (Phase 2: 22/22, Phase 3: 20/20, Phase 4: 20/20, Phase 5: 23/23, Phase 6: 18/18; 103/103 tests total).
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Settings Phase 2: Data Models & Centralized Store

- [x] Test 1: Correct default categories: 3 protected seed categories with exact bilingual labels and icons.
- [x] Test 2: Correct default pricing values: currency EGP, isTaxInclusive true, decimalPrecision 0.
- [x] Test 3: Automatic availability options default to false (syncWithWorkingHours=false, dailyAutoReset=false).
- [x] Test 4: Add category with valid bilingual names succeeds and appends category with next sortOrder.
- [x] Test 5: Reject empty or whitespace-only category names in Arabic or English.
- [x] Test 6: Reject duplicate Arabic names across categories.
- [x] Test 7: Reject duplicate English names (case-insensitive collision check).
- [x] Test 8: Reject invalid category icons outside the 8 approved curated icons.
- [x] Test 9: Edit category updates names and icon while strictly preserving ID and isDefault flag.
- [x] Test 10: Protect default categories from deletion (main, appetizers, drinks cannot be deleted).
- [x] Test 11: Block deletion of categories containing products (requires product reassignment).
- [x] Test 12: Allow deletion of eligible empty custom categories.
- [x] Test 13: Reorder categories correctly updates sortOrder indices sequentially.
- [x] Test 14: Preserve categories during reordering: rejects missing, duplicate, or invalid IDs.
- [x] Test 15: Persist settings after reload: second store instance restores all modified data from localStorage.
- [x] Test 16: Recover safely from malformed JSON and corrupted data in localStorage, re-injecting missing defaults.
- [x] Test 17: Notify subscribers after successful changes (listener triggers cleanly on add, edit, delete, reorder, auto-availability update).
- [x] Test 18: Preserve existing menu_items data: localStorage menu_items is untouched and intact (7 seed products).
- [x] Test 19: Preserve existing working hours settings: restaurant_working_hours storage key remains untouched.
- [x] Test 20: Preserve existing product availability values: Caesar Salad remains unavailable (false), other 6 products remain available (true).
- [x] Automated test runner (`node scratch/run_menu_settings_phase2_verification.cjs`) passed 20/20 tests with exit code 0.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Settings Phase 3: Categories Management UI

- [x] Sub-screen accessible from `Settings → Restaurant Settings → Menu Settings` replacing temporary toast placeholder.
- [x] Categories list renders all categories with live item count badges and sort order indicators.
- [x] Default seed categories (`main`, `appetizers`, `drinks`) display emerald protected badge with delete disabled.
- [x] Add Category button opens `CategoryModal` supporting Arabic name, English name, and 8 curated Lucide icons.
- [x] Form validation enforces required non-empty names and rejects duplicate category names.
- [x] Edit Category button allows modifying bilingual names and icon while preserving ID and default protection.
- [x] Reorder controls (Move Up / Move Down) update visual category sequence and persist sort order.
- [x] Boundary reorder buttons disabled (Move Up on first category, Move Down on last category).
- [x] Non-empty custom categories block deletion with informative modal explaining products must be reassigned first.
- [x] Empty custom categories open destructive confirmation dialog and delete safely upon confirmation.
- [x] Design tokens strictly adhered to (`--radius-card: 6px`, `--radius-btn: 5px`, `--radius-badge: 4px`, `--color-primary-dark`).
- [x] Full bilingual support with Arabic RTL and English LTR layouts.
- [x] Theme compatibility verified across Light and Dark modes.
- [x] Viewport safety: 0 horizontal overflow at 390 × 844 CSS pixels mobile baseline.
- [x] Automated test runner (`node scratch/run_menu_settings_phase3_verification.cjs`) passed 10/10 tests with exit code 0.
- [x] Browser CDP automation test suite (`node --experimental-websocket scratch/test_menu_settings_phase3_ui.mjs`) passed with exit code 0 and captured screenshots:
  - `menu-settings-categories-ar-light.png`
  - `menu-settings-categories-ar-dark.png`
  - `menu-settings-categories-en-light.png`
  - `menu-settings-add-modal.png`
  - `menu-settings-delete-confirm.png`
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Settings Phase 4: Automatic Availability & Pricing UI

- [x] Section 2 (Automatic Availability) card positioned cleanly below Categories Management.
- [x] Working-hours synchronization toggle (`role="switch"`, `id="toggle-sync-working-hours"`) defaults to `false`.
- [x] Working-hours synchronization toggle persists updates via `menuSettingsStore.updateAutoAvailability`.
- [x] Explanatory copy clarifies order acceptance is paused while products remain visible for customer browsing when restaurant is closed.
- [x] Daily availability auto-reset toggle (`role="switch"`, `id="toggle-daily-auto-reset"`) defaults to `false`.
- [x] Daily availability auto-reset toggle persists updates via `menuSettingsStore.updateAutoAvailability`.
- [x] Explanatory copy clarifies unavailable items are restored at the beginning of each new business day upon app launch.
- [x] Individual product availability statuses are not silently or directly modified when toggles change.
- [x] Manual reset button (`#btn-reset-all-available`) opens `ResetAvailabilityDialog` for explicit confirmation.
- [x] Confirming manual reset restores 100% of menu items to `isAvailable: true` via `menuStore.updateItems()`.
- [x] Localized feedback toast confirms reset completion (`toasts.resetAvailabilitySuccess`).
- [x] Section 3 (Pricing Preferences) card positioned cleanly below Automatic Availability.
- [x] Pricing preferences displayed as strictly informational and non-editable (no inputs, selects, or edit controls).
- [x] Base currency indicator displays Egyptian Pound (`EGP` / `ج.م`) with fixed badge.
- [x] Tax policy communicates strictly VAT inclusion (`VAT Included`) with zero claims of additional fees.
- [x] Price precision displays integer formatting (`0` decimals) without fractional values.
- [x] Historical order snapshots, seed order totals, and financial calculations remain completely unaffected.
- [x] Design tokens strictly adhered to (`--radius-card: 6px`, `--radius-btn: 5px`, `--radius-badge: 4px`, `--color-primary-dark`).
- [x] Switch knob translation handles LTR (`translateX(18px)`) and RTL (`translateX(-18px)`).
- [x] Bilingual support verified across Arabic RTL and English LTR layouts with "customer browsing" phrasing.
- [x] Theme support verified across Light and Dark modes.
- [x] Mobile viewport baseline (390 × 844 CSS px) verified with 0 horizontal overflow.
- [x] Automated test runner (`node scratch/run_menu_settings_phase4_verification.cjs`) passed 10/10 tests with exit code 0.
- [x] Browser-level CDP automation suite (`node --experimental-websocket scratch/test_menu_settings_phase4_ui.mjs`) passed 12/12 tests with exit code 0 and captured screenshots:
  - `menu-settings-phase4-ar-light.png`
  - `menu-settings-phase4-reset-dialog.png`
  - `menu-settings-phase4-en-light.png`
  - `menu-settings-phase4-ar-dark.png`
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Settings Phase 5: Menu & System Integration

### Dynamic Category Integration
- [x] Category tabs in MenuPage reflect dynamic categories list from menuSettingsStore.
- [x] Initial category counts computed accurately via `getCategoryCounts(items, categories)` (All: 7, Main: 3, Appetizers: 2, Drinks: 2).
- [x] Adding a custom category in Menu Settings immediately reflects as a new tab in MenuPage with 0 product count.
- [x] AddProductScreen and EditProductScreen dynamically render category selectors from menuSettingsStore with curated icons and bilingual labels.
- [x] Creating a product assigned to a custom category updates dynamic category count and total count.
- [x] MenuProductCard, ProductActionsSheet, and DeleteProductDialog resolve dynamic category names in Arabic and English.
- [x] Custom categories containing products are strictly protected from deletion until products are reassigned or deleted.
- [x] Empty custom categories delete safely and are immediately removed from category tabs.
- [x] Default seed categories (`main`, `appetizers`, `drinks`) remain protected and can never be deleted.
- [x] Safety fallback resets active category to `'all'` if selected custom category is removed.

### Operational Synchronization & Working Hours
- [x] `autoAvailability.syncWithWorkingHours` connects to `workingHoursStore.getEffectiveStatus()`.
- [x] When sync is enabled and restaurant is closed, operational closed banner appears on both Menu and Orders pages.
- [x] Operational closed banner communicates status clearly in Arabic RTL and English LTR.
- [x] Products remain 100% visible for customer browsing when restaurant is closed; product availability flags are untouched.
- [x] Orders already in the pipeline remain fully manageable, with state machine transitions advancing normally.
- [x] When sync is disabled (default) or restaurant is open, operational closed banners are hidden.

### Daily Automatic Availability Reset
- [x] `menuSettingsStore.checkAndExecuteDailyReset()` connects to the menu availability lifecycle.
- [x] When `dailyAutoReset` is enabled on a new business day, restores all unavailable products to available and updates `lastResetDate`.
- [x] Reset check executes on application startup via `App.tsx` mount effect.
- [x] Reset check executes strictly once per calendar day (idempotent); manual availability changes on the same day are preserved.
- [x] Next calendar day boundary triggers reset again as expected.
- [x] When `dailyAutoReset` is disabled (default), unavailable products remain unchanged across day boundaries.

### Non-Regression & Styling
- [x] Seed orders (10 orders) strictly preserved with exact status distribution.
- [x] Seed menu items (7 items) strictly preserved with original prices, categories, and bilingual names.
- [x] Working hours settings in storage remain untouched.
- [x] Operational banners use `var(--radius-card, 6px)` and support Light & Dark themes.
- [x] Mobile viewport baseline (390 × 844 CSS px) verified with 0 horizontal overflow.
- [x] Automated test runner (`node scratch/run_menu_settings_phase5_verification.cjs`) passed 20/20 tests with exit code 0.
- [x] Browser-level CDP automation suite (`node --experimental-websocket scratch/test_menu_settings_phase5_ui.mjs`) passed 7/7 tests with exit code 0 and captured screenshots:
  - `menu-phase5-dynamic-category-ar-light.png`
  - `menu-phase5-add-product-category-ar-light.png`
  - `menu-phase5-closed-banner-ar-light.png`
  - `orders-phase5-closed-banner-ar-light.png`
  - `menu-phase5-closed-banner-ar-dark.png`
  - `menu-phase5-closed-banner-en-light.png`
- [x] Regression test suites passed:
  - Phase 2: 20/20 passed (exit code 0)
  - Phase 3: 10/10 passed (exit code 0)
  - Phase 4: 10/10 passed (exit code 0)
  - Analytics Phase 5: 23/23 passed (exit code 0)
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Menu Settings Phase 6: Final Integration & Visual QA

- [x] Comprehensive visual and functional audit across all Menu Settings sub-screens and integrated Menu/Orders views against reference designs.
- [x] End-to-end user journeys verification across all 4 visual & localization combinations:
  - Arabic RTL + Light Theme
  - Arabic RTL + Dark Theme
  - English LTR + Light Theme
  - English LTR + Dark Theme
- [x] Desktop layout at 1280 × 800 CSS px verified: centers fixed 390px mobile application canvas (`.app-canvas`) per D-002 and D-006.
- [x] Zero horizontal scroll overflow (`document.documentElement.scrollWidth <= 390`) across all mobile configurations.
- [x] Full categories lifecycle verified: creation, dynamic tab updates, product form selectors, live preview categories, reordering, deletion safety blocks, empty deletion.
- [x] Full automatic availability lifecycle verified: working hours sync, closed banners on Menu and Orders, 100% item visibility during closure, pipeline management invariance, daily auto-reset day boundary detection, same-day idempotency, and manual reset all.
- [x] Pricing section strictly informational, fixed base currency (EGP), gross VAT-inclusive copy, integer precision, and zero modifications to historical orders.
- [x] Data integrity and non-regression confirmed: exactly 10 initial orders and 7 seed menu items preserved intact.
- [x] Browser-level CDP automation suite (`node --experimental-websocket scratch/test_menu_settings_phase6_ui.mjs`) passed 5/5 tests with exit code 0 and captured screenshots:
  - `menu-settings-final-ar-light.png`
  - `menu-settings-final-ar-dark.png`
  - `menu-settings-final-en-light.png`
  - `menu-settings-final-en-dark.png`
  - `menu-settings-final-desktop-1280.png`
- [x] Complete automated verification suites passed:
  - Menu Settings Phase 2: 20/20 passed (exit code 0)
  - Menu Settings Phase 3: 10/10 passed (exit code 0)
  - Menu Settings Phase 4: 10/10 passed (exit code 0)
  - Menu Settings Phase 5: 20/20 passed (exit code 0)
  - Menu Settings Phase 6: 21/21 passed (exit code 0)
  - Menu & Orders regression: 13/13 passed (exit code 0)
  - Analytics Phase 5 regression: 23/23 passed (exit code 0)
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Phase 6: Comprehensive UI Audit & Visual Bug Fixes (Toggle Alignment & Track Containment)

- [x] Root cause of toggle alignment defect diagnosed: `.menu-toggle-switch` forced to LTR layout combined with negative RTL transform caused knob to translate to `left: -16px` outside track.
- [x] Toggle switch styling standardized across all settings sub-screens (`EditMenuSettings`, `EditNotifications`, `EditWorkingHours`) with LTR track isolation and uniform rightward translation (+18px) when active.
- [x] 100% track containment (`isInside: true`) mathematically verified across all toggle switches in both OFF and ON states:
  - Inactive (OFF): `offsetLeft: 2px`, `offsetRight: 20px` (or 22px on Menu card), knob inside track with 2px padding.
  - Active (ON): `offsetLeft: 20px`, `offsetRight: 2px` (or `offsetLeft: 18px`, `offsetRight: 6px` on Menu card), knob inside track with 2px padding.
- [x] Vertical alignment perfected: `margin-top: 2px` aligns 24px switch vertically with 20px title line height in option rows.
- [x] Visual and interaction testing executed in headless Chrome via CDP:
  - `toggle-audit-menu-settings-rtl-off.png`
  - `toggle-audit-menu-settings-rtl-on.png`
  - `toggle-audit-working-hours-rtl.png`
  - `toggle-audit-notifications-rtl.png`
  - `audit-working-hours-ar-light.png`
  - `audit-working-hours-toggled-off.png`
  - `audit-notifications-ar-light.png`
  - `audit-notifications-toggled-off.png`
  - `audit-menu-settings-en-on.png`
  - `audit-menu-card-toggled-off.png`
  - `audit-orders-dark-rtl.png`
  - `audit-menu-dark-rtl.png`
  - `audit-analytics-dark-rtl.png`
  - `audit-settings-dark-rtl.png`
  - `audit-menu-settings-dark-rtl.png`
  - `audit-menu-settings-dark-rtl-toggles-on.png`
  - `audit-desktop-centered-1280x800.png`
- [x] Zero horizontal overflow verified across all screens in both Light and Dark themes (`document.documentElement.scrollWidth <= 390`).
- [x] Desktop 1280x800 viewport verified: centers fixed 390px mobile application canvas (`isCentered: true`).
- [x] Non-regression verified: all Menu Settings verification suites (Phases 2-6) and Menu & Orders regression suites passed 100%.
- [x] Production build (`npm run build`) succeeded with 0 errors.

## Instant Order Search & Interactive Notifications Center

- [x] Header Search button opens native modal `OrderSearchDialog` from any screen (Orders, Menu, Analytics, Settings) without page reload.
- [x] Search supports order numbers (`1044`, `#1044`, Arabic-Indic `١٠٤٤`), Arabic & English student names (with Alef/Ta-Marbuta normalization), InstaPay full & last-4-digit references (`9281`), sender handles, and item names.
- [x] Live status filter pills (`All`, `Pending`, `New`, `Preparing`, `Ready`, `Delivered`) display real-time match counts and filter results accurately.
- [x] Clicking any search result closes the dialog, switches to Orders + matching status tab, and opens `SummaryModal` for that order.
- [x] Header Bell button displays live numeric unread count badge and opens `NotificationsCenterDialog` from any screen.
- [x] Notifications feed derives live alerts (`pending_payment`, `payment_confirmed`, `order_ready`) respecting `notificationsStore` preferences, with `All`, `Unread`, and `Payments` filters.
- [x] Clicking a notification marks it read, decrements the header unread badge, switches to Orders + matching tab, and opens `SummaryModal`.
- [x] `Mark all read` persists read state to `localStorage['restaurant_read_notifications_v1']` and clears the unread badge.
- [x] Muted notifications state provides a direct shortcut CTA that navigates straight into `Settings -> EditNotifications`.
- [x] Native `<dialog>` overlays support light-dismiss (`closedby="any"` + fallback), `Esc` dismissal, `overscroll-behavior: contain`, and stay centered at 390px width on desktop 1280×800.
- [x] Automated unit suite (`node scratch/run_search_notifications_verification.cjs`) passed 16/16 tests (exit code 0).
- [x] Browser CDP visual & interaction suite (`node scratch/test_search_notifications_ui.mjs`) passed 11/11 tests (exit code 0) with visual verification completed across Arabic/English, Light/Dark, 390×844 mobile, and 1280×800 desktop.
- [x] Existing regression suites passed 100% (Phases 2–6 + Menu/Orders regression, all exit code 0) and production build (`npm run build`) succeeded with 0 errors.

## Restaurant Info Persistence & Demo Tools Tab

- [x] Dedicated `RestaurantInfoStore` (`src/data/restaurantInfoStore.ts`) persists phone, address, WhatsApp, and email in `localStorage['restaurant_info']` with strict validation and safe fallback on corrupted storage.
- [x] `EditRestaurantInfo` initializes from store, persists valid edits across full browser reload, reflects custom address in Settings row subtitle, and provides accessible inline validation (`aria-invalid`, `aria-describedby`, focus routing to first invalid input, `autocomplete`, `enterKeyHint`).
- [x] Dedicated Demo Tools destination added as the 5th tab in `BottomNavigation` with zero clipping or horizontal overflow at both `390 × 844` and `360 × 780` CSS px viewports.
- [x] `DemoToolsPage` renders persistent demo-only disclaimer, live metrics strip (total orders, pending payment, available items), Simulate New Order card, Sound & Visual Alert card, and Reset Demo Data card.
- [x] Simulating an order selects 1–4 distinct currently available menu items only (excluding unavailable items like Caesar Salad), copies immutable item snapshots, computes totals and `floor(total / 10)` coins, assigns sequential order number (`#1051+`) and unique 12-digit numeric InstaPay reference, updates pending & bell counts, and displays visual `NewOrderBanner` with direct inspect navigation.
- [x] When `syncWithWorkingHours` is enabled and the restaurant is closed, simulation is blocked cleanly with an inline warning banner.
- [x] Sound alert toggle uses LTR-isolated track containment (`isInside: true` in ON & OFF states across RTL/LTR), persists in `localStorage['restaurant_demo_tools_v1']`, and plays a local Web Audio API chime (`playNewOrderChime`) with zero external services or permissions.
- [x] Reset Demo Data opens native modal `<dialog id="reset-demo-dialog">` (`showModal()`, `closedby="any"` + fallback, `overscroll-behavior: contain`) with safe Cancel button focused initially, centered over the 390px canvas on desktop 1280×800, and confirming restores the exact 10 seed orders, default menu, restaurant profile/info, working hours, notifications, and demo tools state.
- [x] Automated unit verification (`node scratch/run_restaurant_info_demo_tools_verification.cjs`) passed 15/15 tests (exit code 0).
- [x] Browser CDP visual & interaction QA (`node scratch/test_restaurant_info_demo_tools_ui.mjs`) passed 14/14 tests (exit code 0) across Arabic Light/Dark, English Light, 390×844, 360×780, and 1280×800 desktop with 0 console errors.
- [x] Regression suites (`run_phase6_verification.mjs` 18/18, `run_search_notifications_verification.cjs` 16/16, `run_menu_settings_phase5_verification.cjs` 20/20, `run_menu_settings_phase6_verification.cjs` 21/21) and production build (`npm.cmd run build`) passed with 0 errors.



