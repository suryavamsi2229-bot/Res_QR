const mongoose = require('mongoose');
const MenuItem = require('./models/MenuItem');
require('dotenv').config();

const menuItems = [
  {
    name: "Hyderabadi Chicken Biryani",
    category: "Indian",
    price: 500,
    description: "Authentic Hyderabadi dum biryani with aromatic basmati rice and tender chicken.",
    imageUrl: "https://images.pexels.com/photos/12737656/pexels-photo-12737656.jpeg"
  },
  {
    name: "Butter Chicken",
    category: "Indian",
    price: 200,
    description: "Tender chicken cooked in a creamy tomato-based gravy.",
    imageUrl: "https://images.pexels.com/photos/7625056/pexels-photo-7625056.jpeg"
  },
  {
    name: "Margherita Pizza",
    category: "Pizza & Pasta",
    price: 499,
    description: "Classic pizza topped with mozzarella cheese and fresh basil.",
    imageUrl: "https://images.pexels.com/photos/825661/pexels-photo-825661.jpeg"
  },
  {
    name: "Chicken Tikka Pizza",
    category: "Pizza & Pasta",
    price: 299,
    description: "Indian-style pizza loaded with chicken tikka and cheese.",
    imageUrl: "https://images.pexels.com/photos/2619967/pexels-photo-2619967.jpeg"
  },
  {
    name: "White Sauce Pasta",
    category: "Pizza & Pasta",
    price: 299,
    description: "Creamy white sauce pasta tossed with herbs and vegetables.",
    imageUrl: "https://images.pexels.com/photos/1527603/pexels-photo-1527603.jpeg"
  },
  {
    name: "Chicken Alfredo Pasta",
    category: "Pizza & Pasta",
    price: 199,
    description: "Creamy Alfredo pasta served with grilled chicken.",
    imageUrl: "https://images.pexels.com/photos/1437267/pexels-photo-1437267.jpeg"
  },
  {
    name: "Classic Chicken Burger",
    category: "Burgers",
    price: 199,
    description: "Juicy chicken patty with lettuce, cheese and mayo.",
    imageUrl: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg"
  },
  {
    name: "Veg Maharaja Burger",
    category: "Burgers",
    price: 199,
    description: "Crispy veg patty layered with fresh vegetables and sauce.",
    imageUrl: "https://images.pexels.com/photos/2983101/pexels-photo-2983101.jpeg"
  },
  {
    name: "Chocolate Brownie",
    category: "Desserts",
    price: 150,
    description: "Warm brownie served with vanilla ice cream.",
    imageUrl: "https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg"
  },
  {
    name: "Mango Lassi",
    category: "Drinks",
    price: 100,
    description: "Refreshing yogurt drink blended with sweet mango pulp.",
    imageUrl: "https://images.pexels.com/photos/5946631/pexels-photo-5946631.jpeg"
  },
  {
    name: "Cold Coffee",
    category: "Drinks",
    price: 199,
    description: "Chilled coffee blended with milk and ice cream.",
    imageUrl: "https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg"
  }
];

module.exports = menuItems;

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kos');
    console.log('MongoDB Connected for seeding...');
    
    await MenuItem.deleteMany({});
    console.log('Existing menu items removed.');
    
    await MenuItem.insertMany(menuItems);
    console.log('Gourmet menu items successfully seeded!');
    
    process.exit(0);
  } catch (error) {
    console.error(`Seeding error: ${error.message}`);
    process.exit(1);
  }
};

seedDB();
