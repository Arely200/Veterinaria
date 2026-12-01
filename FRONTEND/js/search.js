// Funciones de búsqueda
import { searchProducts } from './api.js';

// Inicializar búsqueda avanzada
export function initializeAdvancedSearch() {
    const searchForm = document.getElementById('advancedSearchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', handleAdvancedSearch);
    }
    
    // Autocompletar búsqueda
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        initializeAutocomplete(searchInput);
    }
}

// Manejar búsqueda avanzada
async function handleAdvancedSearch(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const searchParams = {
        query: formData.get('query') || '',
        category: formData.get('category') || '',
        minPrice: formData.get('minPrice') || '',
        maxPrice: formData.get('maxPrice') || '',
        sortBy: formData.get('sortBy') || 'relevance'
    };
    
    // Validar precios
    if (searchParams.minPrice && searchParams.maxPrice) {
        if (parseFloat(searchParams.minPrice) > parseFloat(searchParams.maxPrice)) {
            showNotification('El precio mínimo no puede ser mayor al máximo', 'error');
            return;
        }
    }
    
    // Realizar búsqueda
    await performAdvancedSearch(searchParams);
}

// Realizar búsqueda avanzada
async function performAdvancedSearch(params) {
    try {
        showLoading('Buscando productos...');
        
        let results = await searchProducts(params.query);
        
        // Filtrar por categoría si se especifica
        if (params.category) {
            results = results.filter(product => 
                product.categoria_nombre?.toLowerCase().includes(params.category.toLowerCase())
            );
        }
        
        // Filtrar por precio si se especifica
        if (params.minPrice) {
            const min = parseFloat(params.minPrice);
            results = results.filter(product => product.precio >= min);
        }
        
        if (params.maxPrice) {
            const max = parseFloat(params.maxPrice);
            results = results.filter(product => product.precio <= max);
        }
        
        // Ordenar resultados
        results = sortResults(results, params.sortBy);
        
        // Mostrar resultados
        displaySearchResults(results, params);
        
        // Guardar búsqueda en historial
        saveSearchToHistory(params);
        
    } catch (error) {
        console.error('Error en búsqueda avanzada:', error);
        showNotification('Error al realizar la búsqueda', 'error');
    } finally {
        hideLoading();
    }
}

// Ordenar resultados
function sortResults(results, sortBy) {
    switch (sortBy) {
        case 'price-asc':
            return [...results].sort((a, b) => a.precio - b.precio);
        case 'price-desc':
            return [...results].sort((a, b) => b.precio - a.precio);
        case 'name-asc':
            return [...results].sort((a, b) => a.nombre.localeCompare(b.nombre));
        case 'name-desc':
            return [...results].sort((a, b) => b.nombre.localeCompare(a.nombre));
        case 'discount':
            return [...results].sort((a, b) => (b.descuento || 0) - (a.descuento || 0));
        default: // relevance
            return results;
    }
}

// Mostrar resultados de búsqueda
function displaySearchResults(results, params) {
    const resultsContainer = document.getElementById('searchResults');
    if (!resultsContainer) return;
    
    if (results.length === 0) {
        resultsContainer.innerHTML = `
            <div class="no-results">
                <i class="fas fa-search"></i>
                <h3>No se encontraron resultados</h3>
                <p>Intenta con otros términos de búsqueda o ajusta los filtros.</p>
            </div>
        `;
        return;
    }
    
    // Mostrar información de búsqueda
    const searchInfo = document.createElement('div');
    searchInfo.className = 'search-info';
    searchInfo.innerHTML = `
        <p>Se encontraron ${results.length} resultado${results.length !== 1 ? 's' : ''} 
        ${params.query ? `para "${params.query}"` : ''}</p>
    `;
    resultsContainer.innerHTML = '';
    resultsContainer.appendChild(searchInfo);
    
    // Crear grid de resultados
    const grid = document.createElement('div');
    grid.className = 'results-grid';
    
    results.forEach(product => {
        const productCard = createProductCard(product);
        grid.appendChild(productCard);
    });
    
    resultsContainer.appendChild(grid);
}

// Crear tarjeta de producto para resultados
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'result-card';
    
    const hasDiscount = product.descuento > 0;
    const discountPrice = hasDiscount ? 
        product.precio * (1 - product.descuento / 100) : product.precio;
    
    card.innerHTML = `
        <div class="result-card-image">
            <img src="${product.imagen_url || 'images/default-product.jpg'}" 
                 alt="${product.nombre}">
            ${hasDiscount ? 
                `<div class="discount-badge">${product.descuento}% OFF</div>` : ''}
        </div>
        <div class="result-card-info">
            <span class="product-category">${product.categoria_nombre || 'Producto'}</span>
            <h3>${product.nombre}</h3>
            <p class="product-description">${product.descripcion?.substring(0, 100) || ''}...</p>
            <div class="product-prices">
                <span class="current-price">$${discountPrice.toFixed(2)}</span>
                ${hasDiscount ? 
                    `<span class="original-price">$${product.precio.toFixed(2)}</span>` : ''}
            </div>
            <div class="result-card-actions">
                <button class="btn btn-sm add-to-cart" data-id="${product.id_producto}">
                    <i class="fas fa-cart-plus"></i> Agregar
                </button>
                <button class="btn btn-sm btn-outline view-details" data-id="${product.id_producto}">
                    <i class="fas fa-eye"></i> Ver
                </button>
            </div>
        </div>
    `;
    
    return card;
}

// Autocompletar búsqueda
function initializeAutocomplete(input) {
    let timeoutId;
    
    input.addEventListener('input', function() {
        clearTimeout(timeoutId);
        
        const query = this.value.trim();
        if (query.length < 2) {
            hideAutocomplete();
            return;
        }
        
        timeoutId = setTimeout(async () => {
            const suggestions = await getSearchSuggestions(query);
            showAutocomplete(suggestions, input);
        }, 300);
    });
    
    // Ocultar autocomplete al hacer clic fuera
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.autocomplete-container')) {
            hideAutocomplete();
        }
    });
}

// Obtener sugerencias de búsqueda
async function getSearchSuggestions(query) {
    try {
        const history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
        const historyMatches = history.filter(item => 
            item.toLowerCase().includes(query.toLowerCase())
        ).slice(0, 3);
        
        // También podrías hacer una petición a la API para sugerencias
        return [...new Set(historyMatches)];
    } catch (error) {
        console.error('Error obteniendo sugerencias:', error);
        return [];
    }
}

// Mostrar autocomplete
function showAutocomplete(suggestions, input) {
    // Remover autocomplete anterior
    hideAutocomplete();
    
    if (suggestions.length === 0) return;
    
    const container = document.createElement('div');
    container.className = 'autocomplete-container';
    container.style.cssText = `
        position: absolute;
        background: white;
        border: 1px solid #ddd;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        z-index: 1000;
        width: ${input.offsetWidth}px;
        max-height: 200px;
        overflow-y: auto;
    `;
    
    suggestions.forEach(suggestion => {
        const item = document.createElement('div');
        item.className = 'autocomplete-item';
        item.textContent = suggestion;
        item.style.cssText = `
            padding: 10px 15px;
            cursor: pointer;
            transition: background 0.2s;
        `;
        
        item.addEventListener('mouseenter', () => {
            item.style.background = '#f8f9fa';
        });
        
        item.addEventListener('mouseleave', () => {
            item.style.background = '';
        });
        
        item.addEventListener('click', () => {
            input.value = suggestion;
            hideAutocomplete();
            performSearch();
        });
        
        container.appendChild(item);
    });
    
    // Posicionar debajo del input
    const rect = input.getBoundingClientRect();
    container.style.top = `${rect.bottom + window.scrollY}px`;
    container.style.left = `${rect.left + window.scrollX}px`;
    
    document.body.appendChild(container);
}

// Ocultar autocomplete
function hideAutocomplete() {
    const existing = document.querySelector('.autocomplete-container');
    if (existing) {
        existing.remove();
    }
}

// Guardar búsqueda en historial
function saveSearchToHistory(params) {
    let history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    
    const searchString = [
        params.query,
        params.category ? `Categoría: ${params.category}` : '',
        params.minPrice ? `Desde: $${params.minPrice}` : '',
        params.maxPrice ? `Hasta: $${params.maxPrice}` : ''
    ].filter(Boolean).join(' | ');
    
    if (searchString) {
        history.unshift(searchString);
        history = [...new Set(history)].slice(0, 10);
        localStorage.setItem('searchHistory', JSON.stringify(history));
    }
}

// Mostrar historial de búsqueda
export function showSearchHistory() {
    const history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    
    if (history.length === 0) {
        return `<p class="no-history">No hay búsquedas recientes</p>`;
    }
    
    return `
        <div class="search-history">
            <h4>Búsquedas recientes</h4>
            <ul>
                ${history.map(item => `
                    <li>
                        <a href="#" class="history-item">${item}</a>
                        <button class="btn-icon delete-history" title="Eliminar">
                            <i class="fas fa-times"></i>
                        </button>
                    </li>
                `).join('')}
            </ul>
        </div>
    `;
}

// Funciones de ayuda para UI
function showLoading(message = 'Cargando...') {
    // Implementar spinner o mensaje de carga
}

function hideLoading() {
    // Ocultar spinner o mensaje de carga
}