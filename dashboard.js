/**
 * Dashboard.js - Motor de visualización y análisis de datos
 * FinTrack Pro - Gestión Financiera Personal
 */

// ============================================
// CONFIGURACIÓN Y ESTADO
// ============================================

/**
 * Estado local del dashboard
 */
const dashboardState = {
  charts: {
    evolution: null,
    category: null,
    comparison: null
  },
  filters: {
    fechaDesde: null,
    fechaHasta: null,
    tipo: null,
    categorias: []
  },
  kpiVisible: true
};

// ============================================
// UTILIDADES DE FILTRADO (INMUTABLES)
// ============================================

/**
 * Filtra transacciones sin mutar el array original
 * @param {Array} transactions - Array original de transacciones
 * @param {Object} filters - Filtros a aplicar
 * @returns {Array} - Nuevo array filtrado
 */
function filterTransactions(transactions, filters) {
  // Crear copia del array para no mutar el original
  let filtered = [...transactions];

  // Filtrar por fecha desde
  if (filters.fechaDesde) {
    const desde = new Date(filters.fechaDesde);
    filtered = filtered.filter(t => {
      const fecha = new Date(t.fecha);
      return fecha >= desde;
    });
  }

  // Filtrar por fecha hasta
  if (filters.fechaHasta) {
    const hasta = new Date(filters.fechaHasta);
    filtered = filtered.filter(t => {
      const fecha = new Date(t.fecha);
      return fecha <= hasta;
    });
  }

  // Filtrar por tipo
  if (filters.tipo) {
    const tipoLower = filters.tipo.toLowerCase();
    filtered = filtered.filter(t => t.tipo.toLowerCase() === tipoLower);
  }

  // Filtrar por categorías (si hay seleccionadas)
  if (filters.categorias && filters.categorias.length > 0) {
    filtered = filtered.filter(t =>
      filters.categorias.includes(t.categoria)
    );
  }

  return filtered;
}

/**
 * Agrupa transacciones por una clave específica
 * @param {Array} transactions - Transacciones a agrupar
 * @param {string} key - Clave de agrupación
 * @returns {Object} - Objeto agrupado
 */
function groupBy(transactions, key) {
  return transactions.reduce((acc, t) => {
    const value = t[key] || 'Sin categoría';
    if (!acc[value]) {
      acc[value] = [];
    }
    acc[value].push(t);
    return acc;
  }, {});
}

/**
 * Ordena transacciones por fecha
 * @param {Array} transactions - Transacciones a ordenar
 * @param {string} order - 'asc' o 'desc'
 * @returns {Array} - Array ordenado
 */
function sortByDate(transactions, order = 'asc') {
  return [...transactions].sort((a, b) => {
    const dateA = new Date(a.fecha);
    const dateB = new Date(b.fecha);
    return order === 'asc' ? dateA - dateB : dateB - dateA;
  });
}

// ============================================
// CÁLCULO DE KPIS
// ============================================

/**
 * Calcula los KPIs del dashboard
 * @param {Array} transactions - Transacciones filtradas
 * @returns {Object} - Objeto con los KPIs calculados
 */
function calculateKPIs(transactions) {
  if (transactions.length === 0) {
    return {
      balance: 0,
      dailyAverage: 0,
      topCategory: '-',
      maxExpense: 0
    };
  }

  // Separar ingresos y gastos
  const ingresos = transactions
    .filter(t => t.tipo.toLowerCase() === 'ingreso')
    .map(t => parseFloat(t.monto));

  const gastos = transactions
    .filter(t => t.tipo.toLowerCase() === 'gasto')
    .map(t => parseFloat(t.monto));

  // Calcular balance
  const totalIngresos = ingresos.reduce((sum, m) => sum + m, 0);
  const totalGastos = gastos.reduce((sum, m) => sum + m, 0);
  const balance = totalIngresos - totalGastos;

  // Calcular promedio diario
  const fechasUnicas = new Set(transactions.map(t => t.fecha));
  const dias = fechasUnicas.size || 1;
  const dailyAverage = totalGastos / dias;

  // Encontrar categoría con mayor gasto
  const gastosPorCategoria = {};
  gastos.forEach(monto => {
    const cat = monto.categoria || 'Sin categoría';
    gastosPorCategoria[cat] = (gastosPorCategoria[cat] || 0) + parseFloat(monto.monto);
  });

  let topCategory = '-';
  let maxCategoryAmount = 0;
  Object.entries(gastosPorCategoria).forEach(([cat, amount]) => {
    if (amount > maxCategoryAmount) {
      maxCategoryAmount = amount;
      topCategory = cat;
    }
  });

  // Encontrar gasto máximo individual
  const maxExpense = gastos.length > 0 ? Math.max(...gastos.map(g => parseFloat(g.monto))) : 0;

  return {
    balance,
    dailyAverage,
    topCategory,
    maxExpense
  };
}

/**
 * Renderiza los KPIs en el DOM
 * @param {Object} kpis - Objeto con los KPIs calculados
 */
function renderKPIs(kpis) {
  const kpiBalance = document.getElementById('kpiBalance');
  const kpiDailyAvg = document.getElementById('kpiDailyAvg');
  const kpiTopCategory = document.getElementById('kpiTopCategory');
  const kpiMaxExpense = document.getElementById('kpiMaxExpense');

  if (kpiBalance) {
    kpiBalance.textContent = window.FinTrack?.formatCurrency(kpis.balance) || `$${kpis.balance.toFixed(2)}`;
    kpiBalance.style.color = kpis.balance >= 0 ? 'var(--color-success)' : 'var(--color-danger)';
  }

  if (kpiDailyAvg) {
    kpiDailyAvg.textContent = window.FinTrack?.formatCurrency(kpis.dailyAverage) || `$${kpis.dailyAverage.toFixed(2)}`;
  }

  if (kpiTopCategory) {
    kpiTopCategory.textContent = kpis.topCategory;
  }

  if (kpiMaxExpense) {
    kpiMaxExpense.textContent = window.FinTrack?.formatCurrency(kpis.maxExpense) || `$${kpis.maxExpense.toFixed(2)}`;
  }
}

// ============================================
// CONFIGURACIÓN DE CHART.JS
// ============================================

/**
 * Obtiene la configuración de colores para Chart.js basada en el tema actual
 * @returns {Object} - Configuración de colores
 */
function getChartColors() {
  if (window.themeEngine) {
    return window.themeEngine.getChartColors();
  }

  // Fallback si themeEngine no está disponible
  return {
    primary: '#2563eb',
    secondary: '#64748b',
    success: '#10b981',
    danger: '#ef4444',
    warning: '#f59e0b',
    grid: '#e2e8f0',
    text: '#1e293b',
    background: '#ffffff'
  };
}

/**
 * Obtiene una paleta de colores para los gráficos
 * @returns {Array} - Array de colores
 */
function getChartPalette() {
  if (window.themeEngine) {
    return window.themeEngine.getChartPalette();
  }

  // Fallback
  return [
    '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#06b6d4', '#ec4899', '#84cc16', '#6366f1', '#14b8a6'
  ];
}

/**
 * Configuración base para todos los gráficos
 * @returns {Object} - Configuración base
 */
function getBaseChartConfig() {
  const colors = getChartColors();

  return {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        labels: {
          color: colors.text,
          font: {
            size: 12,
            family: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
          },
          padding: 15
        }
      },
      tooltip: {
        backgroundColor: colors.background,
        titleColor: colors.text,
        bodyColor: colors.text,
        borderColor: colors.border,
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: function(context) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed.y !== undefined) {
              label += window.FinTrack?.formatCurrency(context.parsed.y) || `$${context.parsed.y.toFixed(2)}`;
            } else if (context.parsed !== undefined) {
              label += window.FinTrack?.formatCurrency(context.parsed) || `$${context.parsed.toFixed(2)}`;
            }
            return label;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: colors.grid,
          drawBorder: false
        },
        ticks: {
          color: colors.text,
          font: {
            size: 11
          }
        }
      },
      y: {
        grid: {
          color: colors.grid,
          drawBorder: false
        },
        ticks: {
          color: colors.text,
          font: {
            size: 11
          },
          callback: function(value) {
            return window.FinTrack?.formatCurrency(value) || `$${value}`;
          }
        }
      }
    }
  };
}

// ============================================
// GRÁFICOS
// ============================================

/**
 * Crea o actualiza el gráfico de evolución temporal
 * @param {Array} transactions - Transacciones a graficar
 * @param {string} type - Tipo de gráfico (line, bar)
 */
function renderEvolutionChart(transactions, type = 'line') {
  const canvas = document.getElementById('evolutionChart');
  if (!canvas) return;

  // Destruir gráfico existente
  if (dashboardState.charts.evolution) {
    dashboardState.charts.evolution.destroy();
  }

  // Agrupar por fecha
  const grouped = groupBy(transactions, 'fecha');
  const fechas = Object.keys(grouped).sort();

  // Calcular balance acumulado por fecha
  let balanceAcumulado = 0;
  const balances = fechas.map(fecha => {
    const transaccionesFecha = grouped[fecha];
    transaccionesFecha.forEach(t => {
      const monto = parseFloat(t.monto);
      if (t.tipo.toLowerCase() === 'ingreso') {
        balanceAcumulado += monto;
      } else {
        balanceAcumulado -= monto;
      }
    });
    return balanceAcumulado;
  });

  const colors = getChartColors();
  const config = getBaseChartConfig();

  dashboardState.charts.evolution = new Chart(canvas, {
    type: type,
    data: {
      labels: fechas.map(f => window.FinTrack?.formatDate(f) || f),
      datasets: [{
        label: 'Balance Acumulado',
        data: balances,
        borderColor: colors.primary,
        backgroundColor: type === 'line' ? colors.primary + '20' : colors.primary + '80',
        borderWidth: 2,
        fill: type === 'line',
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6
      }]
    },
    options: {
      ...config,
      plugins: {
        ...config.plugins,
        title: {
          display: true,
          text: 'Evolución del Balance',
          color: colors.text,
          font: {
            size: 14,
            weight: '600'
          }
        }
      }
    }
  });
}

/**
 * Crea o actualiza el gráfico de distribución por categorías
 * @param {Array} transactions - Transacciones a graficar
 * @param {string} type - Tipo de gráfico (doughnut, pie, polarArea)
 */
function renderCategoryChart(transactions, type = 'doughnut') {
  const canvas = document.getElementById('categoryChart');
  if (!canvas) return;

  // Destruir gráfico existente
  if (dashboardState.charts.category) {
    dashboardState.charts.category.destroy();
  }

  // Agrupar por categoría (solo gastos)
  const gastos = transactions.filter(t => t.tipo.toLowerCase() === 'gasto');
  const grouped = groupBy(gastos, 'categoria');

  const categorias = Object.keys(grouped);
  const montos = categorias.map(cat =>
    grouped[cat].reduce((sum, t) => sum + parseFloat(t.monto), 0)
  );

  const palette = getChartPalette();
  const colors = getChartColors();

  dashboardState.charts.category = new Chart(canvas, {
    type: type,
    data: {
      labels: categorias,
      datasets: [{
        data: montos,
        backgroundColor: palette.slice(0, categorias.length),
        borderColor: colors.background,
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: colors.text,
            font: {
              size: 11
            },
            padding: 10,
            usePointStyle: true
          }
        },
        tooltip: {
          backgroundColor: colors.background,
          titleColor: colors.text,
          bodyColor: colors.text,
          borderColor: colors.border,
          borderWidth: 1,
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: function(context) {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const value = context.parsed;
              const percentage = ((value / total) * 100).toFixed(1);
              return `${context.label}: ${window.FinTrack?.formatCurrency(value) || `$${value.toFixed(2)}`} (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

/**
 * Crea o actualiza el gráfico comparativo de ingresos vs egresos
 * @param {Array} transactions - Transacciones a graficar
 * @param {string} type - Tipo de gráfico (bar, line)
 */
function renderComparisonChart(transactions, type = 'bar') {
  const canvas = document.getElementById('comparisonChart');
  if (!canvas) return;

  // Destruir gráfico existente
  if (dashboardState.charts.comparison) {
    dashboardState.charts.comparison.destroy();
  }

  // Agrupar por fecha
  const grouped = groupBy(transactions, 'fecha');
  const fechas = Object.keys(grouped).sort();

  // Calcular ingresos y gastos por fecha
  const ingresos = fechas.map(fecha =>
    grouped[fecha]
      .filter(t => t.tipo.toLowerCase() === 'ingreso')
      .reduce((sum, t) => sum + parseFloat(t.monto), 0)
  );

  const gastos = fechas.map(fecha =>
    grouped[fecha]
      .filter(t => t.tipo.toLowerCase() === 'gasto')
      .reduce((sum, t) => sum + parseFloat(t.monto), 0)
  );

  const colors = getChartColors();
  const config = getBaseChartConfig();

  dashboardState.charts.comparison = new Chart(canvas, {
    type: type,
    data: {
      labels: fechas.map(f => window.FinTrack?.formatDate(f) || f),
      datasets: [
        {
          label: 'Ingresos',
          data: ingresos,
          backgroundColor: colors.success + '80',
          borderColor: colors.success,
          borderWidth: 2,
          borderRadius: 4
        },
        {
          label: 'Gastos',
          data: gastos,
          backgroundColor: colors.danger + '80',
          borderColor: colors.danger,
          borderWidth: 2,
          borderRadius: 4
        }
      ]
    },
    options: {
      ...config,
      plugins: {
        ...config.plugins,
        title: {
          display: true,
          text: 'Ingresos vs Gastos',
          color: colors.text,
          font: {
            size: 14,
            weight: '600'
          }
        }
      },
      scales: {
        ...config.scales,
        x: {
          ...config.scales.x,
          stacked: type === 'bar'
        },
        y: {
          ...config.scales.y,
          stacked: type === 'bar'
        }
      }
    }
  });
}

/**
 * Renderiza todos los gráficos
 * @param {Array} transactions - Transacciones a graficar
 * @param {Object} chartTypes - Tipos de gráfico para cada uno
 */
function renderAllCharts(transactions, chartTypes = {}) {
  const evolutionType = chartTypes.evolution || 'line';
  const categoryType = chartTypes.category || 'doughnut';
  const comparisonType = chartTypes.comparison || 'bar';

  renderEvolutionChart(transactions, evolutionType);
  renderCategoryChart(transactions, categoryType);
  renderComparisonChart(transactions, comparisonType);
}

/**
 * Actualiza todos los gráficos con los colores del tema actual
 */
function updateChartColors() {
  const transactions = window.appData?.transactions || [];

  if (transactions.length === 0) return;

  // Obtener tipos actuales de los selects
  const evolutionSelect = document.querySelector('[data-chart="evolution"]');
  const categorySelect = document.querySelector('[data-chart="category"]');
  const comparisonSelect = document.querySelector('[data-chart="comparison"]');

  const chartTypes = {
    evolution: evolutionSelect?.value || 'line',
    category: categorySelect?.value || 'doughnut',
    comparison: comparisonSelect?.value || 'bar'
  };

  renderAllCharts(transactions, chartTypes);
}

// ============================================
// MANEJO DE FILTROS
// ============================================

/**
 * Obtiene los valores actuales de los filtros
 * @returns {Object} - Objeto con los filtros actuales
 */
function getCurrentFilters() {
  const fechaDesde = document.getElementById('fechaDesde')?.value || null;
  const fechaHasta = document.getElementById('fechaHasta')?.value || null;
  const tipo = document.getElementById('filtroTipo')?.value || null;

  // Obtener categorías seleccionadas
  const categorias = [];
  document.querySelectorAll('.category-checkbox input:checked').forEach(checkbox => {
    categorias.push(checkbox.value);
  });

  return {
    fechaDesde,
    fechaHasta,
    tipo,
    categorias
  };
}

/**
 * Aplica los filtros y actualiza el dashboard
 */
function applyFilters() {
  const transactions = window.appData?.transactions || [];
  const filters = getCurrentFilters();

  // Actualizar estado de filtros
  dashboardState.filters = filters;

  // Filtrar transacciones (inmutable)
  const filtered = filterTransactions(transactions, filters);

  // Calcular y renderizar KPIs
  const kpis = calculateKPIs(filtered);
  renderKPIs(kpis);

  // Renderizar gráficos
  const chartTypes = {
    evolution: document.querySelector('[data-chart="evolution"]')?.value || 'line',
    category: document.querySelector('[data-chart="category"]')?.value || 'doughnut',
    comparison: document.querySelector('[data-chart="comparison"]')?.value || 'bar'
  };

  renderAllCharts(filtered, chartTypes);
}

/**
 * Resetea todos los filtros
 */
function resetFilters() {
  // Limpiar inputs
  const fechaDesde = document.getElementById('fechaDesde');
  const fechaHasta = document.getElementById('fechaHasta');
  const filtroTipo = document.getElementById('filtroTipo');

  if (fechaDesde) fechaDesde.value = '';
  if (fechaHasta) fechaHasta.value = '';
  if (filtroTipo) filtroTipo.value = '';

  // Desmarcar todos los checkboxes
  document.querySelectorAll('.category-checkbox input').forEach(checkbox => {
    checkbox.checked = false;
  });

  // Aplicar filtros vacíos
  applyFilters();
}

/**
 * Genera los checkboxes de categorías dinámicamente
 * @param {Array} transactions - Transacciones para extraer categorías
 */
function generateCategoryCheckboxes(transactions) {
  const container = document.getElementById('categoriesCheckboxes');
  if (!container) return;

  // Extraer categorías únicas
  const categorias = [...new Set(transactions.map(t => t.categoria))].sort();

  // Limpiar container
  container.innerHTML = '';

  // Crear checkboxes
  categorias.forEach(categoria => {
    const label = document.createElement('label');
    label.className = 'category-checkbox';
    label.innerHTML = `
      <input type="checkbox" value="${categoria}">
      <span>${categoria}</span>
    `;
    container.appendChild(label);
  });
}

// ============================================
// MANEJO DE EVENTOS
// ============================================

/**
 * Inicializa los event listeners del dashboard
 */
function initDashboardEvents() {
  // Escuchar actualización de datos
  window.addEventListener('dataUpdated', (e) => {
    const transactions = e.detail.transactions || [];

    // Generar checkboxes de categorías
    generateCategoryCheckboxes(transactions);

    // Aplicar filtros actuales
    applyFilters();
  });

  // Escuchar cambios de tema
  window.addEventListener('chartThemeChanged', () => {
    updateChartColors();
  });

  // Botón aplicar filtros
  const applyFiltersBtn = document.getElementById('applyFilters');
  if (applyFiltersBtn) {
    applyFiltersBtn.addEventListener('click', applyFilters);
  }

  // Botón resetear filtros
  const resetFiltersBtn = document.getElementById('resetFilters');
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', resetFilters);
  }

  // Selects de tipo de gráfico
  document.querySelectorAll('.chart-type-select').forEach(select => {
    select.addEventListener('change', (e) => {
      const chartName = e.target.getAttribute('data-chart');
      const chartType = e.target.value;

      const transactions = window.appData?.transactions || [];
      const filters = getCurrentFilters();
      const filtered = filterTransactions(transactions, filters);

      switch (chartName) {
        case 'evolution':
          renderEvolutionChart(filtered, chartType);
          break;
        case 'category':
          renderCategoryChart(filtered, chartType);
          break;
        case 'comparison':
          renderComparisonChart(filtered, chartType);
          break;
      }
    });
  });

  // Toggle de filtros
  const toggleFiltersBtn = document.getElementById('toggleFilters');
  if (toggleFiltersBtn) {
    toggleFiltersBtn.addEventListener('click', () => {
      const filtersBody = document.querySelector('.filters-body');
      if (filtersBody) {
        filtersBody.classList.toggle('collapsed');
      }
    });
  }

  // Toggle de KPIs
  const toggleKPIsBtn = document.getElementById('toggleKPIs');
  if (toggleKPIsBtn) {
    toggleKPIsBtn.addEventListener('click', () => {
      const kpiCards = document.getElementById('kpiCards');
      if (kpiCards) {
        kpiCards.classList.toggle('hidden');
        dashboardState.kpiVisible = !dashboardState.kpiVisible;
      }
    });
  }

  // Cambio de pestaña
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-tab');

      // Si cambiamos a dashboard y hay datos, actualizar
      if (tabName === 'dashboard' && window.appData?.transactions?.length > 0) {
        setTimeout(() => {
          applyFilters();
        }, 100);
      }
    });
  });
}

// ============================================
// INICIALIZACIÓN
// ============================================

/**
 * Inicializa el dashboard
 */
function initDashboard() {
  console.log('Iniciando Dashboard...');

  // Inicializar event listeners
  initDashboardEvents();

  // Si ya hay datos cargados, actualizar el dashboard
  if (window.appData?.transactions?.length > 0) {
    generateCategoryCheckboxes(window.appData.transactions);
    applyFilters();
  }

  console.log('✅ Dashboard inicializado');
}

// ============================================
// EXPORTAR FUNCIONES PARA USO EXTERNO
// ============================================

// Hacer funciones disponibles globalmente
window.Dashboard = {
  applyFilters,
  resetFilters,
  updateChartColors,
  renderKPIs,
  getFilteredTransactions: () => {
    const transactions = window.appData?.transactions || [];
    return filterTransactions(transactions, dashboardState.filters);
  }
};

// Inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDashboard);
} else {
  initDashboard();
}
