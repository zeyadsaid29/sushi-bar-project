const express = require('express');
const app = express();
const PORT = 3000;

// This lets our server receive JSON data
app.use(express.json());

// Basic route - this is like the homepage of our API
app.get('/', (req, res) => {
  res.json({ 
    message: 'Welcome to Sushi Bar API!',
    status: 'Server is working! 🍣'
  });
});

// A simple menu route - we'll expand this later
app.get('/api/menu', (req, res) => {
  const menu = [
    { id: 1, name: 'California Roll', price: 350, category: 'rolls' },
    { id: 2, name: 'Salmon Nigiri', price: 200, category: 'nigiri' },
    { id: 3, name: 'Miso Soup', price: 150, category: 'soups' }
  ];
  res.json(menu);
});

// Start the server
app.listen(PORT, () => {
  console.log(`🎉 Sushi Bar server is running!`);
  console.log(`📍 Open your browser and go to: http://localhost:${PORT}`);
  console.log(`📋 Check the menu at: http://localhost:${PORT}/api/menu`);
});