# KOS Backend API & Socket Server

The backend component manages restaurant menu catalogs, active orders, and real-time synchronization between the kitchen and customers.

---

## 🛠️ Tech Stack

- **Runtime**: Node.js (`v18+`)
- **Server Framework**: Express.js
- **Database**: MongoDB via Mongoose ORM
- **Real-time Events**: Socket.io
- **Utilities**: `qrcode` (PNG generation)
- **Dev Tooling**: `nodemon`

---

## 📁 Folder Structure

```text
backend/
├── config/
│   └── db.js            # Mongoose connection manager
├── models/
│   ├── MenuItem.js      # Mongoose Schema for menu items
│   └── Order.js         # Mongoose Schema for orders and embedded items
├── routes/
│   ├── menu.js          # HTTP Handlers for /api/menu
│   └── orders.js        # HTTP Handlers for /api/orders
├── qrcodes/             # Destination folder for table QR PNG files
├── generate-qrs.js      # Script to create Table 1-10 QR PNGs
├── seed.js              # Script to populate database with default items
├── test-flow.js         # End-to-end integration and validation test suite
└── server.js            # Main entrypoint (Express + Sockets)
```

---

## 💾 Data Models

### Menu Item (`MenuItem.js`)
```json
{
  "_id": "ObjectId",
  "name": "String (required, unique)",
  "category": "String (required)",
  "price": "Number (required, >= 0)",
  "description": "String (optional)",
  "imageUrl": "String (optional)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### Order (`Order.js`)
```json
{
  "_id": "ObjectId",
  "tableNo": "Number (required, 1-10)",
  "items": [
    {
      "menuItemId": "ObjectId (ref MenuItem)",
      "name": "String",
      "quantity": "Number (>= 1)",
      "price": "Number (>= 0)"
    }
  ],
  "totalAmount": "Number (required, >= 0)",
  "status": "String (enum: Placed, Accepted, Preparing, Ready, Served)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

---

## 🔌 API Endpoints

### Menu Routes (`/api/menu`)
* **`GET /`**: Fetches all seeded menu items.
* **`POST /`**: Adds a new menu item.

### Order Routes (`/api/orders`)
* **`GET /`**: Retrieves all orders, sorted newest first (used by Kitchen Dashboard).
* **`GET /:id`**: Retrieves a single order by its ID (used by Customer Tracker).
* **`GET /table/:tableNo/active`**: Checks for running active orders (status not `Served`) for a given table.
* **`POST /`**: Places a new order (sets initial status to `Placed`). Emits WebSocket event.
* **`PATCH /:id`**: Modifies items in an existing order. If status is `Preparing+`, rejects reductions/removals with a `400 Bad Request`. Emits WebSocket event.
* **`PATCH /:id/status`**: Updates the order status (`Placed` ➔ `Accepted` ➔ `Preparing` ➔ `Ready` ➔ `Served`). Emits WebSocket event.

---

## 🌐 WebSocket Events

Socket.io binds to the HTTP server and handles client registrations:

* **Connection**: Logs connection. Clients register listeners.
* **`join_order` (incoming)**: Customer client joins a room named after their `orderId` to isolate updates.
* **`new_order` (outgoing)**: Emitted globally when a new order is placed. Triggers the Kitchen Dashboard to refresh lists and chime.
* **`status_update` (outgoing)**: Emitted to the specific order room when its status/items are updated. Instantly syncs the Customer Tracker page.
* **`order_status_updated` (outgoing)**: Emitted globally when any status/item changes. Synchronizes multiple Kitchen Dashboards in real time.

---

## ⚙️ Environment Variables

Create a `.env` file in the `backend/` directory to configure variables:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/kos
```

---

## 🏃 Utilities & Execution

Run these scripts inside the `backend/` folder:

* **Seed Menu Catalog**:
  ```bash
  npm run seed
  ```
* **Generate QR Code PNGs**:
  ```bash
  npm run generate-qrs
  ```
  *(Creates 300x300px PNG files pointing to `http://localhost:5173/menu?table=X` inside `backend/qrcodes/`)*

* **Run Integration Tests**:
  ```bash
  npm run test
  ```
  *(Fires real HTTP requests verifying routing, Placed edits, Preparing appends, and invalid Preparing quantity reductions)*

* **Run Development Server**:
  ```bash
  npm run dev
  ```
