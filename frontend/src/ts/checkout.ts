import * as state from './state';
import { showToast } from './utils';
import { updateCart } from './cart';
import { API_URL } from './config';

export let confirmedOrder: any = null;

export function openCheckoutModal() {
  const modal = document.getElementById('chkModal');
  if (modal) modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

export function closeCheckout() {
  const modal = document.getElementById('chkModal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

export async function renderChkStep() {
  const modal = document.getElementById('chkModal');
  if (!modal) return;

  const stepsEl = modal.querySelector('.chk-steps');
  if (stepsEl) stepsEl.innerHTML = ''; // Ya no hay pasos
  
  const titleEl = modal.querySelector('.chk-title');
  if (titleEl) titleEl.textContent = 'CONFIRMACIÓN DEL PEDIDO';

  const body = modal.querySelector('.chk-body') as HTMLElement;
  if (body) {
    body.innerHTML = renderStepConfirmacion();
  }

  const foot = modal.querySelector('.chk-foot');
  if (foot) {
    foot.innerHTML = '';
    const next = document.createElement('button');
    next.className = 'chk-next-btn';
    next.textContent = 'VOLVER A LA TIENDA →';
    next.onclick = () => {
      closeCheckout();
      window.location.href = '/';
    };
    foot.appendChild(next);
  }
}

function renderStepConfirmacion() {
  if (!confirmedOrder) {
    return `<div class="chk-loading">
      <div class="chk-spinner"></div>
      <p>Confirmando el pago con Stripe...</p>
    </div>`;
  }
  
  const o = confirmedOrder;
  let itemsHtml = '';
  let subtotalItems = 0;
  
  for (const item of o.items) {
    const qty = item.quantity || 1;
    const price = item.price || 0;
    const name = item.product ? item.product.name : 'Producto Eliminado';
    subtotalItems += price * qty;
    
    itemsHtml += `
      <div class="chk-ticket-item">
        <div class="ticket-item-main">
          <span>${qty}x ${name.toUpperCase()}</span>
          <span>${(price * qty).toFixed(2)} €</span>
        </div>
        <div class="ticket-item-sub">TALLA: ${item.size || 'N/A'}</div>
      </div>
    `;
  }
  
  const shippingCost = subtotalItems >= 60 ? 0 : 4.95;
  const dateStr = new Date(o.createdAt).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const shippingAddress = o.shipping_address || { name: 'N/A', address: 'N/A', zip: 'N/A', city: 'N/A', country: 'N/A', email: 'N/A' };

  return `<style>
    .chk-ticket-box {
      background: var(--bg-card);
      border: 1px solid var(--gray3);
      padding: 1.5rem;
      border-radius: 4px;
      margin-top: 1rem;
    }
    .ticket-receipt {
      font-family: 'Courier New', Courier, monospace;
      color: var(--text);
    }
    .ticket-header {
      text-align: center;
    }
    .ticket-logo {
      font-family: 'Bebas Neue', sans-serif;
      font-size: 2.5rem;
      letter-spacing: 0.1em;
      color: var(--accent);
      line-height: 1;
    }
    .ticket-sub {
      font-size: 8px;
      letter-spacing: 0.2em;
      color: var(--gray3);
      margin-top: 0.25rem;
    }
    .ticket-divider {
      border-top: 1px dashed var(--gray3);
      margin: 1rem 0;
    }
    .ticket-meta {
      font-size: 10px;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .ticket-meta > div {
      display: flex;
      justify-content: space-between;
    }
    .ticket-meta span:first-child {
      color: var(--gray3);
    }
    .ticket-items-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .chk-ticket-item {
      font-size: 10px;
    }
    .ticket-item-main {
      display: flex;
      justify-content: space-between;
      font-weight: bold;
    }
    .ticket-item-sub {
      font-size: 9px;
      color: var(--gray3);
      margin-top: 0.15rem;
    }
    .ticket-totals {
      font-size: 10px;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .ticket-total-row {
      display: flex;
      justify-content: space-between;
    }
    .ticket-total-row:not(.ticket-grand-total) span:first-child {
      color: var(--gray3);
    }
    .ticket-grand-total {
      font-size: 12px;
      font-weight: bold;
      color: var(--accent);
      margin-top: 0.5rem;
    }
    .ticket-shipping {
      font-size: 10px;
      line-height: 1.4;
    }
    .ticket-shipping-title {
      font-size: 9px;
      color: var(--gray3);
      margin-bottom: 0.25rem;
    }
    .ticket-shipping-text strong {
      color: var(--accent);
    }
    .ticket-footer {
      text-align: center;
      font-size: 9px;
    }
    .barcode {
      font-size: 14px;
      letter-spacing: 0.15em;
      color: var(--gray3);
      margin-bottom: 0.75rem;
      opacity: 0.5;
    }
    .ticket-footer-text {
      color: var(--gray3);
      margin-bottom: 0.15rem;
    }
    .ticket-footer-email {
      font-weight: bold;
      color: var(--accent);
      margin-bottom: 0.75rem;
    }
    .ticket-thanks {
      font-weight: bold;
      letter-spacing: 0.05em;
      margin-top: 0.5rem;
    }
  </style>
  <div class="chk-ticket-box">
    <div class="ticket-receipt">
      <div class="ticket-header">
        <div class="ticket-logo">V O I D</div>
        <div class="ticket-sub">STREETWEAR — SS25</div>
        <div class="ticket-divider"></div>
        <div class="ticket-meta">
          <div><span>TICKET #</span><span>${o._id.slice(-8).toUpperCase()}</span></div>
          <div><span>FECHA:</span><span>${dateStr}</span></div>
          <div><span>ESTADO:</span><span>PAGO CONFIRMADO</span></div>
        </div>
        <div class="ticket-divider"></div>
      </div>
      
      <div class="ticket-items-list">
        ${itemsHtml}
      </div>
      
      <div class="ticket-divider"></div>
      
      <div class="ticket-totals">
        <div class="ticket-total-row"><span>SUBTOTAL</span><span>${subtotalItems.toFixed(2)} €</span></div>
        <div class="ticket-total-row"><span>ENVÍO</span><span>${shippingCost === 0 ? 'GRATIS' : `${shippingCost.toFixed(2)} €`}</span></div>
        <div class="ticket-total-row ticket-grand-total"><span>TOTAL PAGADO</span><span>${o.total.toFixed(2)} €</span></div>
      </div>
      
      <div class="ticket-divider"></div>
      
      <div class="ticket-shipping">
        <div class="ticket-shipping-title">DIRECCIÓN DE ENTREGA</div>
        <p class="ticket-shipping-text">
          <strong>${shippingAddress.name.toUpperCase()}</strong><br>
          ${shippingAddress.address.toUpperCase()}<br>
          ${shippingAddress.zip} — ${shippingAddress.city.toUpperCase()}<br>
          ${shippingAddress.country === 'ES' ? 'ESPAÑA' : shippingAddress.country}
        </p>
      </div>
      
      <div class="ticket-divider"></div>
      
      <div class="ticket-footer">
        <div class="barcode">||||| | |||| ||| || | ||| |||| | |||||</div>
        <p class="ticket-footer-text">El ticket en formato digital y los detalles del envío han sido enviados al correo:</p>
        <p class="ticket-footer-email">${shippingAddress.email}</p>
        <p class="ticket-thanks">GRACIAS POR ADENTRARTE EN EL VOID.</p>
      </div>
    </div>
  </div>`;
}

export async function processDirectCheckout() {
  const btn = document.querySelector('.chk-btn') as HTMLButtonElement;
  
  if (state.cart_.length === 0) {
    showToast('⚠ EL CARRITO ESTÁ VACÍO');
    return;
  }

  if (btn) { btn.disabled = true; btn.querySelector('span')!.textContent = 'REDIRECCIONANDO...'; }

  try {
    const response = await fetch(`${API_URL}/payment/create-checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: state.cart_.map(i => ({ id: i.id, quantity: i.qty, size: i.size, price: i.price })),
        discountApplied: state.discountApplied
      })
    });
    
    const data = await response.json();
    if (data.error) {
      showToast(`⚠ ${data.error.toUpperCase()}`);
      if (btn) { btn.disabled = false; btn.querySelector('span')!.textContent = 'FINALIZAR COMPRA →'; }
      return;
    }

    if (data.url) {
      window.location.href = data.url;
    } else {
      showToast('⚠ ERROR AL OBTENER LA PASARELA DE PAGO');
      if (btn) { btn.disabled = false; btn.querySelector('span')!.textContent = 'FINALIZAR COMPRA →'; }
    }
  } catch (err) {
    console.error('Checkout redirect error:', err);
    showToast('⚠ ERROR DE CONEXIÓN CON EL SERVIDOR');
    if (btn) { btn.disabled = false; btn.querySelector('span')!.textContent = 'FINALIZAR COMPRA →'; }
  }
}

export async function checkPaymentSuccess() {
  const urlParams = new URLSearchParams(window.location.search);
  const success = urlParams.get('success');
  const orderId = urlParams.get('order_id');
  const cancel = urlParams.get('cancel');

  if (cancel === 'true') {
    showToast('⚠ EL PAGO FUE CANCELADO');
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
    return;
  }

  if (success === 'true' && orderId) {
    state.setCart([]);
    updateCart();

    openCheckoutModal();
    renderChkStep();

    try {
      const response = await fetch(`${API_URL}/orders/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId })
      });

      const data = await response.json();
      if (data.error) {
        showToast(`⚠ ${data.error.toUpperCase()}`);
      } else {
        confirmedOrder = data.order;
        showToast('✓ PAGO CONFIRMADO CON ÉXITO');
        renderChkStep();
      }
    } catch (err) {
      console.error('Error confirming order:', err);
      showToast('⚠ ERROR AL CONFIRMAR COMPRA');
    }

    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  }
}
