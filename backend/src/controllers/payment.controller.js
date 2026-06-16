const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.trim() : '');
const Product = require('../models/Product');
const Order = require('../models/Order');

const createIntent = async (req, res) => {
  try {
    const { items, shipping } = req.body;
    
    // Calcular total real desde DB
    let total = 0;
    for (const item of items) {
      const product = await Product.findById(item.id);
      if (product) total += product.price * item.quantity;
    }

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: 'eur',
      metadata: { items: JSON.stringify(items.map(i => i.id)) },
      shipping: {
        name: shipping.name,
        address: {
          line1: shipping.address,
          city: shipping.city,
          postal_code: shipping.zip,
          country: 'ES'
        }
      }
    });

    res.json({ clientSecret: intent.client_secret });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createCheckoutSession = async (req, res) => {
  try {
    const { items, discountApplied, shippingAddress } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'El carrito está vacío' });
    }

    const backendUrl = req.protocol + '://' + req.get('host');
    let subtotal = 0;
    const lineItems = [];
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.id);
      if (!product) {
        return res.status(404).json({ error: `Producto no encontrado: ${item.id}` });
      }

      // Validar si hay stock suficiente
      if (product.stock < item.quantity) {
        return res.status(400).json({ error: `Stock insuficiente para ${product.name}` });
      }

      // Calcular precio unitario con descuento del 10% si aplica
      let unitPrice = product.price;
      if (discountApplied) {
        unitPrice = parseFloat((unitPrice * 0.9).toFixed(2));
      }

      subtotal += unitPrice * item.quantity;

      // Crear ítem para el pedido de base de datos
      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        price: unitPrice,
        size: item.size,
        color: item.color || ''
      });

      // Crear ítem para la sesión de Stripe
      const unitAmountCents = Math.round(unitPrice * 100);
      
      let imgPath = '';
      if (product.images && product.images.length > 0) {
        imgPath = product.images[0];
      } else if (product.image) {
        imgPath = product.image;
      }
      
      const imageUrls = imgPath ? [imgPath.startsWith('http') ? imgPath : `${backendUrl}${imgPath}`] : [];

      lineItems.push({
        price_data: {
          currency: 'eur',
          product_data: {
            name: `${product.name} (Talla ${item.size})`,
            description: product.description || '',
            images: imageUrls
          },
          unit_amount: unitAmountCents
        },
        quantity: item.quantity
      });
    }

    // Calcular envío
    const shippingCost = subtotal >= 60 ? 0 : 4.95;
    const total = parseFloat((subtotal + shippingCost).toFixed(2));

    if (shippingCost > 0) {
      lineItems.push({
        price_data: {
          currency: 'eur',
          product_data: {
            name: 'Gastos de Envío',
            description: 'Envío estándar para pedidos menores de 60€'
          },
          unit_amount: Math.round(shippingCost * 100)
        },
        quantity: 1
      });
    }

    // Crear pedido en estado "pending" sin dirección (se cogerá de Stripe al volver)
    const order = new Order({
      items: orderItems,
      total: total,
      status: 'pending'
    });

    await order.save();

    // Crear sesión de Stripe Checkout
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      shipping_address_collection: {
        allowed_countries: ['ES', 'PT', 'FR', 'IT', 'DE', 'GB', 'US']
      },
      success_url: `${frontendUrl}/index.html?success=true&order_id=${order._id}`,
      cancel_url: `${frontendUrl}/index.html?cancel=true`,
      metadata: {
        order_id: order._id.toString()
      }
    });

    // Guardar el id de la sesión en el pedido
    order.payment_intent_id = session.id;
    await order.save();

    res.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    console.error('Error al crear Checkout Session:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = { createIntent, createCheckoutSession };

