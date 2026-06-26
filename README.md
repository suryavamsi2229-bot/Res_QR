# QR-Based Restaurant Ordering & Kitchen Management System (KOS)

KOS is a modern, real-time, QR-code-driven restaurant ordering portal and kitchen fulfillment dashboard. Customers scan table-specific QR codes to browse the menu, place orders, and track preparation statuses in real time. Kitchen staff manage incoming active pipelines on a Kanban-style dashboard and trigger status updates that immediately reflect on the customer-facing portal.

---

## 🍽️ System Architecture

The application is structured as a monorepo consisting of:
1. **Express Backend API (`/backend`)**: Built with Node.js, Express, MongoDB (via Mongoose), and Socket.io. Exposes RESTful endpoints and manages WebSocket rooms for order status tracking.
2. **React Frontend Portal (`/frontend`)**: Built with React, Vite, React Router, Socket.io-client, and custom premium CSS variables (dark mode, glassmorphism, and micro-animations).

```mermaid
graph TD
    A[Customer QR Code Scan] -->|table=X| B[React Menu Portal]
    B -->|POST Order| C[Express API Server]
    C -->|Save| D[(MongoDB Database)]
    C -->|Emit new_order| E[Kitchen Dashboard]
    E -->|PATCH status change| C
    C -->|Emit status_update| F[Customer Order Tracker]
```

---

## 🚀 Key Features

* **Table QR Flow (10 Tables)**: Each table has a unique QR code pointing to `/menu?table=X`. The customer's table number is automatically identified upon page load.
* **Running Order Auto-Detection**: If a customer scans a table QR code while they already have an active order in progress (not `Served`), the portal automatically redirects them to the tracking page to prevent duplicate orders.
* **Order Mutability & Constraints**:
  - *Placed / Accepted*: Customer has full edit access (add/remove items, adjust quantities, delete items).
  - *Preparing / Ready / Served*: Customer enters **Add-Only Mode**. They cannot reduce quantities or remove items since preparation has started, but they can append new items.
* **Real-time Synchronization**: WebSockets update order placements and status changes instantly across portals.
* **Premium Kitchen Dashboard**:
  - Kanban-style active columns sorted by order timestamp.
  - Pleasant dual-tone audio chime alerts synthesized dynamically via the Web Audio API on new orders.
  - **Chef Prep List**: Aggregates total quantities of items in the `Preparing` state so chefs know what to cook in bulk.
  - History log showing recently served orders.

---

## 📂 Project Structure

```text
KOS/
├── backend/                  # Node.js + Express API
│   ├── config/               # Database config
│   ├── models/               # Mongoose schemas (MenuItem, Order)
│   ├── routes/               # API endpoints (menu.js, orders.js)
│   ├── qrcodes/              # Generated QR code PNGs
│   ├── server.js             # Express + WebSockets Entrypoint
│   ├── seed.js               # Database seeding script
│   ├── generate-qrs.js       # QR Code generator script
│   └── test-flow.js          # HTTP integration flow tests
│
└── frontend/                 # React + Vite Client
    ├── public/               # Static icons/assets
    ├── src/
    │   ├── components/       # Pages (MenuScreen, KitchenDashboard, OrderTracker, CartModal)
    │   ├── App.jsx           # Routing paths
    │   ├── main.jsx          # DOM mounting entrypoint
    │   └── index.css         # Custom dark glassmorphism styling
    └── vite.config.js        # Vite configurations
```

---

## ⚡ Quick Start Instructions

Ensure Node.js (`v18+`) and Docker are running on your machine.

### Step 1: Start MongoDB in Docker
Launch a local MongoDB container:
```bash
docker run -d --name kos-mongodb -p 27017:27017 mongo:latest
```
*(If the container is already created, start it using `docker start kos-mongodb`)*

### Step 2: Initialize & Seed the Backend
```bash
cd backend
npm install
npm run seed              # Seed menu database
npm run generate-qrs      # Generate QR code PNG files for tables 1-10
npm run test              # Run automated HTTP mutability integration tests
```

### Step 3: Initialize the Frontend
In a new terminal window:
```bash
cd frontend
npm install
```

### Step 4: Run Development Servers
* **Start API Server**: Run `npm run dev` in `/backend` (Runs on `http://localhost:5000`)
* **Start Vite Client**: Run `npm run dev` in `/frontend` (Runs on `http://localhost:5173`)

---

## 🧪 Testing the Flow in Browser

1. Open **Customer Portal**: Navigate to `http://localhost:5173/menu?table=4` (simulates scanning Table 4 QR).
2. Open **Kitchen Portal**: Navigate to `http://localhost:5173/kitchen` and click **Enable Sound Alerts**.
3. Place an order in the Customer Portal. 
4. **WebSocket Verification**: The order appears immediately in the kitchen, and a tone plays. The customer is redirected to the tracker screen.
5. **Redirection Verification**: Reload `http://localhost:5173/menu?table=4` (simulating re-scanning). You should be instantly redirected back to the tracker screen.
6. **Mutability Verification**: 
   - Before accepting, click **Modify Order** in the tracker to edit items.
   - Advance the kitchen status to "Preparing". In the customer portal, click **Add More Items**. Notice that you can only add items or increase quantities; subtraction is disabled.
7. Move the order through `Accepted` ➔ `Preparing` ➔ `Ready` ➔ `Served` in the kitchen and watch the customer tracking progress bar sync in real time.
