/**
 * App.js - Lógica de conexión a la API y manejo del formulario
 * FinTrack Pro - Gestión Financiera Personal
 */

// ============================================
// CONFIGURACIÓN
// ============================================

/**
 * URL de la API de Google Apps Script
 * Debe configurarse con la URL de tu App Web desplegada
 */
const API_URL = "https://script.google.com/macros/s/AKfycbwfuWx33tvywJhQuhORLzhbUJAaGdZh7S_ptgSAi7P--FiKr_CeJtKD-B5cchtQ7ewV/exec";

// ============================================
// ESTADO GLOBAL
// ============================================

/**
 * Almacén global de datos de transacciones
 * Inmutable: no se muta directamente, se crea una nueva referencia
 */
window.appData = {
  transactions: [],
  lastFetch: null,
  isLoading: false,
  error: null
};

// ============================================
// UTILIDADES
// ============================================

/**
 * Formatea un número como moneda
 * @param {number} amount - Monto a formatear
 * @param {string} currency - Código de moneda (default: USD)
 * @returns {string} - Monto formateado
 */
function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Formatea una fecha para mostrarla
 * @param {string|Date} date - Fecha a formatear
 * @returns {string} - Fecha formateada
 */
function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Muestra una notificación toast
 * @param {string} message - Mensaje a mostrar
 * @param {string} type - Tipo de notificación (success, error, warning)
 */
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Auto-eliminar después de 4 segundos
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/**
 * Muestra/oculta el estado de carga
 * @param {boolean} show - Si mostrar u ocultar
 */
function toggleLoading(show) {
  const loadingState = document.getElementById('loadingState');
  if (loadingState) {
    loadingState.classList.toggle('hidden', !show);
  }
  window.appData.isLoading = show;
}

/**
 * Muestra/oculta el estado vacío
 * @param {boolean} show - Si mostrar u ocultar
 */
function toggleEmptyState(show) {
  const emptyState = document.getElementById('emptyState');
  if (emptyState) {
    emptyState.classList.toggle('hidden', !show);
  }
}

/**
 * Muestra el estado del formulario
 * @param {boolean} success - Si fue exitoso
 * @param {string} message - Mensaje a mostrar
 */
function showFormStatus(success, message) {
  const formStatus = document.getElementById('formStatus');
  if (!formStatus) return;

  formStatus.classList.remove('hidden', 'success', 'error');
  formStatus.classList.add(success ? 'success' : 'error');

  const statusMessage = formStatus.querySelector('.status-message');
  if (statusMessage) {
    statusMessage.textContent = message;
  }

  // Auto-ocultar después de 5 segundos
  setTimeout(() => {
    formStatus.classList.add('hidden');
  }, 5000);
}

/**
 * Valida los datos del formulario
 * @param {FormData} formData - Datos del formulario
 * @returns {Object} - Objeto con isValid y errors
 */
function validateForm(formData) {
  const errors = [];

  // Validar tipo
  const tipo = formData.get('tipo');
  if (!tipo || (tipo !== 'Ingreso' && tipo !== 'Gasto')) {
    errors.push('El tipo de transacción es requerido');
  }

  // Validar fecha
  const fecha = formData.get('fecha');
  if (!fecha) {
    errors.push('La fecha es requerida');
  } else {
    const dateObj = new Date(fecha);
    if (isNaN(dateObj.getTime())) {
      errors.push('La fecha no es válida');
    }
  }

  // Validar categoría
  const categoria = formData.get('categoria');
  if (!categoria || categoria.trim() === '') {
    errors.push('La categoría es requerida');
  }

  // Validar monto
  const monto = parseFloat(formData.get('monto'));
  if (isNaN(monto) || monto <= 0) {
    errors.push('El monto debe ser un número positivo');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// ============================================
// API - OPERACIONES HTTP
// ============================================

/**
 * Realiza una petición a la API con manejo de errores
 * @param {string} url - URL de la API
 * @param {Object} options - Opciones de fetch
 * @returns {Promise<Object>} - Respuesta parseada
 */
async function apiRequest(url, options = {}) {
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  };

  try {
    const response = await fetch(url, { ...defaultOptions, ...options });

    // Para Google Apps Script, a veces la respuesta viene como texto
    const contentType = response.headers.get('content-type');
    let data;

    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw: text };
      }
    }

    if (!response.ok) {
      throw new Error(data.error || data.message || `Error HTTP: ${response.status}`);
    }

    return data;

  } catch (error) {
    console.error('Error en petición API:', error);
    throw error;
  }
}

/**
 * Obtiene todas las transacciones de la API
 * @param {Object} filters - Filtros opcionales (fechaDesde, fechaHasta, tipo, categoria)
 * @returns {Promise<Array>} - Array de transacciones
 */
async function fetchTransactions(filters = {}) {
  if (!API_URL) {
    console.warn('API_URL no está configurada');
    return [];
  }

  toggleLoading(true);

  try {
    // Construir URL con parámetros de consulta
    const url = new URL(API_URL);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        url.searchParams.append(key, value);
      }
    });

    const response = await apiRequest(url.toString());

    // Extraer datos de la respuesta
    const transactions = response.data || [];

    // Actualizar estado global de forma inmutable
    window.appData = {
      ...window.appData,
      transactions: [...transactions],
      lastFetch: new Date().toISOString(),
      isLoading: false,
      error: null
    };

    // Actualizar UI
    toggleLoading(false);

    if (transactions.length === 0) {
      toggleEmptyState(true);
    } else {
      toggleEmptyState(false);
    }

    // Disparar evento para que el dashboard se actualice
    window.dispatchEvent(new CustomEvent('dataUpdated', {
      detail: { transactions }
    }));

    return transactions;

  } catch (error) {
    console.error('Error al obtener transacciones:', error);

    // Actualizar estado con error
    window.appData = {
      ...window.appData,
      transactions: [],
      lastFetch: null,
      isLoading: false,
      error: error.message
    };

    toggleLoading(false);
    toggleEmptyState(true);

    showToast(`Error al cargar datos: ${error.message}`, 'error');

    return [];
  }
}

/**
 * Crea una nueva transacción
 * @param {Object} transactionData - Datos de la transacción
 * @returns {Promise<Object>} - Transacción creada
 */
async function createTransaction(transactionData) {
  if (!API_URL) {
    throw new Error('API_URL no está configurada');
  }

  try {
    const response = await apiRequest(API_URL, {
      method: 'POST',
      body: JSON.stringify(transactionData)
    });

    if (response.success) {
      showToast('Transacción guardada exitosamente', 'success');

      // Recargar datos para mantener sincronización
      await fetchTransactions();

      return response.data;
    } else {
      throw new Error(response.message || 'Error al crear transacción');
    }

  } catch (error) {
    console.error('Error al crear transacción:', error);
    showToast(`Error al guardar: ${error.message}`, 'error');
    throw error;
  }
}

// ============================================
// MANEJO DEL FORMULARIO
// ============================================

/**
 * Inicializa el formulario de transacciones
 */
function initTransactionForm() {
  const form = document.getElementById('transactionForm');
  if (!form) return;

  // Establecer fecha actual por defecto
  const fechaInput = document.getElementById('fecha');
  if (fechaInput && !fechaInput.value) {
    const today = new Date().toISOString().split('T')[0];
    fechaInput.value = today;
  }

  // Manejar submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Deshabilitar botón durante el envío
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg class="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="32">
          <animate attributeName="stroke-dashoffset" to="0" dur="1s" repeatCount="indefinite"/>
        </circle>
      </svg>
      <span>Guardando...</span>
    `;

    try {
      // Recopilar datos del formulario
      const formData = new FormData(form);

      // Validar
      const validation = validateForm(formData);
      if (!validation.isValid) {
        showFormStatus(false, validation.errors.join(', '));
        return;
      }

      // Construir objeto de transacción
      const transactionData = {
        tipo: formData.get('tipo'),
        fecha: formData.get('fecha'),
        categoria: formData.get('categoria'),
        subcategoria: formData.get('subcategoria') || '',
        monto: parseFloat(formData.get('monto')),
        descripcion: formData.get('descripcion') || ''
      };

      // Enviar a la API
      await createTransaction(transactionData);

      // Limpiar formulario
      form.reset();

      // Restaurar fecha actual
      if (fechaInput) {
        const today = new Date().toISOString().split('T')[0];
        fechaInput.value = today;
      }

      showFormStatus(true, 'Transacción registrada correctamente');

    } catch (error) {
      showFormStatus(false, error.message);
    } finally {
      // Restaurar botón
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });

  // Manejar reset
  form.addEventListener('reset', () => {
    // Restaurar fecha actual después de reset
    setTimeout(() => {
      if (fechaInput) {
        const today = new Date().toISOString().split('T')[0];
        fechaInput.value = today;
      }
    }, 0);
  });
}

// ============================================
// INICIALIZACIÓN
// ============================================

/**
 * Inicializa la aplicación
 */
function initApp() {
  console.log('Iniciando FinTrack Pro...');

  // Verificar configuración
  if (!API_URL) {
    console.warn('⚠️ API_URL no está configurada');
    showToast('Configura la API_URL en app.js', 'warning');
    toggleEmptyState(true);
  }

  // Inicializar formulario
  initTransactionForm();

  // Botón de carga manual
  const loadDataBtn = document.getElementById('loadDataBtn');
  if (loadDataBtn) {
    loadDataBtn.addEventListener('click', () => {
      fetchTransactions();
    });
  }

  // Cargar datos iniciales si hay API_URL
  if (API_URL) {
    fetchTransactions();
  }

  console.log('✅ FinTrack Pro inicializado');
}

// ============================================
// EVENTOS GLOBALES
// ============================================

// Escuchar cambios de tema para actualizar gráficos
window.addEventListener('themechange', (e) => {
  // Disparar evento para que el dashboard actualice colores
  window.dispatchEvent(new CustomEvent('chartThemeChanged', {
    detail: { theme: e.detail.theme, mode: e.detail.mode }
  }));
});

// ============================================
// EXPORTAR FUNCIONES PARA USO EXTERNO
// ============================================

// Hacer funciones disponibles globalmente
window.FinTrack = {
  fetchTransactions,
  createTransaction,
  formatCurrency,
  formatDate,
  showToast,
  getTransactions: () => window.appData.transactions,
  isLoading: () => window.appData.isLoading
};

// Inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
