const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = 3000;

// Database imports
const { 
    MenuItem, 
    Order, 
    Reservation, 
    OrderItem, 
    initializeDatabase 
} = require('./models');

// Authentication imports
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Middleware
app.use(express.json());

// CORS
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

// Request logging
app.use((req, res, next) => {
    console.log(`📨 ${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// JWT Secret
const JWT_SECRET = 'your-super-secret-jwt-key-change-in-production';

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Недействительный токен' });
        }
        req.user = user;
        next();
    });
};

// ==================== WEB SOCKET HANDLING ====================

// Store connected admin clients
const adminClients = new Set();

io.on('connection', (socket) => {
    console.log('🔌 New client connected:', socket.id);

    // Admin authentication and joining admin room
    socket.on('admin-join', (token) => {
        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            if (decoded.role === 'admin') {
                socket.join('admin-room');
                adminClients.add(socket.id);
                console.log(`✅ Admin ${decoded.username} joined admin room`);
                
                // Send welcome message
                socket.emit('admin-message', {
                    type: 'welcome',
                    message: 'Подключение к реальному времени установлено'
                });
            }
        } catch (error) {
            console.log('❌ Invalid admin token for socket connection');
        }
    });

    // Handle customer order tracking
    socket.on('customer-track-order', (orderId) => {
        socket.join(`order-${orderId}`);
        console.log(`📱 Customer joined order tracking: ${orderId}`);
    });

    socket.on('disconnect', () => {
        console.log('🔌 Client disconnected:', socket.id);
        adminClients.delete(socket.id);
    });
});

// Helper function to notify admins of new orders
function notifyAdminsNewOrder(order) {
    io.to('admin-room').emit('new-order', {
        type: 'new-order',
        message: 'Поступил новый заказ!',
        order: order
    });
    console.log(`📢 Notified admins about new order #${order.id}`);
}

// Helper function to notify order status updates
function notifyOrderStatusUpdate(orderId, newStatus) {
    io.to('admin-room').emit('order-status-updated', {
        type: 'order-status-updated',
        orderId: orderId,
        status: newStatus
    });
    
    // Notify customer if tracking
    io.to(`order-${orderId}`).emit('order-status-changed', {
        orderId: orderId,
        status: newStatus,
        message: `Статус заказа обновлен: ${getStatusText(newStatus)}`
    });
    
    console.log(`📢 Notified order #${orderId} status update: ${newStatus}`);
}

// Helper function for status text
function getStatusText(status) {
    const statusMap = {
        'received': 'Получен',
        'preparing': 'Готовится',
        'ready': 'Готов',
        'completed': 'Завершен'
    };
    return statusMap[status] || status;
}

// ==================== COMPLETE MENU DATA ====================
const categories = [
    { id: 'sets', name: 'Сеты', description: 'Готовые наборы суши и роллов' },
    { id: 'hot-rolls', name: 'Горячие роллы', description: 'Теплые запеченные роллы' },
    { id: 'cold-rolls', name: 'Холодные роллы', description: 'Классические холодные роллы' },
    { id: 'baked-rolls', name: 'Запечённые роллы', description: 'Роллы с сырной корочкой' },
    { id: 'lunch', name: 'Ланч', description: 'Бизнес-ланчи' },
    { id: 'desserts', name: 'Десерты', description: 'Сладкие завершения трапезы' },
    { id: 'drinks', name: 'Напитки', description: 'Напитки к вашему заказу' }
];

const menuItems = [
    // Сеты
    { id: 1, name: 'Сет Сакура', description: 'Филадельфия 4 шт, Калифорния 4 шт, Унаги 4 шт', price: 1200, category: 'sets', image: '/images/set-sakura.jpg', available: true },
    { id: 2, name: 'Сет Самурай', description: 'Большой сет на компанию: 8 видов роллов', price: 2500, category: 'sets', image: '/images/set-samurai.jpg', available: true },
    { id: 3, name: 'Сет Токио', description: '6 видов роллов + суши', price: 1800, category: 'sets', image: '/images/set-tokyo.jpg', available: true },
    { id: 4, name: 'Сет Филадельфия', description: '4 вида Филадельфии', price: 1600, category: 'sets', image: '/images/set-philadelphia.jpg', available: true },
    { id: 5, name: 'Сет Император', description: 'Премиум сет с угрем и лобстером', price: 3200, category: 'sets', image: '/images/set-emperor.jpg', available: true },
    
    // Горячие роллы
    { id: 6, name: 'Темпура ролл', description: 'С креветкой в хрустящем кляре', price: 420, category: 'hot-rolls', image: '/images/tempura-roll.jpg', available: true },
    { id: 7, name: 'Хот Филадельфия', description: 'С лососем и сливочным сыром', price: 480, category: 'hot-rolls', image: '/images/hot-philadelphia.jpg', available: true },
    { id: 8, name: 'Спайси хот', description: 'Острый горячий ролл с тунцом', price: 450, category: 'hot-rolls', image: '/images/spicy-hot.jpg', available: true },
    { id: 9, name: 'Хот Калифорния', description: 'Краб, авокадо, сырный соус', price: 440, category: 'hot-rolls', image: '/images/hot-california.jpg', available: true },
    { id: 10, name: 'Хот с угрем', description: 'Угорь, соус унаги, кунжут', price: 520, category: 'hot-rolls', image: '/images/hot-unagi.jpg', available: true },
    
    // Холодные роллы
    { id: 11, name: 'Филадельфия', description: 'Лосось, сливочный сыр, огурец', price: 380, category: 'cold-rolls', image: '/images/philadelphia.jpg', available: true },
    { id: 12, name: 'Калифорния', description: 'Краб, авокадо, огурец, икра', price: 350, category: 'cold-rolls', image: '/images/california.jpg', available: true },
    { id: 13, name: 'Унаги', description: 'Угорь, авокадо, соус унаги', price: 420, category: 'cold-rolls', image: '/images/unagi.jpg', available: true },
    { id: 14, name: 'Аляска', description: 'Лосось, огурец, авокадо', price: 360, category: 'cold-rolls', image: '/images/alaska.jpg', available: true },
    { id: 15, name: 'Бостон', description: 'Лосось, угорь, сливочный сыр', price: 440, category: 'cold-rolls', image: '/images/boston.jpg', available: true },
    { id: 16, name: 'Дракон', description: 'Угорь, авокадо, огурец, соус', price: 480, category: 'cold-rolls', image: '/images/dragon.jpg', available: true },
    { id: 17, name: 'Каппа маки', description: 'Классические роллы с огурцом', price: 280, category: 'cold-rolls', image: '/images/kappa-maki.jpg', available: true },
    { id: 18, name: 'Спайси тунa', description: 'Острые роллы с тунцом', price: 390, category: 'cold-rolls', image: '/images/spicy-tuna.jpg', available: true },
    
    // Запечённые роллы
    { id: 19, name: 'Запеченный с лососем', description: 'Под сырной корочкой', price: 480, category: 'baked-rolls', image: '/images/baked-salmon.jpg', available: true },
    { id: 20, name: 'Запеченный с угрем', description: 'С соусом унаги', price: 520, category: 'baked-rolls', image: '/images/baked-unagi.jpg', available: true },
    { id: 21, name: 'Чиз ролл', description: 'С четырьмя сырами', price: 460, category: 'baked-rolls', image: '/images/cheese-roll.jpg', available: true },
    { id: 22, name: 'Запеченный с креветкой', description: 'Креветка темпура под сыром', price: 490, category: 'baked-rolls', image: '/images/baked-shrimp.jpg', available: true },
    { id: 23, name: 'Запеченный с грибами', description: 'Шиитаке и шампиньоны', price: 420, category: 'baked-rolls', image: '/images/baked-mushroom.jpg', available: true },
    
    // Ланч
    { id: 24, name: 'Бизнес-ланч №1', description: 'Суп + роллы + салат', price: 450, category: 'lunch', image: '/images/lunch-1.jpg', available: true },
    { id: 25, name: 'Бизнес-ланч №2', description: '2 вида роллов + напиток', price: 520, category: 'lunch', image: '/images/lunch-2.jpg', available: true },
    { id: 26, name: 'Бизнес-ланч №3', description: 'Суши сет + суп мисо', price: 480, category: 'lunch', image: '/images/lunch-3.jpg', available: true },
    { id: 27, name: 'Ланч Премиум', description: 'Премиум роллы + салат + напиток', price: 650, category: 'lunch', image: '/images/lunch-premium.jpg', available: true },
    
    // Десерты
    { id: 28, name: 'Моти', description: 'Японские сладости с разными начинками', price: 280, category: 'desserts', image: '/images/mochi.jpg', available: true },
    { id: 29, name: 'Чизкейк', description: 'Классический нью-йоркский', price: 320, category: 'desserts', image: '/images/cheesecake.jpg', available: true },
    { id: 30, name: 'Тирамису', description: 'Итальянский десерт', price: 350, category: 'desserts', image: '/images/tiramisu.jpg', available: true },
    { id: 31, name: 'Мороженое зеленый чай', description: 'Матча мороженое', price: 250, category: 'desserts', image: '/images/green-tea-icecream.jpg', available: true },
    { id: 32, name: 'Шоколадный фондан', description: 'Теплый шоколадный торт', price: 380, category: 'desserts', image: '/images/chocolate-fondant.jpg', available: true },
    
    // Напитки
    { id: 33, name: 'Зеленый чай', description: 'Японский сенча', price: 150, category: 'drinks', image: '/images/green-tea.jpg', available: true },
    { id: 34, name: 'Саке', description: 'Традиционный японский', price: 450, category: 'drinks', image: '/images/sake.jpg', available: true },
    { id: 35, name: 'Кока-кола', description: '0.5л', price: 120, category: 'drinks', image: '/images/cola.jpg', available: true },
    { id: 36, name: 'Фанта', description: '0.5л', price: 120, category: 'drinks', image: '/images/fanta.jpg', available: true },
    { id: 37, name: 'Спрайт', description: '0.5л', price: 120, category: 'drinks', image: '/images/sprite.jpg', available: true },
    { id: 38, name: 'Минеральная вода', description: '0.5л', price: 100, category: 'drinks', image: '/images/water.jpg', available: true },
    { id: 39, name: 'Сок яблочный', description: '1л', price: 200, category: 'drinks', image: '/images/apple-juice.jpg', available: true },
    { id: 40, name: 'Сок апельсиновый', description: '1л', price: 200, category: 'drinks', image: '/images/orange-juice.jpg', available: true }
];

// ==================== API ENDPOINTS ====================

// 1. Homepage
app.get('/', (req, res) => {
    res.json({ 
        message: '🍣 Welcome to Sushi Bar API!',
        version: '3.0 - Premium Edition',
        endpoints: {
            menu: 'GET /api/menu',
            categories: 'GET /api/categories',
            orders: 'POST /api/orders',
            reservations: 'POST /api/reservations'
        }
    });
});

// 2. Get all menu items FROM DATABASE
app.get('/api/menu', async (req, res) => {
    try {
        const menuItems = await MenuItem.findAll();
        console.log('✅ All menu items requested from database');
        res.json(menuItems);
    } catch (error) {
        console.error('❌ Error fetching menu:', error);
        res.status(500).json({ error: 'Failed to fetch menu' });
    }
});

// 3. Get menu item by ID FROM DATABASE
app.get('/api/menu/item/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const item = await MenuItem.findByPk(id);
        
        if (item) {
            console.log(`✅ Menu item ${id} requested from database`);
            res.json(item);
        } else {
            console.log(`❌ Menu item ${id} not found in database`);
            res.status(404).json({ error: 'Menu item not found' });
        }
    } catch (error) {
        console.error('❌ Error fetching menu item:', error);
        res.status(500).json({ error: 'Failed to fetch menu item' });
    }
});

// 4. Get menu items by category FROM DATABASE
app.get('/api/menu/category/:category', async (req, res) => {
    try {
        const category = req.params.category;
        const filteredItems = await MenuItem.findAll({
            where: { category }
        });
        
        if (filteredItems.length > 0) {
            console.log(`✅ ${category} category requested - ${filteredItems.length} items found`);
            res.json(filteredItems);
        } else {
            console.log(`❌ Category ${category} not found`);
            res.status(404).json({ error: 'Category not found or no items in this category' });
        }
    } catch (error) {
        console.error('❌ Error fetching category:', error);
        res.status(500).json({ error: 'Failed to fetch category' });
    }
});

// 5. Get all categories
app.get('/api/categories', (req, res) => {
    console.log('✅ Categories requested');
    res.json(categories);
});

// 6. Submit a new order TO DATABASE (WITH REAL-TIME NOTIFICATION)
app.post('/api/orders', async (req, res) => {
    try {
        const orderData = req.body;
        
        // Validation
        if (!orderData.customerName || !orderData.phone || !orderData.items || orderData.items.length === 0) {
            return res.status(400).json({ error: 'Missing required order information' });
        }
        
        // Calculate total using database prices
        let total = 0;
        for (const item of orderData.items) {
            const menuItem = await MenuItem.findByPk(item.id);
            if (menuItem) {
                total += menuItem.price * item.quantity;
            }
        }
        
        // Create order in database
        const order = await Order.create({
            customerName: orderData.customerName,
            phone: orderData.phone,
            address: orderData.address,
            specialInstructions: orderData.specialInstructions,
            total: total,
            status: 'received'
        });
        
        // Create order items
        for (const item of orderData.items) {
            await OrderItem.create({
                orderId: order.id,
                menuItemId: item.id,
                quantity: item.quantity
            });
        }
        
        // Get complete order with items for real-time notification
        const completeOrder = await Order.findByPk(order.id, {
            include: [{
                model: OrderItem,
                include: [MenuItem]
            }]
        });
        
        console.log(`📦 New order #${order.id} received from ${orderData.customerName}`);
        
        // Notify admins in real-time
        notifyAdminsNewOrder(completeOrder);
        
        res.json({ 
            message: 'Order received successfully!', 
            orderId: order.id,
            total: total,
            estimatedTime: '25-35 minutes'
        });
    } catch (error) {
        console.error('❌ Error creating order:', error);
        res.status(500).json({ error: 'Failed to create order' });
    }
});

// 7. Submit a table reservation TO DATABASE
app.post('/api/reservations', async (req, res) => {
    try {
        const reservationData = req.body;
        
        // Validation
        if (!reservationData.customerName || !reservationData.phone || !reservationData.date || !reservationData.time || !reservationData.guests) {
            return res.status(400).json({ error: 'Missing required reservation information' });
        }
        
        // Create reservation in database
        const reservation = await Reservation.create({
            customerName: reservationData.customerName,
            phone: reservationData.phone,
            date: reservationData.date,
            time: reservationData.time,
            guests: reservationData.guests,
            status: 'confirmed'
        });
        
        console.log(`📅 New reservation #${reservation.id} for ${reservationData.customerName}`);
        
        res.json({ 
            message: 'Table reservation confirmed!', 
            reservationId: reservation.id,
            details: `Reservation for ${reservationData.guests} people on ${reservationData.date} at ${reservationData.time}`
        });
    } catch (error) {
        console.error('❌ Error creating reservation:', error);
        res.status(500).json({ error: 'Failed to create reservation' });
    }
});

// 8. Get all orders (for admin) FROM DATABASE
app.get('/api/admin/orders', authenticateToken, async (req, res) => {
    try {
        console.log(`📊 Admin ${req.user.username} accessed orders`);
        
        const orders = await Order.findAll({
            include: [{
                model: OrderItem,
                include: [MenuItem]
            }],
            order: [['createdAt', 'DESC']]
        });
        
        console.log('✅ Admin orders requested from database');
        res.json({
            totalOrders: orders.length,
            orders: orders
        });
    } catch (error) {
        console.error('❌ Error fetching orders:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// 9. Get all reservations (for admin) FROM DATABASE
app.get('/api/admin/reservations', authenticateToken, async (req, res) => {
    try {
        console.log(`📅 Admin ${req.user.username} accessed reservations`);
        
        const reservations = await Reservation.findAll({
            order: [['date', 'ASC'], ['time', 'ASC']]
        });
        
        console.log('✅ Admin reservations requested from database');
        res.json({
            totalReservations: reservations.length,
            reservations: reservations
        });
    } catch (error) {
        console.error('❌ Error fetching reservations:', error);
        res.status(500).json({ error: 'Failed to fetch reservations' });
    }
});

// 10. Update order status (WITH REAL-TIME NOTIFICATION)
app.put('/api/admin/orders/:id/status', authenticateToken, async (req, res) => {
    try {
        console.log(`🔄 Admin ${req.user.username} updating order status`);
        
        const orderId = parseInt(req.params.id);
        const { status } = req.body;
        
        const validStatuses = ['received', 'preparing', 'ready', 'completed'];
        
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }
        
        const order = await Order.findByPk(orderId);
        
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        
        order.status = status;
        await order.save();
        
        console.log(`✅ Order #${orderId} status updated to: ${status}`);
        
        // Notify in real-time
        notifyOrderStatusUpdate(orderId, status);
        
        res.json({ 
            message: 'Order status updated successfully',
            order: order
        });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ error: 'Failed to update order status' });
    }
});

// 11. Update menu item availability
app.put('/api/admin/menu/:id/availability', authenticateToken, async (req, res) => {
    try {
        console.log(`🍣 Admin ${req.user.username} updating menu availability`);
        
        const itemId = parseInt(req.params.id);
        const { available } = req.body;
        
        const menuItem = await MenuItem.findByPk(itemId);
        
        if (!menuItem) {
            return res.status(404).json({ error: 'Menu item not found' });
        }
        
        menuItem.available = available;
        await menuItem.save();
        
        console.log(`✅ Menu item #${itemId} availability set to: ${available}`);
        res.json({ 
            message: 'Menu item availability updated successfully',
            menuItem: menuItem
        });
    } catch (error) {
        console.error('Error updating menu item:', error);
        res.status(500).json({ error: 'Failed to update menu item' });
    }
});

// 12. Update menu item details
app.put('/api/admin/menu/:id', authenticateToken, async (req, res) => {
    try {
        console.log(`✏️ Admin ${req.user.username} updating menu item`);
        
        const itemId = parseInt(req.params.id);
        const { name, description, price } = req.body;
        
        const menuItem = await MenuItem.findByPk(itemId);
        
        if (!menuItem) {
            return res.status(404).json({ error: 'Menu item not found' });
        }
        
        if (name) menuItem.name = name;
        if (description) menuItem.description = description;
        if (price) menuItem.price = price;
        
        await menuItem.save();
        
        console.log(`✅ Menu item #${itemId} updated`);
        res.json({ 
            message: 'Menu item updated successfully',
            menuItem: menuItem
        });
    } catch (error) {
        console.error('Error updating menu item:', error);
        res.status(500).json({ error: 'Failed to update menu item' });
    }
});

// ==================== AUTHENTICATION ENDPOINTS ====================

// 13. Admin Login
app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Simple credentials check (for development only)
        if (username === 'admin' && password === 'password123') {
            const token = jwt.sign(
                { username: 'admin', role: 'admin' },
                JWT_SECRET,
                { expiresIn: '24h' }
            );

            console.log('✅ Admin logged in successfully');
            res.json({
                message: 'Авторизация успешна',
                token: token,
                user: { username: 'admin', role: 'admin' }
            });
        } else {
            return res.status(401).json({ error: 'Неверное имя пользователя или пароль' });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Ошибка авторизации' });
    }
});

// 14. Verify Token
app.get('/api/admin/verify', authenticateToken, (req, res) => {
    res.json({
        valid: true,
        user: req.user
    });
});

// 15. Get real-time connection info
app.get('/api/realtime/info', (req, res) => {
    res.json({
        connectedAdmins: adminClients.size,
        message: 'Real-time server is running'
    });
});

// ==================== START SERVER ====================
async function startServer() {
    // Initialize database first
    const dbInitialized = await initializeDatabase();
    if (!dbInitialized) {
        console.error('❌ Failed to initialize database. Server cannot start.');
        process.exit(1);
    }
    
    // Start the server
    server.listen(PORT, () => {
        console.log('='.repeat(60));
        console.log('🍣 SUSHI BAR API SERVER STARTED!');
        console.log('⚡ PREMIUM EDITION WITH 40+ MENU ITEMS!');
        console.log('='.repeat(60));
        console.log(`📍 Server URL: http://localhost:${PORT}`);
        console.log(`🔌 WebSocket: ws://localhost:${PORT}`);
        console.log(`🗃️  Database: sushi_bar.sqlite`);
        console.log('');
        console.log('📋 MENU CATEGORIES:');
        console.log('   🍱 Сеты (5 items)');
        console.log('   🔥 Горячие роллы (5 items)');
        console.log('   ❄️  Холодные роллы (8 items)');
        console.log('   🧀 Запечённые роллы (5 items)');
        console.log('   🍽️  Ланч (4 items)');
        console.log('   🍰 Десерты (5 items)');
        console.log('   🥤 Напитки (8 items)');
        console.log('='.repeat(60));
    });
}

// Start the server
startServer();