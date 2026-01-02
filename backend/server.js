const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

// Middleware - fix CORS to accept requests from frontend
app.use(cors({
  origin: 'http://localhost:3000', // Your React frontend URL
  credentials: true
}));
app.use(express.json());

// Simple ID generator
let nextId = 4;

// In-memory database for orders
let orders = [
  { 
    id: '1', 
    customerName: 'John Smith', 
    customerPhone: '9876543210',
    customerEmail: 'john@example.com',
    deliveryAddress: '123 Main St, City',
    orderDate: '2024-01-15',
    deliveryTime: '19:30',
    status: 'Delivered',
    items: [
      { name: 'Veg Pizza', quantity: 2, price: 299 },
      { name: 'Garlic Bread', quantity: 1, price: 149 },
      { name: 'Coke', quantity: 2, price: 90 }
    ],
    totalAmount: 837,
    paymentMethod: 'Credit Card',
    paymentStatus: 'Paid',
    specialInstructions: 'Extra cheese on pizza'
  },
  { 
    id: '2', 
    customerName: 'Jane Doe', 
    customerPhone: '9876543211',
    customerEmail: 'jane@example.com',
    deliveryAddress: '456 Oak Ave, Town',
    orderDate: '2024-01-16',
    deliveryTime: '20:15',
    status: 'Processing',
    items: [
      { name: 'Chicken Burger', quantity: 1, price: 189 },
      { name: 'French Fries', quantity: 1, price: 99 },
      { name: 'Mango Shake', quantity: 1, price: 129 }
    ],
    totalAmount: 417,
    paymentMethod: 'Cash on Delivery',
    paymentStatus: 'Pending',
    specialInstructions: 'No onions in burger'
  }
];

// Helper functions
const generateId = () => String(nextId++);

const calculateTotal = (items) => {
  return items.reduce((total, item) => {
    const itemPrice = item.price || 0;
    return total + (itemPrice * (item.quantity || 1));
  }, 0);
};

// Calculate statistics
const calculateStats = () => {
  const totalOrders = orders.length;
  const deliveredOrders = orders.filter(o => o.status === 'Delivered').length;
  const processingOrders = orders.filter(o => o.status === 'Processing').length;
  const preparingOrders = orders.filter(o => o.status === 'Preparing').length;
  const pendingPayment = orders.filter(o => o.paymentStatus === 'Pending').length;
  const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return {
    totalOrders,
    deliveredOrders,
    processingOrders,
    preparingOrders,
    pendingPayment,
    totalRevenue,
    avgOrderValue: avgOrderValue.toFixed(2)
  };
};

// ===== API ROUTES =====

// Test route
app.get('/', (req, res) => {
  res.json({
    message: '🍕 Food Order API is running!',
    status: 'connected',
    timestamp: new Date().toISOString(),
    endpoints: [
      'GET /api/orders - Get all orders',
      'POST /api/orders - Create new order',
      'GET /api/stats - Get statistics'
    ]
  });
});

// GET all orders
app.get('/api/orders', (req, res) => {
  console.log('GET /api/orders called');
  
  const { status, paymentStatus, search } = req.query;
  
  let filteredOrders = [...orders];
  
  // Filter by status
  if (status && status !== 'All') {
    filteredOrders = filteredOrders.filter(o => o.status === status);
  }
  
  // Filter by payment status
  if (paymentStatus && paymentStatus !== 'All') {
    filteredOrders = filteredOrders.filter(o => o.paymentStatus === paymentStatus);
  }
  
  // Search
  if (search) {
    filteredOrders = filteredOrders.filter(o => 
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.customerPhone.includes(search) ||
      o.deliveryAddress.toLowerCase().includes(search.toLowerCase())
    );
  }
  
  res.json({
    success: true,
    count: filteredOrders.length,
    data: filteredOrders
  });
});

// GET single order
app.get('/api/orders/:id', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  
  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }
  
  res.json({
    success: true,
    data: order
  });
});

// POST create new order
app.post('/api/orders', (req, res) => {
  console.log('POST /api/orders called with data:', req.body);
  
  const {
    customerName,
    customerPhone,
    customerEmail,
    deliveryAddress,
    deliveryTime,
    items,
    paymentMethod,
    specialInstructions
  } = req.body;
  
  // Validation
  if (!customerName || !customerPhone || !deliveryAddress) {
    return res.status(400).json({
      success: false,
      message: 'Please provide customer name, phone, and delivery address'
    });
  }
  
  if (!items || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please add at least one item'
    });
  }
  
  const totalAmount = calculateTotal(items);
  
  const newOrder = {
    id: generateId(),
    customerName,
    customerPhone,
    customerEmail: customerEmail || '',
    deliveryAddress,
    orderDate: new Date().toISOString().split('T')[0],
    deliveryTime: deliveryTime || 'ASAP',
    status: 'Processing',
    items: items.map(item => ({
      name: item.name,
      quantity: item.quantity || 1,
      price: item.price || 0
    })),
    totalAmount,
    paymentMethod: paymentMethod || 'Cash on Delivery',
    paymentStatus: 'Pending',
    specialInstructions: specialInstructions || '',
    createdAt: new Date().toISOString()
  };
  
  orders.push(newOrder);
  
  res.status(201).json({
    success: true,
    message: 'Order placed successfully!',
    data: newOrder
  });
});

// PUT update order
app.put('/api/orders/:id', (req, res) => {
  const orderIndex = orders.findIndex(o => o.id === req.params.id);
  
  if (orderIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }
  
  const updatedOrder = {
    ...orders[orderIndex],
    ...req.body
  };
  
  orders[orderIndex] = updatedOrder;
  
  res.json({
    success: true,
    message: 'Order updated successfully',
    data: updatedOrder
  });
});

// DELETE order
app.delete('/api/orders/:id', (req, res) => {
  const orderIndex = orders.findIndex(o => o.id === req.params.id);
  
  if (orderIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }
  
  orders.splice(orderIndex, 1);
  
  res.json({
    success: true,
    message: 'Order deleted successfully'
  });
});

// POST update order status
app.post('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  const orderIndex = orders.findIndex(o => o.id === req.params.id);
  
  if (orderIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }
  
  if (!status) {
    return res.status(400).json({
      success: false,
      message: 'Please provide status'
    });
  }
  
  orders[orderIndex].status = status;
  
  res.json({
    success: true,
    message: `Order status updated to ${status}`,
    data: orders[orderIndex]
  });
});

// POST update payment status
app.post('/api/orders/:id/payment', (req, res) => {
  const { paymentStatus } = req.body;
  const orderIndex = orders.findIndex(o => o.id === req.params.id);
  
  if (orderIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }
  
  if (!paymentStatus) {
    return res.status(400).json({
      success: false,
      message: 'Please provide payment status'
    });
  }
  
  orders[orderIndex].paymentStatus = paymentStatus;
  
  res.json({
    success: true,
    message: `Payment status updated to ${paymentStatus}`,
    data: orders[orderIndex]
  });
});

// GET statistics
app.get('/api/stats', (req, res) => {
  const stats = calculateStats();
  
  res.json({
    success: true,
    data: stats
  });
});

// GET menu items
app.get('/api/menu', (req, res) => {
  const menuItems = [
    { id: 1, name: 'Veg Pizza', category: 'Pizza', price: 299, description: 'Fresh vegetables and cheese', available: true },
    { id: 2, name: 'Chicken Pizza', category: 'Pizza', price: 349, description: 'Chicken toppings with cheese', available: true },
    { id: 3, name: 'Margherita Pizza', category: 'Pizza', price: 249, description: 'Classic cheese pizza', available: true },
    { id: 4, name: 'Chicken Burger', category: 'Burgers', price: 189, description: 'Crispy chicken burger', available: true },
    { id: 5, name: 'Veg Burger', category: 'Burgers', price: 149, description: 'Vegetable burger', available: true },
    { id: 6, name: 'French Fries', category: 'Sides', price: 99, description: 'Crispy golden fries', available: true },
    { id: 7, name: 'Garlic Bread', category: 'Sides', price: 149, description: 'Garlic flavored bread', available: true },
    { id: 8, name: 'Coke', category: 'Beverages', price: 90, description: 'Cold drink', available: true },
    { id: 9, name: 'Mango Shake', category: 'Beverages', price: 129, description: 'Fresh mango shake', available: true },
    { id: 10, name: 'Coffee', category: 'Beverages', price: 79, description: 'Hot coffee', available: true }
  ];
  
  res.json({
    success: true,
    count: menuItems.length,
    data: menuItems
  });
});

// GET menu categories
app.get('/api/menu/categories', (req, res) => {
  const categories = ['Pizza', 'Burgers', 'Sides', 'Beverages', 'All'];
  res.json({
    success: true,
    data: categories
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log('🚀 Food Order Backend Server Started!');
  console.log(`📡 Port: ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`🔗 Test: http://localhost:${PORT}/api/orders`);
  console.log('='.repeat(50));
  console.log('\nWaiting for frontend requests...');
});