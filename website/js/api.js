// js/api.js - API functions for Sushi Bar
const API_BASE_URL = 'http://localhost:3000/api';

class SushiAPI {
    async request(endpoint, options = {}) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers,
                },
                ...options,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Menu methods
    async getMenu() {
        return await this.request('/menu');
    }

    async getMenuByCategory(category) {
        return await this.request(`/menu/category/${category}`);
    }

    async getMenuItem(id) {
        return await this.request(`/menu/item/${id}`);
    }

    async getCategories() {
        return await this.request('/categories');
    }

    // Order methods
    async createOrder(orderData) {
        return await this.request('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData),
        });
    }

    async getOrder(id) {
        return await this.request(`/orders/${id}`);
    }

    // Reservation methods
    async createReservation(reservationData) {
        return await this.request('/reservations', {
            method: 'POST',
            body: JSON.stringify(reservationData),
        });
    }

    // Admin methods (require authentication)
    async adminLogin(credentials) {
        return await this.request('/admin/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
        });
    }

    async getAdminOrders(token) {
        return await this.request('/admin/orders', {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
    }

    async updateOrderStatus(orderId, status, token) {
        return await this.request(`/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ status }),
        });
    }
}

// Create global API instance
const api = new SushiAPI();