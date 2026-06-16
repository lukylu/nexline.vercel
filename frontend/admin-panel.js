/* ════════════════════════════════════════════════════════
   ADMIN PANEL JAVASCRIPT - VOID Streetwear
   ════════════════════════════════════════════════════════ */

// Configuración
const API_URL = 'http://localhost:3000/api';
let adminToken = localStorage.getItem('voidAdminToken') || null;

// ════════════════════════════════════════════════════════
// ADMIN LOGIN
// ════════════════════════════════════════════════════════

function openAdminLogin() {
  if (adminToken) {
    openAdminPanel();
    return;
  }
  document.getElementById('adminLoginOverlay').classList.add('open');
  document.getElementById('adminLoginModal').classList.add('open');
}

function closeAdminLogin() {
  document.getElementById('adminLoginOverlay').classList.remove('open');
  document.getElementById('adminLoginModal').classList.remove('open');
  document.getElementById('adminPassword').value = '';
  document.getElementById('adminPasswordErr').classList.remove('show');
}

function submitAdminLogin() {
  const password = document.getElementById('adminPassword').value;

  if (!password) {
    document.getElementById('adminPasswordErr').textContent = 'Contraseña requerida';
    document.getElementById('adminPasswordErr').classList.add('show');
    return;
  }

  fetch(`${API_URL}/auth/login-admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      document.getElementById('adminPasswordErr').textContent = data.error;
      document.getElementById('adminPasswordErr').classList.add('show');
    } else {
      adminToken = data.token;
      localStorage.setItem('voidAdminToken', data.token);
      closeAdminLogin();
      openAdminPanel();
      showToast('✓ ACCESO DE ADMINISTRADOR CONCEDIDO');
    }
  })
  .catch(err => {
    document.getElementById('adminPasswordErr').textContent = 'Error de conexión';
    document.getElementById('adminPasswordErr').classList.add('show');
  });
}

function logoutAdmin() {
  adminToken = null;
  localStorage.removeItem('voidAdminToken');
  closeAdminPanel();
  showToast('✓ SESIÓN DE ADMINISTRADOR CERRADA');
}

// ════════════════════════════════════════════════════════
// ADMIN PANEL
// ════════════════════════════════════════════════════════

function openAdminPanel() {
  if (!adminToken) {
    openAdminLogin();
    return;
  }
  document.getElementById('adminPanelOverlay').classList.add('open');
  document.getElementById('adminPanel').classList.add('open');
  document.body.style.overflow = 'hidden';
  loadDashboard();
}

function closeAdminPanel() {
  document.getElementById('adminPanelOverlay').classList.remove('open');
  document.getElementById('adminPanel').classList.remove('open');
  document.body.style.overflow = '';
}

function switchAdminTab(tab) {
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.admin-content').forEach(c => c.classList.remove('active'));

  document.getElementById(`tab-${tab}`).classList.add('active');
  document.getElementById(`content-${tab}`).classList.add('active');

  if (tab === 'dashboard') loadDashboard();
  if (tab === 'products') loadProducts();
  if (tab === 'orders') loadOrders();
  if (tab === 'users') loadUsers();
}

// ════════════════════════════════════════════════════════
// DASHBOARD
// ════════════════════════════════════════════════════════

function loadDashboard() {
  fetch(`${API_URL}/admin/dashboard`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      if (handleAdminError(data)) return;
      console.error(data.error);
      return;
    }
    const s = data.stats;
    document.getElementById('stat-revenue').textContent = `${s.totalRevenue.toFixed(2)}€`;
    document.getElementById('stat-orders').textContent = s.totalOrders;
    document.getElementById('stat-products').textContent = s.totalProducts;
    document.getElementById('stat-pending').textContent = s.pendingOrders;

    // Renderizar tabla de pedidos recientes
    const recentOrdersContainer = document.getElementById('dash-recent-orders');
    if (recentOrdersContainer) {
      if (!s.recentOrders || s.recentOrders.length === 0) {
        recentOrdersContainer.innerHTML = '<p style="color: var(--muted); text-align: center; padding: 2.5rem; font-size: 10px; font-family: var(--fm); letter-spacing: 0.1em;">NO HAY PEDIDOS RECIENTES</p>';
      } else {
        recentOrdersContainer.innerHTML = `
          <table class="admin-orders-table" style="font-size: 8px;">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              ${s.recentOrders.map(o => `
                <tr>
                  <td>#${(o._id || '').slice(-6).toUpperCase()}</td>
                  <td>${new Date(o.createdAt || new Date()).toLocaleDateString('es-ES')}</td>
                  <td>${o.total.toFixed(2)}€</td>
                  <td><span class="admin-status-badge admin-status-${o.status}">${o.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }
    }

    // Renderizar alertas de stock bajo
    const lowStockContainer = document.getElementById('dash-low-stock');
    if (lowStockContainer) {
      if (!s.lowStockProducts || s.lowStockProducts.length === 0) {
        lowStockContainer.innerHTML = '<p style="color: var(--muted); text-align: center; padding: 1.5rem; font-size: 10px; font-family: var(--fm); letter-spacing: 0.1em;">✓ TODO EL STOCK AL DÍA</p>';
      } else {
        lowStockContainer.innerHTML = s.lowStockProducts.map(p => `
          <div class="low-stock-item">
            <span class="low-stock-name">${p.name.toUpperCase()}</span>
            <span class="low-stock-qty">${p.stock} UDS.</span>
          </div>
        `).join('');
      }
    }

    // Renderizar distribución por categoría
    const categoryDistributionContainer = document.getElementById('dash-categories-distribution');
    if (categoryDistributionContainer) {
      if (!s.productsByCategory || s.productsByCategory.length === 0) {
        categoryDistributionContainer.innerHTML = '<p style="color: var(--muted); text-align: center; padding: 1.5rem; font-size: 10px; font-family: var(--fm); letter-spacing: 0.1em;">SIN DATOS DE CATEGORÍAS</p>';
      } else {
        const totalProds = s.totalProducts || 1;
        categoryDistributionContainer.innerHTML = s.productsByCategory.map((c, index) => {
          const percent = Math.round((c.count / totalProds) * 100);
          const isLime = index % 2 === 1;
          const catName = c._id ? c._id.replace('_', ' ').toUpperCase() : 'GENERAL';
          return `
            <div class="cat-progress-item">
              <div class="cat-progress-meta">
                <span>${catName}</span>
                <span>${c.count} Uds. (${percent}%)</span>
              </div>
              <div class="cat-progress-bar-bg">
                <div class="cat-progress-bar-fill ${isLime ? 'lime' : ''}" style="width: ${percent}%;"></div>
              </div>
            </div>
          `;
        }).join('');
      }
    }
  })
  .catch(err => console.error('Error loading dashboard:', err));
}

// Add icons to stat cards
document.addEventListener('DOMContentLoaded', () => {
  const statCards = document.querySelectorAll('.admin-stat-card');
  if (statCards[0]) statCards[0].insertAdjacentHTML('afterbegin', '<span class="stat-icon">💰</span>');
  if (statCards[1]) statCards[1].insertAdjacentHTML('afterbegin', '<span class="stat-icon">📦</span>');
  if (statCards[2]) statCards[2].insertAdjacentHTML('afterbegin', '<span class="stat-icon">👕</span>');
  if (statCards[3]) statCards[3].insertAdjacentHTML('afterbegin', '<span class="stat-icon">⏳</span>');
});

// ════════════════════════════════════════════════════════
// PRODUCTOS
// ════════════════════════════════════════════════════════

let productsList = [];

function handleAdminError(data) {
  if (data.error && (data.error === 'Token inválido' || data.error.includes('No se proporcionó token'))) {
    showToast('⚠ TU SESIÓN HA EXPIRADO');
    logoutAdmin();
    return true;
  }
  return false;
}

function loadProducts() {
  fetch(`${API_URL}/products`)
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      console.error('Error loading products:', data.error);
      return;
    }
    productsList = data.products || [];
    renderProductsList();
  })
  .catch(err => console.error('Error loading products:', err));
}

function renderProductsList() {
  const container = document.getElementById('adminProductsList');
  if (!container) return;

  container.innerHTML = productsList.map(p => {
    let imgUrl = '';
    // Debug: log product structure
    console.log('Product:', p.name, 'Images:', p.images);

    // Handle multiple image formats from MongoDB
    if (p.images && Array.isArray(p.images) && p.images.length > 0) {
      imgUrl = p.images[0];
    } else if (p.image && typeof p.image === 'string') {
      imgUrl = p.image;
    } else if (p.imageUrl && typeof p.imageUrl === 'string') {
      imgUrl = p.imageUrl;
    } else if (typeof p.images === 'string' && p.images) {
      // Single image stored as string
      imgUrl = p.images;
    }

    console.log('Image URL:', imgUrl);

    const categoryLabel = p.category ? p.category.replace('_', ' ').toUpperCase() : 'GENERAL';
    const stockClass = p.stock > 0 ? 'admin-stock-ok' : 'admin-stock-low';

    // Handle relative local paths from uploads
    let finalImgUrl = imgUrl.trim();
    if (finalImgUrl.startsWith('/')) {
      finalImgUrl = API_URL.replace('/api', '') + finalImgUrl;
    }

    // More robust image handling with proper escaping
    const imgHtml = finalImgUrl ?
      `<img src="${finalImgUrl}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none';this.parentElement.innerHTML='<div style=display:flex;align-items:center;justify-content:center;height:100%;font-size:20px;color:var(--gray3);>👕</div>'">` :
      '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:20px;color:var(--gray3);">👕</div>';

    return `
    <div class="admin-product-item">
      <div class="admin-product-img" style="background: var(--gray2);">
        ${imgHtml}
      </div>
      <div class="admin-product-info">
        <h4>${p.name}</h4>
        <p><span class="category-badge">${categoryLabel}</span><span class="${stockClass}">Stock: ${p.stock}</span></p>
      </div>
      <div class="admin-product-price">${parseFloat(p.price).toFixed(2)}€</div>
      <div class="admin-product-actions">
        <button class="admin-btn admin-btn-edit" onclick="editProduct('${p._id}')">Editar</button>
        <button class="admin-btn admin-btn-delete" onclick="deleteProduct('${p._id}')">Eliminar</button>
      </div>
    </div>
  `}).join('');
}

function showAddProductForm() {
  console.log('Opening add product form...');
  document.getElementById('productFormTitle').textContent = 'Nuevo Producto';
  document.getElementById('productId').value = '';
  document.getElementById('productName').value = '';
  document.getElementById('productDescription').value = '';
  document.getElementById('productPrice').value = '';
  document.getElementById('productCategory').value = 'hoodies';
  document.getElementById('productSection').value = 'all';
  document.getElementById('productStock').value = '';
  document.getElementById('productImages').value = '';
  document.getElementById('productImagesFile').value = '';
  document.getElementById('content-product-form').classList.add('active');
  document.getElementById('content-products').classList.remove('active');
  console.log('Form should be visible now');
}

function editProduct(id) {
  console.log('Edit product called with id:', id);
  const p = productsList.find(x => x._id === id);
  if (!p) {
    console.log('Product not found in list');
    return;
  }
  console.log('Found product:', p.name);

  // Handle multiple image formats
  let imagesValue = '';
  if (p.images && Array.isArray(p.images)) {
    imagesValue = p.images.join(', ');
  } else if (p.image) {
    imagesValue = p.image;
  } else if (p.imageUrl) {
    imagesValue = p.imageUrl;
  }

  document.getElementById('productFormTitle').textContent = 'Editar Producto';
  document.getElementById('productId').value = p._id;
  document.getElementById('productName').value = p.name;
  document.getElementById('productDescription').value = p.description || '';
  document.getElementById('productPrice').value = p.price;
  document.getElementById('productCategory').value = p.category || 'hoodies';
  
  let section = 'all';
  if (p.is_new && p.is_featured) section = 'both';
  else if (p.is_new) section = 'new';
  else if (p.is_featured) section = 'best';
  document.getElementById('productSection').value = section;

  document.getElementById('productStock').value = p.stock || 0;
  document.getElementById('productImages').value = imagesValue;
  document.getElementById('productImagesFile').value = '';
  document.getElementById('content-product-form').classList.add('active');
  document.getElementById('content-products').classList.remove('active');
}

function saveProduct(e) {
  e.preventDefault();

  const id = document.getElementById('productId').value;
  const formData = new FormData();
  formData.append('name', document.getElementById('productName').value);
  formData.append('description', document.getElementById('productDescription').value);
  formData.append('price', document.getElementById('productPrice').value);
  formData.append('category', document.getElementById('productCategory').value);
  formData.append('stock', document.getElementById('productStock').value || 0);
  
  const section = document.getElementById('productSection').value;
  formData.append('is_new', section === 'new' || section === 'both' ? 'true' : 'false');
  formData.append('is_featured', section === 'best' || section === 'both' ? 'true' : 'false');

  formData.append('images', document.getElementById('productImages').value); // existing urls
  formData.append('sizes', JSON.stringify(['XS', 'S', 'M', 'L', 'XL', 'XXL']));

  const files = document.getElementById('productImagesFile').files;
  if (files && files.length > 0) {
    for (let i = 0; i < files.length; i++) {
      formData.append('imagesFile', files[i]);
    }
  }

  const url = id ? `${API_URL}/products/${encodeURIComponent(id)}` : `${API_URL}/products`;
  const method = id ? 'PUT' : 'POST';

  fetch(url, {
    method,
    headers: {
      'Authorization': `Bearer ${adminToken}`
    },
    body: formData
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      showToast('ERROR: ' + data.error);
    } else {
      showToast(id ? '✓ PRODUCTO ACTUALIZADO' : '✓ PRODUCTO CREADO');
      closeProductForm();
      loadProducts();
      if (typeof window.reloadWebProducts === 'function') {
        window.reloadWebProducts();
      }
    }
  })
  .catch(err => {
    showToast('ERROR: ' + err.message);
  });
}

function closeProductForm() {
  document.getElementById('content-product-form').classList.remove('active');
  document.getElementById('content-products').classList.add('active');
}

function deleteProduct(id) {
  if (!confirm('¿Seguro que quieres eliminar este producto?')) return;

  fetch(`${API_URL}/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      if (handleAdminError(data)) return;
      showToast('ERROR: ' + data.error);
    } else {
      showToast('✓ PRODUCTO ELIMINADO');
      loadProducts();
    }
  })
  .catch(err => {
    showToast('ERROR: ' + err.message);
  });
}

// ════════════════════════════════════════════════════════
// PEDIDOS
// ════════════════════════════════════════════════════════

function loadOrders() {
  fetch(`${API_URL}/admin/orders`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      if (handleAdminError(data)) return;
      console.error(data.error);
      return;
    }
    renderOrdersList(data.orders || []);
  })
  .catch(err => console.error('Error loading orders:', err));
}

function renderOrdersList(orders) {
  const container = document.getElementById('adminOrdersList');
  if (!container) return;

  if (!orders || orders.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 4rem 2rem; color: var(--muted);">
        <span style="font-size: 3rem; display: block; margin-bottom: 1rem; opacity: 0.5;">📦</span>
        <p style="font-family: var(--fm); font-size: 12px; letter-spacing: 0.15em; text-transform: uppercase;">No se encuentran pedidos actualmente</p>
        <p style="font-size: 11px; color: var(--gray3); margin-top: 0.5rem;">Los pedidos aparecerán aquí cuando los clientes realicen compras</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="admin-orders-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Fecha</th>
          <th>Total</th>
          <th>Estado</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${orders.map(o => `
          <tr>
            <td>#${(o._id || '').slice(-6).toUpperCase()}</td>
            <td>${new Date(o.createdAt || new Date()).toLocaleDateString('es-ES')}</td>
            <td>${o.total.toFixed(2)}€</td>
            <td><span class="admin-status-badge admin-status-${o.status}">${o.status}</span></td>
            <td>
              <select onchange="updateOrderStatus('${o._id}', this.value)" style="background: var(--gray2); border: 1px solid var(--gray3); color: var(--white); font-family: var(--fm); font-size: 8px; padding: 4px 8px;">
                <option value="">Cambiar estado...</option>
                <option value="confirmed">Confirmado</option>
                <option value="processing">Procesando</option>
                <option value="shipped">Enviado</option>
                <option value="delivered">Entregado</option>
                <option value="cancelled">Cancelado</option>
              </select>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function updateOrderStatus(orderId, status) {
  if (!status) return;

  fetch(`${API_URL}/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({ status })
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      showToast('ERROR: ' + data.error);
    } else {
      showToast('✓ ESTADO ACTUALIZADO');
      loadOrders();
    }
  })
  .catch(err => {
    showToast('ERROR: ' + err.message);
  });
}

// ════════════════════════════════════════════════════════
// USUARIOS
// ════════════════════════════════════════════════════════

let usersList = [];

function loadUsers() {
  fetch(`${API_URL}/admin/users`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      if (handleAdminError(data)) return;
      console.error(data.error);
      return;
    }
    usersList = data.users || [];
    renderUsersList();
  })
  .catch(err => console.error('Error loading users:', err));
}

function renderUsersList() {
  const container = document.getElementById('adminUsersList');
  if (!container) return;

  if (usersList.length === 0) {
    container.innerHTML = '<p style="color: var(--muted); text-align: center; padding: 2rem;">No hay usuarios aún</p>';
    return;
  }

  container.innerHTML = `
    <table class="admin-orders-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Email</th>
          <th>Rol</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${usersList.map(u => `
          <tr>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td><span class="admin-status-badge ${u.role === 'admin' ? 'admin-status-delivered' : 'admin-status-processing'}">${u.role.toUpperCase()}</span></td>
            <td>
              <div class="admin-product-actions">
                <button class="admin-btn admin-btn-edit" onclick="editUser('${u._id}')">Editar</button>
                <button class="admin-btn admin-btn-delete" onclick="deleteUser('${u._id}')">Eliminar</button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function showAddUserForm() {
  console.log('Opening add user form...');
  document.getElementById('userFormTitle').textContent = 'Nuevo Usuario';
  document.getElementById('adminUserId').value = '';
  document.getElementById('adminUserName').value = '';
  document.getElementById('adminUserEmail').value = '';
  document.getElementById('adminUserRole').value = 'user';
  document.getElementById('adminUserPassword').value = '';
  document.getElementById('content-user-form').classList.add('active');
  document.getElementById('content-users').classList.remove('active');
}

function editUser(id) {
  const u = usersList.find(x => x._id === id);
  if (!u) return;

  document.getElementById('userFormTitle').textContent = 'Editar Usuario';
  document.getElementById('adminUserId').value = u._id;
  document.getElementById('adminUserName').value = u.name;
  document.getElementById('adminUserEmail').value = u.email;
  document.getElementById('adminUserRole').value = u.role;
  document.getElementById('adminUserPassword').value = '';
  document.getElementById('content-user-form').classList.add('active');
  document.getElementById('content-users').classList.remove('active');
}

function saveUser(e) {
  e.preventDefault();

  console.log('Saving user...');

  const id = document.getElementById('adminUserId').value;
  const user = {
    name: document.getElementById('adminUserName').value,
    email: document.getElementById('adminUserEmail').value,
    role: document.getElementById('adminUserRole').value
  };

  const password = document.getElementById('adminUserPassword').value;
  if (password) user.password = password;

  console.log('User data:', user);

  const url = id ? `${API_URL}/admin/users/${encodeURIComponent(id)}` : `${API_URL}/admin/users`;
  const method = id ? 'PUT' : 'POST';

  console.log('URL:', url, 'Method:', method);

  fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify(user)
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      showToast('ERROR: ' + data.error);
    } else {
      showToast(id ? '✓ USUARIO ACTUALIZADO' : '✓ USUARIO CREADO');
      closeUserForm();
      loadUsers();
    }
  })
  .catch(err => {
    showToast('ERROR: ' + err.message);
  });
}

function closeUserForm() {
  document.getElementById('content-user-form').classList.remove('active');
  document.getElementById('content-users').classList.add('active');
}

function deleteUser(id) {
  if (!confirm('¿Seguro que quieres eliminar este usuario?')) return;

  fetch(`${API_URL}/admin/users/${id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      showToast('ERROR: ' + data.error);
    } else {
      showToast('✓ USUARIO ELIMINADO');
      loadUsers();
    }
  })
  .catch(err => {
    showToast('ERROR: ' + err.message);
  });
}

// ════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Check if admin is already logged in
  if (localStorage.getItem('voidAdminToken')) {
    adminToken = localStorage.getItem('voidAdminToken');
  }
});

// Expose functions to window for global access
window.openAdminLogin = openAdminLogin;
window.closeAdminLogin = closeAdminLogin;
window.submitAdminLogin = submitAdminLogin;
window.logoutAdmin = logoutAdmin;
window.openAdminPanel = openAdminPanel;
window.closeAdminPanel = closeAdminPanel;
window.switchAdminTab = switchAdminTab;
window.showAddProductForm = showAddProductForm;
window.editProduct = editProduct;
window.saveProduct = saveProduct;
window.closeProductForm = closeProductForm;
window.deleteProduct = deleteProduct;
window.updateOrderStatus = updateOrderStatus;
window.showAddUserForm = showAddUserForm;
window.editUser = editUser;
window.saveUser = saveUser;
window.closeUserForm = closeUserForm;
window.deleteUser = deleteUser;

