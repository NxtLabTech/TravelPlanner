# TravelPlanner — UI/UX Design Specification

**Issue:** [#33 — Design Modern & Responsive UI/UX for TravelPlanner Web App](https://github.com/NxtLabTech/TravelPlanner/issues/33)  
**Target Stack:** React 19 + Vite + Tailwind CSS v4 (`@tailwindcss/vite`)

---

## 1. Design System & Tokens

### 1.1 Color Palette (WCAG 2.1 AA Compliant)

All text/background pairings meet or exceed **4.5:1** contrast for normal text and **3:1** for large text and UI components.

| Token | Hex | Tailwind Utility | Usage |
|---|---|---|---|
| **Brand Primary** | `#0F766E` | `bg-teal-700` / `text-teal-700` | Primary CTAs, active nav, brand accents |
| **Brand Primary Hover** | `#115E59` | `hover:bg-teal-800` | Primary button hover |
| **Brand Primary Light** | `#F0FDFA` | `bg-teal-50` | Subtle highlights, selected states |
| **Brand Accent** | `#F59E0B` | `bg-amber-500` | Secondary highlights, travel badges |
| **Surface / Canvas** | `#F8FAFC` | `bg-slate-50` | App background |
| **Surface / Card** | `#FFFFFF` | `bg-white` | Cards, modals, drawers |
| **Border Default** | `#E2E8F0` | `border-slate-200` | Card borders, dividers, inputs |
| **Border Focus** | `#0F766E` | `focus:ring-2 focus:ring-teal-700` | Visible focus ring |
| **Text Primary** | `#0F172A` | `text-slate-900` | Headings, primary copy (16.7:1 on white) |
| **Text Secondary** | `#475569` | `text-slate-600` | Metadata, labels, subtitles (7.0:1 on white) |
| **Text Muted** | `#64748B` | `text-slate-500` | Placeholders, helper text (4.7:1 on white) |
| **Destructive** | `#DC2626` | `bg-red-600` / `text-red-600` | Delete actions, validation errors |

#### Semantic Status Colors
| Status | Background | Text | Border | Meaning |
|---|---|---|---|---|
| **Upcoming** | `bg-amber-50` (`#FFFBEB`) | `text-amber-800` (`#92400E`) | `border-amber-200` | Scheduled future trip |
| **Ongoing** | `bg-emerald-50` (`#ECFDF5`) | `text-emerald-800` (`#065F46`) | `border-emerald-200` | Currently active trip |
| **Completed** | `bg-slate-100` (`#F1F5F9`) | `text-slate-700` (`#334155`) | `border-slate-200` | Past trip |

---

### 1.2 Typography Scale

Font family: `Inter`, system-ui, `-apple-system`, sans-serif (`font-sans`).

| Role | Size / Line-Height | Weight | Tailwind Classes |
|---|---|---|---|
| **Page Title** | `24px–30px` / `1.25` | `700` | `text-2xl sm:text-3xl font-bold tracking-tight text-slate-900` |
| **Section Header** | `18px–20px` / `1.35` | `600` | `text-lg sm:text-xl font-semibold text-slate-900` |
| **Card Title** | `16px–18px` / `1.4` | `600` | `text-base sm:text-lg font-semibold text-slate-900` |
| **Body Copy** | `14px–16px` / `1.5` | `400` | `text-sm sm:text-base text-slate-700` |
| **Metadata / Label** | `12px–14px` / `1.4` | `500` | `text-xs sm:text-sm font-medium text-slate-600` |
| **Form Input** | `16px` (mobile) / `14px` (desktop) | `400` | `text-base sm:text-sm text-slate-900` *(16px prevents iOS zoom)* |

---

### 1.3 Spacing, Radii & Elevation

- **Container Max Width:** `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- **Card Radius:** `rounded-xl` (`12px`)
- **Input / Button Radius:** `rounded-lg` (`8px`)
- **Badge Radius:** `rounded-full`
- **Card Elevation:** `bg-white border border-slate-200 shadow-xs hover:shadow-md transition-shadow`
- **Touch Targets (Mobile):** Minimum `44px × 44px` (`min-h-[44px] min-w-[44px]`) on all interactive buttons, filter pills, and icon actions.

---

### 1.4 Component Primitives

1. **Primary Button:** `inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-lg bg-teal-700 text-white font-medium text-sm hover:bg-teal-800 active:bg-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors`
2. **Secondary Button:** `inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-lg bg-white text-slate-700 border border-slate-300 font-medium text-sm hover:bg-slate-50 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2`
3. **Destructive Button:** `inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-lg bg-red-600 text-white font-medium text-sm hover:bg-red-700 active:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2`
4. **Input / Select:** `w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700`
   - **Error State:** `border-red-500 focus:ring-red-600 focus:border-red-600` + `text-xs text-red-600 mt-1` helper message.
5. **Status Badge:** `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border`
6. **Skeleton Loader** *(New Proposal — not yet in app)*: `animate-pulse bg-slate-200 rounded-md` matching card/list geometry.

---

## 2. Responsive Breakpoints

| Target | Width | Layout Behavior |
|---|---|---|
| **Mobile** | `375px` | Single-column stack, full-width CTAs, horizontally scrollable filter pills *(New Proposal)*, bottom-sheet drawer for Activity Form *(New Proposal — not yet in app)*, `44×44px` touch targets. |
| **Tablet** | `768px` | 2-column trip card grid (`sm:grid-cols-2`), inline search + filter bar, centered modal for Activity Form. |
| **Desktop** | `1280px` | 3-column trip card grid (`lg:grid-cols-3`), max-width `1152px` (`max-w-6xl`), side-by-side trip metadata & actions. |

---

## 3. Screen-by-Screen Specifications

### 3.1 Trips Dashboard (`/`)
- **Header:** App identity (logo + "TravelPlanner") on left; primary **"+ New Trip"** button on right.
- **Toolbar** *(New Proposal — not yet in app)*: Search input (by destination or trip name) + Status filter pills (`All`, `Upcoming`, `Ongoing`, `Completed`).
- **Trip Card:**
  - Top row: Trip Name + Status Badge.
  - Middle: Destination (with pin icon), formatted date range (calendar icon), budget (currency).
  - Bottom: Quick actions ("View Itinerary", "Edit", "Delete").
- **States:**
  - *Loading:* 6 skeleton cards in responsive grid.
  - *Empty (No Trips):* Illustration/icon, "No trips yet", primary "+ Plan your first trip" CTA.
  - *Empty (No Search Results):* "No trips match your filters" + "Clear filters" secondary button.

### 3.2 Trip Details & Itinerary (`/trips/:id`)
- **Summary Header:** Breadcrumb (`← All Trips`), Trip Title, Status Badge, Destination, Date Range, Budget, Notes, and primary **Edit** / **Delete** (with confirmation dialog) actions.
- **Daily Itinerary:** Chronologically grouped by date (`Day 1 — May 12, 2026`).
  - **"+ Add Activity"** button per day or in section header.
  - **Activity Card:** Time badge (`09:00 AM`), Activity Title, Location, Notes, and Edit / Delete icon buttons (`44×44px` on mobile).
- **States:**
  - *Empty Day / Empty Itinerary:* Dashed border card with "No activities scheduled" and "+ Add Activity" trigger.

### 3.3 Trip Creation & Editing Forms (`/trips/new`, `/trips/:id/edit`)
- **Layout:** Centered single-column card (`max-w-2xl mx-auto`), clear section header, Cancel + Save Trip footer.
- **Fields:** Name (required), Destination (required), Start Date (required), End Date (required), Budget (numeric), Description (textarea).
- **Validation:** Inline field errors (e.g., `"End date must be on or after start date"`, `"Destination is required"`) + top-level API error banner if submission fails.

### 3.4 Activity Creation & Editing Modal / Drawer
- **Presentation:** Centered modal on Tablet/Desktop (`max-w-lg`); slide-up bottom drawer on Mobile (`375px`) *(New Proposal — not yet in app)*.
- **Fields:** Title (required), Date (constrained between trip `startDate` and `endDate`), Time, Location, Notes.
- **Validation:** Inline validation + 400 Bad Request API error alert banner inside the modal/drawer.

---

## 4. Interactive Visual Mockup

Open [`docs/design/mockups.html`](./mockups.html) in any browser to inspect the interactive high-fidelity prototype across **Desktop (1280px)**, **Tablet (768px)**, and **Mobile (375px)** viewports, including **Default**, **Loading**, **Empty**, and **Error** states.

> **Note:** `docs/design/mockups.html` requires an active internet connection because it loads Tailwind CSS from the CDN (`https://cdn.tailwindcss.com`).
