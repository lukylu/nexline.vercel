const Product = require('../models/Product');

const categoryOrder = {
  'tees': 1,
  'camisetas': 1,
  'hoodies': 2,
  'sudaderas': 2,
  'sneakers': 3,
  'footwear': 3,
  'zapatillas': 3,
  'jackets': 4,
  'cazadoras': 4
};

const getAll = async (req, res) => {
  try {
    let products = await Product.find().lean();
    
    products.sort((a, b) => {
      const orderA = categoryOrder[(a.category || '').toLowerCase()] || 99;
      const orderB = categoryOrder[(b.category || '').toLowerCase()] || 99;
      
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      
      // Secondary sort: by name to group same models
      const nameA = (a.name || '').toLowerCase();
      const nameB = (b.name || '').toLowerCase();
      if (nameA < nameB) return -1;
      if (nameA > nameB) return 1;
      
      return 0;
    });

    res.json({ products });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const create = async (req, res) => {
  try {
    const productData = { ...req.body };
    
    // Parse sizes if it's a string
    if (productData.sizes && typeof productData.sizes === 'string') {
      try { productData.sizes = JSON.parse(productData.sizes); } catch(e) {}
    }
    
    let existingImages = [];
    if (productData.images && typeof productData.images === 'string') {
      existingImages = productData.images.split(',').map(s => s.trim()).filter(s => s);
    } else if (Array.isArray(productData.images)) {
      existingImages = productData.images;
    }
    
    let newImages = [];
    if (req.files && req.files.length > 0) {
      newImages = req.files.map(file => `/uploads/products/${file.filename}`);
    }
    
    productData.images = existingImages.concat(newImages);

    const product = new Product(productData);
    await product.save();
    res.status(201).json({ product });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const update = async (req, res) => {
  try {
    const productData = { ...req.body };
    
    // Parse sizes if it's a string
    if (productData.sizes && typeof productData.sizes === 'string') {
      try { productData.sizes = JSON.parse(productData.sizes); } catch(e) {}
    }

    let existingImages = [];
    if (productData.images && typeof productData.images === 'string') {
      existingImages = productData.images.split(',').map(s => s.trim()).filter(s => s);
    } else if (Array.isArray(productData.images)) {
      existingImages = productData.images;
    }
    
    let newImages = [];
    if (req.files && req.files.length > 0) {
      newImages = req.files.map(file => `/uploads/products/${file.filename}`);
    }
    
    productData.images = existingImages.concat(newImages);

    const product = await Product.findByIdAndUpdate(req.params.id, productData, { new: true });
    if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ product });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const remove = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ message: 'Producto eliminado' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getAll, getById, create, update, remove };
