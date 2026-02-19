// website/js/admin.js

const API_BASE = 'http://localhost:3000/api';
let socket = null;
let isRealtimeConnected = false;

let allOrders = [];
let allReservations = [];
let menuItems = [];

// Helper function for authenticated API calls
async function authFetch(url, options = {}) {
    const token = localStorage.getItem('adminToken');
    
    const defaultOptions = {
        headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
        }
    };
    
    const mergedOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    const response = await fetch(url, mergedOptions);
    
    if (response.status === 401 || response.status === 403) {
        logout();
        throw new Error('Authentication failed');
    }
    
    return response;
}

// Initialize WebSocket connection
function initializeWebSocket() {
    const token = localStorage.getItem('adminToken');
    
    if (!token) {
        console.log('❌ No token available for WebSocket connection');
        return;
    }
    
    // Connect to WebSocket server
    socket = io('http://localhost:3000');
    
    socket.on('connect', () => {
        console.log('🔌 WebSocket connected');
        isRealtimeConnected = true;
        updateConnectionStatus(true);
        
        // Join admin room
        socket.emit('admin-join', token);
    });
    
    socket.on('admin-message', (data) => {
        console.log('📨 Admin message:', data);
        showNotification(data.message);
    });
    
    socket.on('new-order', (data) => {
        console.log('🚨 New order received in real-time:', data);
        showNewOrderNotification(data.order);
        loadDashboardData(); // Refresh dashboard data
    });
    
    socket.on('order-status-updated', (data) => {
        console.log('🔄 Order status updated in real-time:', data);
        showNotification(`Статус заказа #${data.orderId} обновлен: ${getStatusText(data.status)}`);
        
        // Update order in current view if open
        if (document.getElementById('orders-section').classList.contains('active')) {
            loadAllOrders();
        }
        loadDashboardData(); // Refresh stats
    });
    
    socket.on('disconnect', () => {
        console.log('🔌 WebSocket disconnected');
        isRealtimeConnected = false;
        updateConnectionStatus(false);
    });
    
    socket.on('connect_error', (error) => {
        console.error('❌ WebSocket connection error:', error);
        isRealtimeConnected = false;
        updateConnectionStatus(false);
    });
}

// Update connection status display
function updateConnectionStatus(connected) {
    const statusElement = document.getElementById('connection-status');
    if (!statusElement) return;
    
    if (connected) {
        statusElement.innerHTML = '🟢 Подключено в реальном времени';
        statusElement.style.color = '#2e7d32';
    } else {
        statusElement.innerHTML = '🔴 Нет подключения';
        statusElement.style.color = '#d32f2f';
    }
}

// Show new order notification with details
function showNewOrderNotification(order) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #ff6b35, #f7931e);
        color: white;
        padding: 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 1003;
        max-width: 400px;
        cursor: pointer;
        animation: slideIn 0.5s ease-out;
    `;
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; margin-bottom: 0.5rem;">
            <span style="font-size: 1.5rem; margin-right: 0.5rem;">🎉</span>
            <strong style="font-size: 1.1rem;">Новый заказ!</strong>
        </div>
        <div style="font-size: 0.9rem;">
            <div><strong>#${order.id}</strong> - ${order.customerName}</div>
            <div>${order.total} ₽ • ${getStatusText(order.status)}</div>
            <div style="margin-top: 0.5rem; font-size: 0.8rem; opacity: 0.9;">
                ${new Date(order.createdAt).toLocaleTimeString('ru-RU')}
            </div>
        </div>
    `;
    
    // Click to view orders
    notification.onclick = () => {
        showSection('orders');
        document.body.removeChild(notification);
    };
    
    document.body.appendChild(notification);
    
    // Auto-remove after 8 seconds
    setTimeout(() => {
        if (document.body.contains(notification)) {
            document.body.removeChild(notification);
        }
    }, 8000);
}

// Logout function
function logout() {
    if (socket) {
        socket.disconnect();
    }
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    window.location.href = 'login.html';
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Set welcome message
    const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
    const welcomeElement = document.getElementById('admin-welcome');
    if (welcomeElement && adminUser.username) {
        welcomeElement.textContent = `Добро пожаловать, ${adminUser.username}`;
    }
    
    // Initialize WebSocket connection
    initializeWebSocket();
    
    loadDashboardData();
    setInterval(loadDashboardData, 30000); // Refresh every 30 seconds
});

// Navigation
function showSection(section) {
    // Update active buttons
    document.querySelectorAll('.admin-nav button, .sidebar-menu button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    event.target.classList.add('active');
    
    // Show section
    document.querySelectorAll('.section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(section + '-section').classList.add('active');
    
    // Load section-specific data
    if (section === 'orders') loadAllOrders();
    if (section === 'reservations') loadAllReservations();
    if (section === 'menu') loadMenuItems();
    if (section === 'analytics') loadAnalytics();
}

// Dashboard Data
async function loadDashboardData() {
    try {
        const [ordersResponse, reservationsResponse] = await Promise.all([
            authFetch(API_BASE + '/admin/orders'),
            authFetch(API_BASE + '/admin/reservations')
        ]);
        
        const ordersData = await ordersResponse.json();
        const reservationsData = await reservationsResponse.json();
        
        allOrders = ordersData.orders || [];
        allReservations = reservationsData.reservations || [];
        
        updateDashboardStats();
        updateRecentOrders();
    } catch (error) {
        console.error('Ошибка загрузки данных дашборда:', error);
        if (error.message === 'Authentication failed') {
            return;
        }
    }
}

function updateDashboardStats() {
    const today = new Date().toISOString().split('T')[0];
    
    // Today's orders
    const todayOrders = allOrders.filter(order => 
        order.createdAt.startsWith(today)
    );
    document.getElementById('today-orders').textContent = todayOrders.length;
    
    // Today's revenue
    const todayRevenue = todayOrders.reduce((sum, order) => sum + order.total, 0);
    document.getElementById('total-revenue').textContent = todayRevenue + ' ₽';
    
    // Pending orders
    const pendingOrders = allOrders.filter(order => 
        order.status === 'received' || order.status === 'preparing'
    );
    document.getElementById('pending-orders').textContent = pendingOrders.length;
    
    // Today's reservations
    const todayReservations = allReservations.filter(reservation =>
        reservation.date === today
    );
    document.getElementById('today-reservations').textContent = todayReservations.length;
}

function updateRecentOrders() {
    const recentOrders = allOrders
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
    
    const container = document.getElementById('recent-orders');
    
    if (recentOrders.length === 0) {
        container.innerHTML = '<div class="empty-state">Нет недавних заказов</div>';
        return;
    }
    
    let html = `
        <div class="table-header">
            <div>ID</div>
            <div>Клиент</div>
            <div>Сумма</div>
            <div>Статус</div>
            <div>Время</div>
        </div>
    `;
    
    recentOrders.forEach(order => {
        const orderTime = new Date(order.createdAt).toLocaleTimeString('ru-RU');
        html += `
            <div class="order-row">
                <div>#${order.id}</div>
                <div>${order.customerName}</div>
                <div>${order.total} ₽</div>
                <div class="status-${order.status}">${getStatusText(order.status)}</div>
                <div>${orderTime}</div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Load all orders for orders section
async function loadAllOrders() {
    try {
        const response = await authFetch(API_BASE + '/admin/orders');
        const data = await response.json();
        allOrders = data.orders || [];
        displayAllOrders();
    } catch (error) {
        console.error('Ошибка загрузки заказов:', error);
        if (error.message === 'Authentication failed') return;
        document.getElementById('all-orders').innerHTML = '<div class="empty-state">Ошибка загрузки заказов</div>';
    }
}

function displayAllOrders() {
    const container = document.getElementById('all-orders');
    
    if (allOrders.length === 0) {
        container.innerHTML = '<div class="empty-state">Заказы не найдены</div>';
        return;
    }
    
    let html = `
        <div class="table-header">
            <div>ID</div>
            <div>Клиент</div>
            <div>Сумма</div>
            <div>Статус</div>
            <div>Время</div>
            <div>Действия</div>
        </div>
    `;
    
    const sortedOrders = allOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    sortedOrders.forEach(order => {
        const orderTime = new Date(order.createdAt).toLocaleTimeString('ru-RU');
        
        html += `
            <div class="order-row">
                <div>#${order.id}</div>
                <div>
                    <strong>${order.customerName}</strong><br>
                    <small>${order.phone}</small>
                </div>
                <div>${order.total} ₽</div>
                <div>
                    <select class="status-select" onchange="updateOrderStatus(${order.id}, this.value)" value="${order.status}">
                        <option value="received" ${order.status === 'received' ? 'selected' : ''}>Получен</option>
                        <option value="preparing" ${order.status === 'preparing' ? 'selected' : ''}>Готовится</option>
                        <option value="ready" ${order.status === 'ready' ? 'selected' : ''}>Готов</option>
                        <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Завершен</option>
                    </select>
                </div>
                <div>${orderTime}</div>
                <div>
                    <button class="btn btn-primary" onclick="viewOrderDetails(${order.id})">Просмотр</button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Load all reservations
async function loadAllReservations() {
    try {
        const response = await authFetch(API_BASE + '/admin/reservations');
        const data = await response.json();
        allReservations = data.reservations || [];
        displayAllReservations();
    } catch (error) {
        console.error('Ошибка загрузки бронирований:', error);
        if (error.message === 'Authentication failed') return;
        document.getElementById('all-reservations').innerHTML = '<div class="empty-state">Ошибка загрузки бронирований</div>';
    }
}

function displayAllReservations() {
    const container = document.getElementById('all-reservations');
    
    if (allReservations.length === 0) {
        container.innerHTML = '<div class="empty-state">Бронирования не найдены</div>';
        return;
    }
    
    let html = `
        <div class="table-header">
            <div>ID</div>
            <div>Клиент</div>
            <div>Дата</div>
            <div>Время</div>
            <div>Гости</div>
            <div>Статус</div>
        </div>
    `;
    
    const sortedReservations = allReservations.sort((a, b) => 
        new Date(a.date + ' ' + a.time) - new Date(b.date + ' ' + b.time)
    );
    
    sortedReservations.forEach(reservation => {
        html += `
            <div class="order-row">
                <div>#${reservation.id}</div>
                <div>
                    <strong>${reservation.customerName}</strong><br>
                    <small>${reservation.phone}</small>
                </div>
                <div>${reservation.date}</div>
                <div>${reservation.time}</div>
                <div>${reservation.guests} чел.</div>
                <div class="status-${reservation.status}">${getStatusText(reservation.status)}</div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Load menu items
async function loadMenuItems() {
    try {
        const response = await authFetch(API_BASE + '/menu');
        menuItems = await response.json();
        displayMenuItems();
    } catch (error) {
        console.error('Ошибка загрузки меню:', error);
        if (error.message === 'Authentication failed') return;
        document.getElementById('menu-management').innerHTML = '<div class="empty-state">Ошибка загрузки меню</div>';
    }
}

function displayMenuItems() {
    const container = document.getElementById('menu-management');
    
    if (menuItems.length === 0) {
        container.innerHTML = '<div class="empty-state">Позиции меню не найдены</div>';
        return;
    }
    
    let html = `
        <div class="orders-table">
            <div class="table-header">
                <div>ID</div>
                <div>Название</div>
                <div>Описание</div>
                <div>Цена</div>
                <div>Категория</div>
                <div>Доступно</div>
                <div>Действия</div>
            </div>
    `;
    
    menuItems.forEach(item => {
        html += `
            <div class="order-row">
                <div>${item.id}</div>
                <div><strong>${item.name}</strong></div>
                <div>${item.description}</div>
                <div>${item.price} ₽</div>
                <div>${item.category}</div>
                <div>
                    <input type="checkbox" ${item.available ? 'checked' : ''} 
                           onchange="toggleMenuItemAvailability(${item.id}, this.checked)">
                </div>
                <div>
                    <button class="btn btn-primary" onclick="editMenuItem(${item.id})">Редактировать</button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

// Update order status
async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await authFetch(API_BASE + `/admin/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showNotification(`Заказ #${orderId} статус обновлен на: ${getStatusText(newStatus)}`);
            // Real-time update will refresh the data automatically
        } else {
            alert('Ошибка: ' + result.error);
        }
    } catch (error) {
        console.error('Ошибка обновления статуса заказа:', error);
        if (error.message === 'Authentication failed') return;
        alert('Ошибка обновления статуса заказа');
    }
}

// Toggle menu item availability
async function toggleMenuItemAvailability(itemId, available) {
    try {
        const response = await authFetch(API_BASE + `/admin/menu/${itemId}/availability`, {
            method: 'PUT',
            body: JSON.stringify({ available: available })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showNotification(`Позиция меню обновлена: ${available ? 'Доступна' : 'Не доступна'}`);
        } else {
            alert('Ошибка: ' + result.error);
            const checkbox = document.querySelector(`input[onchange="toggleMenuItemAvailability(${itemId}, this.checked)"]`);
            if (checkbox) checkbox.checked = !available;
        }
    } catch (error) {
        console.error('Ошибка обновления позиции меню:', error);
        if (error.message === 'Authentication failed') return;
        alert('Ошибка обновления позиции меню');
        const checkbox = document.querySelector(`input[onchange="toggleMenuItemAvailability(${itemId}, this.checked)"]`);
        if (checkbox) checkbox.checked = !available;
    }
}

// Edit menu item
function editMenuItem(itemId) {
    const item = menuItems.find(m => m.id === itemId);
    if (item) {
        const newName = prompt('Новое название:', item.name);
        if (newName === null) return;
        
        const newDescription = prompt('Новое описание:', item.description);
        if (newDescription === null) return;
        
        const newPrice = prompt('Новая цена (₽):', item.price);
        if (newPrice === null) return;
        
        updateMenuItemDetails(itemId, newName, newDescription, parseInt(newPrice));
    }
}

// Update menu item details
async function updateMenuItemDetails(itemId, name, description, price) {
    try {
        const response = await authFetch(API_BASE + `/admin/menu/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify({ 
                name: name,
                description: description,
                price: price
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showNotification('Позиция меню успешно обновлена');
            loadMenuItems();
        } else {
            alert('Ошибка: ' + result.error);
        }
    } catch (error) {
        console.error('Ошибка обновления позиции меню:', error);
        if (error.message === 'Authentication failed') return;
        alert('Ошибка обновления позиции меню');
    }
}

// View order details
function viewOrderDetails(orderId) {
    const order = allOrders.find(o => o.id === orderId);
    if (order) {
        let details = `Заказ #${order.id}\n`;
        details += `Клиент: ${order.customerName}\n`;
        details += `Телефон: ${order.phone}\n`;
        details += `Адрес: ${order.address}\n`;
        details += `Сумма: ${order.total} ₽\n`;
        details += `Статус: ${getStatusText(order.status)}\n`;
        if (order.specialInstructions) {
            details += `Особые пожелания: ${order.specialInstructions}\n`;
        }
        details += `\nПозиции:\n`;
        
        if (order.OrderItems) {
            order.OrderItems.forEach(item => {
                details += `- ${item.MenuItem.name} x${item.quantity} = ${item.MenuItem.price * item.quantity} ₽\n`;
            });
        }
        
        alert(details);
    }
}

// Load analytics
function loadAnalytics() {
    const totalOrders = allOrders.length;
    const totalSales = allOrders.reduce((sum, order) => sum + order.total, 0);
    const avgOrder = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
    
    document.getElementById('total-orders').textContent = totalOrders;
    document.getElementById('total-sales').textContent = totalSales + ' ₽';
    document.getElementById('avg-order').textContent = avgOrder + ' ₽';
}

// Helper function to get Russian status text
function getStatusText(status) {
    const statusMap = {
        'received': 'Получен',
        'preparing': 'Готовится',
        'ready': 'Готов',
        'completed': 'Завершен',
        'confirmed': 'Подтверждено'
    };
    return statusMap[status] || status;
}

// Notification function
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #2e7d32;
        color: white;
        padding: 1rem;
        border-radius: 4px;
        z-index: 1002;
        max-width: 300px;
        animation: slideIn 0.5s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (document.body.contains(notification)) {
            document.body.removeChild(notification);
        }
    }, 3000);
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);

// Make functions globally available
window.showSection = showSection;
window.updateOrderStatus = updateOrderStatus;
window.toggleMenuItemAvailability = toggleMenuItemAvailability;
window.viewOrderDetails = viewOrderDetails;
window.editMenuItem = editMenuItem;
window.loadAllOrders = loadAllOrders;
window.loadAllReservations = loadAllReservations;
window.loadMenuItems = loadMenuItems;
window.loadAnalytics = loadAnalytics;
window.logout = logout;