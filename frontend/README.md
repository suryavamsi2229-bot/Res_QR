# KOS Frontend Portal & Dashboard

The frontend component is a client-side React single-page application built on Vite, styled with custom glassmorphism components, and synchronized in real time via Socket.io.

---

## 🛠️ Tech Stack

- **Framework**: React (`v18+`)
- **Build Tool**: Vite
- **Routing**: React Router (`v6`)
- **Websockets**: Socket.io-client
- **Icons**: Lucide React
- **Styling**: Vanilla CSS (CSS Variables, Flexbox, Grids, Keyframe animations)

---

## 📁 Component Architecture

```text
frontend/
├── src/
│   ├── components/
│   │   ├── MenuScreen.jsx       # Customer Menu + Cart State + Table Verifier
│   │   ├── CartModal.jsx        # Review Cart + Place/Update Order (React Portal)
│   │   ├── OrderTracker.jsx     # Live Status Progress Stepper + Mutability Buttons
│   │   └── KitchenDashboard.jsx # Kitchen Kanban Dash + Web Audio Synthesis Chimes
│   ├── App.jsx                  # Client-side router path setup
│   ├── main.jsx                 # Bootstrap loader
│   └── index.css                # Global CSS stylesheet & design tokens
├── index.html                   # HTML mount containing Google Fonts link
└── vite.config.js               # Vite configurations (Port: 5173)
```

---

## 🎨 Styling & Design Tokens (`index.css`)

The application is styled with a sleek dark-themed design system using CSS variables:
* **Backgrounds**: Charcoal slate (`hsl(220, 20%, 6%)` to `hsl(220, 14%, 13%)`).
* **Accents**: Amber gold (`hsl(38, 92%, 50%)`) representing gourmet luxury.
* **Glassmorphism**: `.glass-panel` utilities with `backdrop-filter: blur(16px)` and thin borders.
* **Status Badges**: Color-coded classes (`.badge-placed`, `.badge-preparing`, etc.) with pulsing dot keyframes.

---

## 🧩 Page Details

### 1. Customer Menu Screen (`MenuScreen.jsx`)
- **Table Validator**: Extracts `?table=X` search parameters. Validates numbers 1 to 10; displays a warning if invalid or missing.
- **Active Checker**: Checks `GET /api/orders/table/X/active` on mount. If a running order is found, it automatically redirects the customer to their active tracking page.
- **Menu Catalog**: Renders cards by category filter. If the URL contains `?editOrder=Y`, it initializes the cart with the existing items and disables subtraction controls for items already in preparation.

### 2. Cart Drawer Modal (`CartModal.jsx`)
- **React Portal**: Rendered via `ReactDOM.createPortal` under `document.body`. This keeps the modal floating in the viewport and immunizes it to containing block bugs caused by parent CSS transitions/transforms on `/menu`.
- **Order Toggle**: Detects if the session is an edit. Submits creations via `POST /api/orders` or modifications via `PATCH /api/orders/:id`.

### 3. Customer Order Tracker (`OrderTracker.jsx`)
- **Visual Progress Stepper**: Renders a vertical connected progress timeline showing states (`Placed` ➔ `Accepted` ➔ `Preparing` ➔ `Ready` ➔ `Served`).
- **Real-Time Rooms**: Joins a Socket.io room matching the `orderId`. Listens to `status_update` events to advance steps instantly.
- **Mutability Trigger**: Renders context buttons: `"Modify Order"` (placed/accepted) or `"Add More Items"` (preparing/ready), taking the user back to the menu screen.

### 4. Kitchen Dashboard (`KitchenDashboard.jsx`)
- **Auto-Sync**: Listens to `new_order` and `order_status_updated` globally. Refreshing is never required.
- **Web Audio Chimes**: Synthesizes a pleasant dual-tone alert chime (C5 to E5 frequencies) on new order arrivals using the browser Web Audio API, bypassing static asset download requirements.
- **Chef Prep List**: Dynamically parses all orders in `Preparing` status and displays aggregated counts of items currently in cooking preparation.
- **Served Log**: A collapsible table listing the last 10 served orders.

---

## 🏃 Scripts & Commands

Run these inside `/frontend`:

* **Start Dev Server**:
  ```bash
  npm run dev
  ```
  *(Launches hot-reloading client on `http://localhost:5173`)*
* **Build Bundle**:
  ```bash
  npm run build
  ```
  *(Creates production output in `/dist`)*
