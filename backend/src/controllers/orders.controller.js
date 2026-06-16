const Order = require('../models/Order');
const Product = require('../models/Product');
const { sendOrderConfirmation } = require('../utils/email.service');

const create = async (req, res) => {
  try {
    const { items, total, shippingAddress, payment_intent_id } = req.body;

    // Map items to match schema
    const orderItems = items.map(item => ({
      product: item.id,
      quantity: item.quantity,
      price: item.price,
      size: item.size
    }));

    const order = new Order({
      items: orderItems,
      total,
      shipping_address: shippingAddress,
      payment_intent_id,
      status: 'paid'
    });

    await order.save();

    // Actualizar stock
    for (const item of items) {
      if (item.product) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: -item.quantity }
        });
      }
    }

    // Enviar ticket por email
    const products = await Product.find({ _id: { $in: items.map(i => i.product) } });
    sendOrderConfirmation(order, products);

    res.status(201).json({ order });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const confirmOrder = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: 'ID de pedido es requerido' });
    }

    const order = await Order.findById(orderId).populate('items.product');
    if (!order) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    if (order.status === 'pending') {
      // Obtener dirección de envío de Stripe
      if (order.payment_intent_id) {
        try {
          const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.trim() : '');
          const session = await stripe.checkout.sessions.retrieve(order.payment_intent_id);
          if (session && session.customer_details) {
            order.shipping_address = {
              name: session.customer_details.name || '',
              email: session.customer_details.email || '',
              address: session.customer_details.address?.line1 || '',
              city: session.customer_details.address?.city || '',
              zip: session.customer_details.address?.postal_code || '',
              country: session.customer_details.address?.country || ''
            };
          }
        } catch (err) {
          console.error('Error obteniendo sesión de Stripe:', err);
        }
      }

      // Cambiar estado a 'paid'
      order.status = 'paid';
      await order.save();

      // Actualizar stock de los productos
      for (const item of order.items) {
        if (item.product) {
          const prodId = item.product._id || item.product;
          await Product.findByIdAndUpdate(prodId, {
            $inc: { stock: -item.quantity }
          });
        }
      }

      // Enviar email de confirmación
      const productIds = order.items.map(i => i.product?._id || i.product);
      const products = await Product.find({ _id: { $in: productIds } });
      await sendOrderConfirmation(order, products);
    }

    res.json({ order });
  } catch (error) {
    console.error('Error al confirmar pedido:', error);
    res.status(500).json({ error: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id).populate('items.product');
    if (!order) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }
    res.json({ order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { create, getMyOrders, confirmOrder, getOrderById };
