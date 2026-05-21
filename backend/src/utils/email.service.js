const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendOrderConfirmation(order, products) {
  const email = order.shipping_address?.email;
  if (!email) {
    console.log('No se encontró email para enviar ticket');
    return;
  }

  const itemsHtml = order.items.map(item => {
    const product = products.find(p => p._id.toString() === item.product?.toString());
    const name = product?.name || 'Producto';
    const price = item.price?.toFixed(2) || '0.00';
    return `<tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">${name}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${price}€</td>
    </tr>`;
  }).join('');

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Ticket de Compra - VOID Streetwear</title>
</head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f5f5f5;">
  <div style="background: #000; padding: 20px; text-align: center;">
    <h1 style="color: #ff3d00; margin: 0; font-size: 28px;">VOID</h1>
    <p style="color: #fff; margin: 5px 0; font-size: 12px;">STREETWEAR</p>
  </div>
  
  <div style="background: #fff; padding: 20px; margin-top: 20px;">
    <h2 style="color: #333; margin-top: 0;">Confirmación de Pedido</h2>
    <p style="color: #666;">Gracias por tu compra, <strong>${order.shipping_address?.name || 'Cliente'}</strong>!</p>
    
    <p><strong>Número de pedido:</strong> #${order._id.toString().slice(-8).toUpperCase()}</p>
    <p><strong>Fecha:</strong> ${new Date(order.createdAt).toLocaleDateString('es-ES')}</p>
    
    <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
      <thead>
        <tr style="background: #f5f5f5;">
          <th style="padding: 10px; text-align: left; border-bottom: 2px solid #ff3d00;">Producto</th>
          <th style="padding: 10px; border-bottom: 2px solid #ff3d00;">Cantidad</th>
          <th style="padding: 10px; text-align: right; border-bottom: 2px solid #ff3d00;">Precio</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="2" style="padding: 15px 10px; text-align: right; font-weight: bold;">TOTAL:</td>
          <td style="padding: 15px 10px; text-align: right; font-weight: bold; color: #ff3d00; font-size: 18px;">${order.total.toFixed(2)}€</td>
        </tr>
      </tfoot>
    </table>
    
    <div style="margin-top: 20px; padding: 15px; background: #f9f9f9; border-left: 3px solid #ff3d00;">
      <h3 style="margin: 0 0 10px; font-size: 14px;">Dirección de envío:</h3>
      <p style="margin: 0; font-size: 13px; color: #666;">
        ${order.shipping_address?.name}<br>
        ${order.shipping_address?.address}<br>
        ${order.shipping_address?.city}, ${order.shipping_address?.zip}<br>
        ${order.shipping_address?.country}
      </p>
    </div>
  </div>
  
  <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
    <p>VOID Streetwear &copy; 2026</p>
    <p>Este email es una confirmación automática de tu pedido.</p>
  </div>
</body>
</html>
  `;

  try {
    await transporter.sendMail({
      from: '"VOID Streetwear" <voidstreetwear@gmail.com>',
      to: email,
      subject: `Confirmación de tu pedido #${order._id.toString().slice(-8).toUpperCase()} - VOID Streetwear`,
      html: htmlContent
    });
    console.log(`Ticket enviado a ${email}`);
  } catch (error) {
    console.error('Error enviando email:', error.message);
  }
}

module.exports = { sendOrderConfirmation };