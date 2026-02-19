const { sequelize } = require('../database');
const MenuItem = require('./MenuItem');
const Order = require('./Order');
const Reservation = require('./Reservation');
const OrderItem = require('./OrderItem');

// Define relationships
Order.hasMany(OrderItem, { foreignKey: 'orderId' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });

OrderItem.belongsTo(MenuItem, { foreignKey: 'menuItemId' });
MenuItem.hasMany(OrderItem, { foreignKey: 'menuItemId' });

// Initialize database with sample data
async function initializeDatabase() {
    try {
        // Create tables
        await sequelize.sync({ force: true }); // Use force: true to reset database with new structure
        
        // Always add sample data with new categories
        await addSampleData();
        console.log('✅ Sample data added to database');
        
        console.log('✅ Database initialized successfully');
        return true;
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        return false;
    }
}

async function addSampleData() {
    const menuItems = [
        // Сеты
        { name: 'Сет Сакура', description: 'Филадельфия 4 шт, Калифорния 4 шт, Унаги 4 шт', price: 1200, category: 'sets', image: '/images/set-sakura.jpg', available: true },
        { name: 'Сет Самурай', description: 'Большой сет на компанию: 8 видов роллов', price: 2500, category: 'sets', image: '/images/set-samurai.jpg', available: true },
        { name: 'Сет Токио', description: '6 видов роллов + суши', price: 1800, category: 'sets', image: '/images/set-tokyo.jpg', available: true },
        { name: 'Сет Филадельфия', description: '4 вида Филадельфии', price: 1600, category: 'sets', image: '/images/set-philadelphia.jpg', available: true },
        { name: 'Сет Император', description: 'Премиум сет с угрем и лобстером', price: 3200, category: 'sets', image: '/images/set-emperor.jpg', available: true },
        
        // Горячие роллы
        { name: 'Темпура ролл', description: 'С креветкой в хрустящем кляре', price: 420, category: 'hot-rolls', image: '/images/tempura-roll.jpg', available: true },
        { name: 'Хот Филадельфия', description: 'С лососем и сливочным сыром', price: 480, category: 'hot-rolls', image: '/images/hot-philadelphia.jpg', available: true },
        { name: 'Спайси хот', description: 'Острый горячий ролл с тунцом', price: 450, category: 'hot-rolls', image: '/images/spicy-hot.jpg', available: true },
        { name: 'Хот Калифорния', description: 'Краб, авокадо, сырный соус', price: 440, category: 'hot-rolls', image: '/images/hot-california.jpg', available: true },
        { name: 'Хот с угрем', description: 'Угорь, соус унаги, кунжут', price: 520, category: 'hot-rolls', image: '/images/hot-unagi.jpg', available: true },
        
        // Холодные роллы
        { name: 'Филадельфия', description: 'Лосось, сливочный сыр, огурец', price: 380, category: 'cold-rolls', image: '/images/philadelphia.jpg', available: true },
        { name: 'Калифорния', description: 'Краб, авокадо, огурец, икра', price: 350, category: 'cold-rolls', image: '/images/california.jpg', available: true },
        { name: 'Унаги', description: 'Угорь, авокадо, соус унаги', price: 420, category: 'cold-rolls', image: '/images/unagi.jpg', available: true },
        { name: 'Аляска', description: 'Лосось, огурец, авокадо', price: 360, category: 'cold-rolls', image: '/images/alaska.jpg', available: true },
        { name: 'Бостон', description: 'Лосось, угорь, сливочный сыр', price: 440, category: 'cold-rolls', image: '/images/boston.jpg', available: true },
        { name: 'Дракон', description: 'Угорь, авокадо, огурец, соус', price: 480, category: 'cold-rolls', image: '/images/dragon.jpg', available: true },
        { name: 'Каппа маки', description: 'Классические роллы с огурцом', price: 280, category: 'cold-rolls', image: '/images/kappa-maki.jpg', available: true },
        { name: 'Спайси тунa', description: 'Острые роллы с тунцом', price: 390, category: 'cold-rolls', image: '/images/spicy-tuna.jpg', available: true },
        
        // Запечённые роллы
        { name: 'Запеченный с лососем', description: 'Под сырной корочкой', price: 480, category: 'baked-rolls', image: '/images/baked-salmon.jpg', available: true },
        { name: 'Запеченный с угрем', description: 'С соусом унаги', price: 520, category: 'baked-rolls', image: '/images/baked-unagi.jpg', available: true },
        { name: 'Чиз ролл', description: 'С четырьмя сырами', price: 460, category: 'baked-rolls', image: '/images/cheese-roll.jpg', available: true },
        { name: 'Запеченный с креветкой', description: 'Креветка темпура под сыром', price: 490, category: 'baked-rolls', image: '/images/baked-shrimp.jpg', available: true },
        { name: 'Запеченный с грибами', description: 'Шиитаке и шампиньоны', price: 420, category: 'baked-rolls', image: '/images/baked-mushroom.jpg', available: true },
        
        // Ланч
        { name: 'Бизнес-ланч №1', description: 'Суп + роллы + салат', price: 450, category: 'lunch', image: '/images/lunch-1.jpg', available: true },
        { name: 'Бизнес-ланч №2', description: '2 вида роллов + напиток', price: 520, category: 'lunch', image: '/images/lunch-2.jpg', available: true },
        { name: 'Бизнес-ланч №3', description: 'Суши сет + суп мисо', price: 480, category: 'lunch', image: '/images/lunch-3.jpg', available: true },
        { name: 'Ланч Премиум', description: 'Премиум роллы + салат + напиток', price: 650, category: 'lunch', image: '/images/lunch-premium.jpg', available: true },
        
        // Десерты
        { name: 'Моти', description: 'Японские сладости с разными начинками', price: 280, category: 'desserts', image: '/images/mochi.jpg', available: true },
        { name: 'Чизкейк', description: 'Классический нью-йоркский', price: 320, category: 'desserts', image: '/images/cheesecake.jpg', available: true },
        { name: 'Тирамису', description: 'Итальянский десерт', price: 350, category: 'desserts', image: '/images/tiramisu.jpg', available: true },
        { name: 'Мороженое зеленый чай', description: 'Матча мороженое', price: 250, category: 'desserts', image: '/images/green-tea-icecream.jpg', available: true },
        { name: 'Шоколадный фондан', description: 'Теплый шоколадный торт', price: 380, category: 'desserts', image: '/images/chocolate-fondant.jpg', available: true },
        
        // Напитки
        { name: 'Зеленый чай', description: 'Японский сенча', price: 150, category: 'drinks', image: '/images/green-tea.jpg', available: true },
        { name: 'Саке', description: 'Традиционный японский', price: 450, category: 'drinks', image: '/images/sake.jpg', available: true },
        { name: 'Кока-кола', description: '0.5л', price: 120, category: 'drinks', image: '/images/cola.jpg', available: true },
        { name: 'Фанта', description: '0.5л', price: 120, category: 'drinks', image: '/images/fanta.jpg', available: true },
        { name: 'Спрайт', description: '0.5л', price: 120, category: 'drinks', image: '/images/sprite.jpg', available: true },
        { name: 'Минеральная вода', description: '0.5л', price: 100, category: 'drinks', image: '/images/water.jpg', available: true },
        { name: 'Сок яблочный', description: '1л', price: 200, category: 'drinks', image: '/images/apple-juice.jpg', available: true },
        { name: 'Сок апельсиновый', description: '1л', price: 200, category: 'drinks', image: '/images/orange-juice.jpg', available: true }
    ];
    
    for (const item of menuItems) {
        await MenuItem.create(item);
    }
    
    console.log(`✅ Added ${menuItems.length} menu items to database`);
}

module.exports = {
    sequelize,
    MenuItem,
    Order,
    Reservation,
    OrderItem,
    initializeDatabase
};