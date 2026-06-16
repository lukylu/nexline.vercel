const Category = require('../models/Category');

// GET /api/categories
exports.getAll = async (req, res) => {
  try {
    const categories = await Category.find().lean();
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/categories/:slug
exports.getBySlug = async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug }).lean();
    if (!category) return res.status(404).json({ error: 'Categoría no encontrada' });
    res.json({ category });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/categories (admin)
exports.create = async (req, res) => {
  try {
    const cat = new Category(req.body);
    await cat.save();
    res.status(201).json({ category: cat });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// PUT /api/categories/:id (admin)
exports.update = async (req, res) => {
  try {
    const cat = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!cat) return res.status(404).json({ error: 'Categoría no encontrada' });
    res.json({ category: cat });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// DELETE /api/categories/:id (admin)
exports.remove = async (req, res) => {
  try {
    const cat = await Category.findByIdAndDelete(req.params.id);
    if (!cat) return res.status(404).json({ error: 'Categoría no encontrada' });
    res.json({ message: 'Categoría eliminada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
