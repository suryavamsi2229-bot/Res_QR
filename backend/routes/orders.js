const express = require('express');
const router = express.Router();
const Order = require('../models/Order');

// @route   GET /api/orders
// @desc    Get all orders (sorted by newest first)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/orders/table/:tableNo/active
// @desc    Get the active running order for a specific table
// @access  Public
router.get('/table/:tableNo/active', async (req, res) => {
  try {
    const tableNo = parseInt(req.params.tableNo, 10);
    if (isNaN(tableNo)) {
      return res.status(400).json({ message: 'Invalid table number' });
    }

    // Find the latest order for this table that is NOT Served
    const activeOrder = await Order.findOne({
      tableNo,
      status: { $ne: 'Served' }
    }).sort({ createdAt: -1 });

    res.json(activeOrder); // Returns null if none exists
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/orders/:id
// @desc    Get order by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/orders
// @desc    Place a new order
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { tableNo, items, totalAmount } = req.body;

    if (!tableNo || !items || items.length === 0) {
      return res.status(400).json({ message: 'Table number and items are required' });
    }

    const order = new Order({
      tableNo,
      items,
      totalAmount,
      status: 'Placed'
    });

    await order.save();

    // Broadcast to kitchen dashboard via Socket.io
    if (req.io) {
      req.io.emit('new_order', order);
    }

    res.status(201).json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PATCH /api/orders/:id/status
// @desc    Update order status
// @access  Public
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Placed', 'Accepted', 'Preparing', 'Ready', 'Served'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.status = status;
    await order.save();

    // Broadcast status update to the customer order tracking room
    if (req.io) {
      // Emit to specific order room
      req.io.to(order._id.toString()).emit('status_update', order);
      // Emit general update to kitchen dashboard clients to keep statuses synced
      req.io.emit('order_status_updated', order);
    }

    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PATCH /api/orders/:id
// @desc    Edit/modify order items (order mutability)
// @access  Public
router.patch('/:id', async (req, res) => {
  try {
    const { items, totalAmount } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Items are required for order modification' });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if kitchen started preparing
    const startedPreparing = ['Preparing', 'Ready', 'Served'].includes(order.status);

    if (startedPreparing) {
      // Validate that items are only added or quantities increased
      for (const originalItem of order.items) {
        const updatedItem = items.find(
          (item) => item.menuItemId.toString() === originalItem.menuItemId.toString()
        );

        if (!updatedItem) {
          return res.status(400).json({
            message: `Cannot remove "${originalItem.name}" once preparation has started.`
          });
        }

        if (updatedItem.quantity < originalItem.quantity) {
          return res.status(400).json({
            message: `Cannot reduce the quantity of "${originalItem.name}" once preparation has started.`
          });
        }
      }
    }

    // Update the items and amount
    order.items = items;
    order.totalAmount = totalAmount;
    await order.save();

    // Broadcast the update in real-time
    if (req.io) {
      req.io.to(order._id.toString()).emit('status_update', order);
      req.io.emit('order_status_updated', order);
    }

    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
