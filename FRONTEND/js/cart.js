import { getCart, addToCart, removeFromCart, getCartCount } from './api.js';
import { requireAuth } from './auth.js';

// Agregar producto al carrito
export async function addProductToCart(productId, quantity = 1) {
    const user = await requireAuth();
    if (!user) return false;
    
    const result = await addToCart(productId, quantity);
    if (result.success) {
        updateCartCounter();
        return true;
    }
    return false;
}

// Actualizar contador del carrito
export async function updateCartCounter() {
    const cartCountElement = document.getElementById('cartCount');
    if (cartCountElement) {
        const count = await getCartCount();
        cartCountElement.textContent = count;
    }
}

// Mostrar carrito
export async function displayCart() {
    const cartContainer = document.getElementById('cartContainer');
    if (!cartContainer) return;
    
    const cartItems = await getCart();
    
    if (cartItems.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <h3>Tu carrito está vacío</h3>
                <p>¡Agrega algunos productos!</p>
                <a href="productos.html" class="btn">Ver Productos</a>
            </div>
        `;
        return;
    }
    
    let total = 0;
    const itemsHTML = cartItems.map(item => {
        const subtotal = item.precio_unitario * item.cantidad;
        total += subtotal;
        
        return `
            <div class="cart-item" data-id="${item.id_producto}">
                <div class="cart-item-image">
                    <img src="${item.imagen_url || 'images/default-product.jpg'}" alt="${item.nombre}">
                </div>
                <div class="cart-item-info">
                    <h4>${item.nombre}</h4>
                    <p class="price">$${item.precio_unitario.toFixed(2)} c/u</p>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn minus" data-id="${item.id_producto}">-</button>
                    <input type="number" value="${item.cantidad}" min="1" class="quantity-input">
                    <button class="quantity-btn plus" data-id="${item.id_producto}">+</button>
                </div>
                <div class="cart-item-subtotal">
                    $${subtotal.toFixed(2)}
                </div>
                <div class="cart-item-remove">
                    <button class="remove-btn" data-id="${item.id_producto}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    cartContainer.innerHTML = `
        <div class="cart-items">
            ${itemsHTML}
        </div>
        <div class="cart-summary">
            <div class="summary-row">
                <span>Subtotal:</span>
                <span>$${total.toFixed(2)}</span>
            </div>
            <div class="summary-row">
                <span>Envío:</span>
                <span>$5.00</span>
            </div>
            <div class="summary-row total">
                <span>Total:</span>
                <span>$${(total + 5).toFixed(2)}</span>
            </div>
            <button class="btn btn-large" id="checkoutBtn">Proceder al Pago</button>
        </div>
    `;
    
    // Agregar eventos a los botones
    setupCartEvents();
}

// Configurar eventos del carrito
function setupCartEvents() {
    // Botones de eliminar
    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const productId = btn.dataset.id;
            await removeFromCart(productId);
            await displayCart();
            await updateCartCounter();
        });
    });
    
    // Botones de cantidad
    document.querySelectorAll('.quantity-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            // Aquí se implementaría la actualización de cantidad
        });
    });
}