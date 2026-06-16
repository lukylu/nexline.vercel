const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  imageUrl: { type: String } // URL to the category image
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
