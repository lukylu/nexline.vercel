const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const bcrypt = require('bcryptjs');

const getDashboardStats = async (req, res) => {
  try {
    const productCount = await Product.countDocuments();
    const orderCount = await Order.countDocuments();
    const userCount = await User.countDocuments();
    const totalRevenue = await Order.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: "$total" } } }
    ]);
    const pendingOrders = await Order.countDocuments({ status: 'pending' });

    // Pedidos recientes (últimos 5)
    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('items.product', 'name price');

    // Productos con stock bajo (menos de 5 unidades)
    const lowStockProducts = await Product.find({ stock: { $lt: 5 } })
      .sort({ stock: 1 })
      .limit(5);

    // Distribución de productos por categoría
    const productsByCategory = await Product.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } }
    ]);

    res.json({
      stats: {
        totalProducts: productCount,
        totalOrders: orderCount,
        totalUsers: userCount,
        totalRevenue: totalRevenue[0]?.total || 0,
        pendingOrders: pendingOrders,
        recentOrders,
        lowStockProducts,
        productsByCategory
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createUser = async (req, res) => {
  try {
    console.log('Creating user with data:', req.body);
    const { name, email, password, role } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Nombre y email son requeridos' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('User already exists:', email);
      return res.status(400).json({ error: 'El email ya está registrado' });
    }

    let password_hash;
    if (password) {
      password_hash = await bcrypt.hash(password, 10);
    } else {
      // Generate random password if not provided
      password_hash = await bcrypt.hash(Math.random().toString(36).slice(-8), 10);
    }

    const user = new User({ name, email, password_hash, role: role || 'user' });
    await user.save();

    console.log('User created successfully:', user._id);
    res.status(201).json({ message: 'Usuario creado correctamente', user: { _id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(400).json({ error: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, password } = req.body;
    
    const updateData = { name, email, role };
    if (password) {
      updateData.password_hash = await bcrypt.hash(password, 10);
    }

    const user = await User.findByIdAndUpdate(id, updateData, { new: true });
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ message: 'Usuario actualizado', user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ message: 'Usuario eliminado' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).populate('items.product', 'name price images');
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(id, { status }, { new: true });
    if (!order) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }
    res.json({ message: 'Estado actualizado', order });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getOrders,
  updateOrderStatus
};
