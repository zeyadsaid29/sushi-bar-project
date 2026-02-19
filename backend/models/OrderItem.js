const { DataTypes } = require('sequelize');
const { sequelize } = require('../database');

const OrderItem = sequelize.define('OrderItem', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1
    }
}, {
    tableName: 'order_items',
    timestamps: true
});

module.exports = OrderItem;