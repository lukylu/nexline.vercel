const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const productsController = require('../controllers/products.controller');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth.middleware');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/products'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

router.get('/', productsController.getAll);
router.get('/:id', productsController.getById);
router.post('/', authMiddleware, adminMiddleware, upload.array('imagesFile', 5), productsController.create);
router.put('/:id', authMiddleware, adminMiddleware, upload.array('imagesFile', 5), productsController.update);
router.delete('/:id', authMiddleware, adminMiddleware, productsController.remove);

module.exports = router;
