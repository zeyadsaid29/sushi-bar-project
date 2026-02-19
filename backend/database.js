const { Sequelize } = require('sequelize');

// Create SQLite database connection
const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './sushi_bar.sqlite', // This creates a file
    logging: false // Disable SQL log in console
});

// Test the connection
async function testConnection() {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connection established successfully.');
        return true;
    } catch (error) {
        console.error('❌ Unable to connect to the database:', error);
        return false;
    }
}

module.exports = { sequelize, testConnection };