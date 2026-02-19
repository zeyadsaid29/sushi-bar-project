// js/main.js - PREMIUM VERSION

// Global variables
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentCategory = 'all';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Load initial data
    loadCategories();
    loadMenu();
    
    // Setup event listeners
    setupEventListeners();
    
    // Update cart display
    updateCartDisplay();
    
    // Setup scroll effects
    setupScrollEffects();
}

function setupScrollEffects() {
    // Navigation scroll effect
    window.addEventListener('scroll', function() {
        const nav = document.getElementById('main-nav');
        if (window.scrollY > 100) {
            nav.classList.add('nav-scrolled');
        } else {
            nav.classList.remove('nav-scrolled');
        }
    });
}

function setupEventListeners() {
    // Reservation form
    document.getElementById('reservation-form').addEventListener('submit', handleReservation);
    
    // Checkout form
    document.getElementById('checkout-form').addEventListener('submit', handleCheckout);
    
    // Category buttons (delegation)
    document.getElementById('categories').addEventListener('click', function(e) {
        if (e.target.classList.contains('category-btn')) {
            setActiveCategory(e.target);
            const category = e.target.dataset.category || 'all';
            loadMenu(category);
        }
    });
}

// Navigation functions
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.menu-section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show target section
    document.getElementById(sectionName + '-section').classList.remove('hidden');
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setActiveCategory(button) {
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    button.classList.add('active');
    currentCategory = button.dataset.category || 'all';
}

// Menu functions
// Enhanced category loading
async function loadCategories() {
    try {
        const categories = await api.getCategories();
        const categoriesContainer = document.getElementById('categories');
        
        categoriesContainer.innerHTML = `
            <button class="category-btn active" data-category="all" onclick="setActiveCategory(this); loadMenu('all');">
                Все меню
            </button>
            ${categories.map(cat => `
                <button class="category-btn" data-category="${cat.id}" onclick="setActiveCategory(this); loadMenu('${cat.id}');">
                    ${cat.name}
                </button>
            `).join('')}
        `;
    } catch (error) {
        console.error('Error loading categories:', error);
        // Fallback categories
        const categoriesContainer = document.getElementById('categories');
        categoriesContainer.innerHTML = `
            <button class="category-btn active" onclick="loadMenu('all')">Все меню</button>
            <button class="category-btn" onclick="loadMenu('sets')">Сеты</button>
            <button class="category-btn" onclick="loadMenu('hot-rolls')">Горячие роллы</button>
            <button class="category-btn" onclick="loadMenu('cold-rolls')">Холодные роллы</button>
            <button class="category-btn" onclick="loadMenu('baked-rolls')">Запечённые роллы</button>
            <button class="category-btn" onclick="loadMenu('lunch')">Ланч</button>
            <button class="category-btn" onclick="loadMenu('desserts')">Десерты</button>
            <button class="category-btn" onclick="loadMenu('drinks')">Напитки</button>
        `;
    }
}

// Enhanced menu loading with category names
// In js/main.js - Enhanced error handling
async function loadMenu(category = 'all') {
    const menuContainer = document.getElementById('menu-items');
    
    try {
        menuContainer.innerHTML = '<div class="loading">Загружаем меню...</div>';
        
        // Test API connection first
        const testResponse = await fetch('http://localhost:3000/api/menu');
        if (!testResponse.ok) {
            throw new Error('API server not responding');
        }
        
        let menuItems;
        if (category === 'all') {
            menuItems = await api.getMenu();
        } else {
            menuItems = await api.getMenuByCategory(category);
        }
        
        if (!menuItems || menuItems.length === 0) {
            menuContainer.innerHTML = `
                <div class="text-center" style="grid-column: 1 / -1; padding: 3rem;">
                    <div style="font-size: 1.2rem; color: #666; margin-bottom: 1rem;">
                        В этой категории пока нет блюд
                    </div>
                    <button onclick="loadMenu('all')" class="category-btn">
                        Посмотреть все меню
                    </button>
                </div>
            `;
            return;
        }
        
        // Display menu items
        menuContainer.innerHTML = menuItems.map(item => `
            <div class="menu-item" data-id="${item.id}" data-category="${item.category}">
                <div class="menu-item-image">
                    ${item.image && item.image !== '/images/default.jpg' ? 
                        `<div style="width:100%;height:100%;background:#f0f0f0;display:flex;align-items:center;justify-content:center;font-size:2rem;">🍣</div>` : 
                        '<div style="width:100%;height:100%;background:linear-gradient(135deg, #f8f6f2, #e8e5e0);display:flex;align-items:center;justify-content:center;font-size:2rem;">🍣</div>'
                    }
                </div>
                <div class="menu-item-header">
                    <h3>${item.name}</h3>
                    <div class="menu-price">${item.price} ₽</div>
                </div>
                <div class="menu-description">${item.description}</div>
                <button class="add-to-cart" onclick="addToCart(${item.id})" 
                        ${item.available ? '' : 'disabled'}>
                    ${item.available ? 'Добавить в корзину' : 'Недоступно'}
                </button>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading menu:', error);
        menuContainer.innerHTML = `
            <div class="text-center" style="grid-column: 1 / -1; padding: 3rem;">
                <div style="color: #d32f2f; margin-bottom: 1rem; font-size: 1.2rem;">
                    🚫 Ошибка загрузки меню
                </div>
                <div style="color: #666; margin-bottom: 2rem;">
                    Проблема с подключением к серверу
                </div>
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button onclick="location.reload()" class="cta-btn" style="padding: 0.8rem 1.5rem;">
                        🔄 Обновить страницу
                    </button>
                    <button onclick="loadMenu()" class="cta-btn primary" style="padding: 0.8rem 1.5rem;">
                        📋 Попробовать снова
                    </button>
                </div>
            </div>
        `;
    }
}

// Cart functions
function addToCart(itemId) {
    const menuItem = document.querySelector(`.menu-item[data-id="${itemId}"]`);
    const name = menuItem.querySelector('h3').textContent;
    const price = parseInt(menuItem.querySelector('.menu-price').textContent);
    
    const existingItem = cart.find(item => item.id === itemId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: itemId,
            name: name,
            price: price,
            quantity: 1
        });
    }
    
    saveCart();
    updateCartDisplay();
    showNotification(`"${name}" добавлен в корзину`);
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    saveCart();
    updateCartDisplay();
}

function updateCartItemQuantity(itemId, change) {
    const item = cart.find(item => item.id === itemId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(itemId);
        } else {
            saveCart();
            updateCartDisplay();
        }
    }
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function updateCartDisplay() {
    const cartCount = document.getElementById('cart-count');
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    
    // Update cart count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
    
    // Update cart items
    if (cart.length === 0) {
        cartItems.innerHTML = '<div class="text-center" style="padding: 2rem; color: #666;">Корзина пуста</div>';
        cartTotal.textContent = 'Итого: 0 ₽';
        return;
    }
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${item.price} ₽</div>
            </div>
            <div class="quantity-controls">
                <button class="quantity-btn" onclick="updateCartItemQuantity(${item.id}, -1)">-</button>
                <span style="min-width: 30px; text-align: center;">${item.quantity}</span>
                <button class="quantity-btn" onclick="updateCartItemQuantity(${item.id}, 1)">+</button>
                <button class="remove-btn" onclick="removeFromCart(${item.id})">×</button>
            </div>
        </div>
    `).join('');
    
    // Update total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = `Итого: ${total} ₽`;
}

// Cart sidebar functions
function toggleCart() {
    const cart = document.getElementById('cart');
    const overlay = document.getElementById('cart-overlay');
    
    cart.classList.toggle('open');
    overlay.style.display = cart.classList.contains('open') ? 'block' : 'none';
}

function startCheckout() {
    if (cart.length === 0) {
        showNotification('Корзина пуста');
        return;
    }
    
    // Update checkout summary
    const summary = document.getElementById('checkout-summary');
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    summary.innerHTML = `
        <h3 style="margin-bottom: 1rem;">Ваш заказ</h3>
        ${cart.map(item => `
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                <span>${item.name} × ${item.quantity}</span>
                <span>${item.price * item.quantity} ₽</span>
            </div>
        `).join('')}
        <div style="border-top: 1px solid #e0e0e0; padding-top: 1rem; margin-top: 1rem; font-weight: 600;">
            <div style="display: flex; justify-content: space-between;">
                <span>Итого:</span>
                <span>${total} ₽</span>
            </div>
        </div>
    `;
    
    // Show checkout section
    showSection('checkout');
    toggleCart();
}

// Form handlers
async function handleReservation(e) {
    e.preventDefault();
    
    const formData = {
        customerName: document.getElementById('reservation-name').value,
        phone: document.getElementById('reservation-phone').value,
        date: document.getElementById('reservation-date').value,
        time: document.getElementById('reservation-time').value,
        guests: parseInt(document.getElementById('reservation-guests').value)
    };
    
    try {
        const result = await api.createReservation(formData);
        showNotification('Столик успешно забронирован!');
        document.getElementById('reservation-form').reset();
    } catch (error) {
        showNotification('Ошибка бронирования. Попробуйте еще раз.');
        console.error('Reservation error:', error);
    }
}

async function handleCheckout(e) {
    e.preventDefault();
    
    const formData = {
        customerName: document.getElementById('customer-name').value,
        phone: document.getElementById('customer-phone').value,
        address: document.getElementById('customer-address').value,
        specialInstructions: document.getElementById('special-instructions').value,
        items: cart.map(item => ({
            id: item.id,
            quantity: item.quantity
        }))
    };
    
    try {
        const result = await api.createOrder(formData);
        showNotification('Заказ успешно оформлен! Номер заказа: ' + result.orderId);
        
        // Clear cart and forms
        cart = [];
        saveCart();
        updateCartDisplay();
        document.getElementById('checkout-form').reset();
        
        // Show menu section
        showSection('menu');
    } catch (error) {
        showNotification('Ошибка оформления заказа. Попробуйте еще раз.');
        console.error('Checkout error:', error);
    }
}

// Utility functions
function showNotification(message) {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create new notification
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--primary-green);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 4px;
        box-shadow: var(--shadow-strong);
        z-index: 3000;
        animation: slideInRight 0.5s ease, slideOutRight 0.5s ease 3s forwards;
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after animation
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 3500);
}

// Add CSS for notifications
const notificationStyles = `
@keyframes slideInRight {
    from {
        transform: translateX(100%);
        opacity: 0;
    }
    to {
        transform: translateX(0);
        opacity: 1;
    }
}

@keyframes slideOutRight {
    from {
        transform: translateX(0);
        opacity: 1;
    }
    to {
        transform: translateX(100%);
        opacity: 0;
    }
}
`;

const styleSheet = document.createElement('style');
styleSheet.textContent = notificationStyles;
document.head.appendChild(styleSheet);