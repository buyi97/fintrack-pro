/**
 * Motor de Temas - Gestión de temas y modo oscuro/claro
 */

class ThemeEngine {
  constructor() {
    this.themes = ['corporate', 'glassmorphism', 'cyber'];
    this.modes = ['light', 'dark'];
    this.currentTheme = this.getStoredTheme() || 'corporate';
    this.currentMode = this.getStoredMode() || this.getSystemPreference();
    this.init();
  }

  /**
   * Inicializa el motor de temas
   */
  init() {
    this.applyTheme(this.currentTheme, this.currentMode);
    this.bindEvents();
    this.updateUI();
  }

  /**
   * Obtiene el tema almacenado en localStorage
   */
  getStoredTheme() {
    return localStorage.getItem('fintrack_theme');
  }

  /**
   * Obtiene el modo almacenado en localStorage
   */
  getStoredMode() {
    return localStorage.getItem('fintrack_mode');
  }

  /**
   * Detecta la preferencia del sistema
   */
  getSystemPreference() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  /**
   * Aplica un tema y modo específicos
   */
  applyTheme(theme, mode) {
    this.currentTheme = theme;
    this.currentMode = mode;

    // Aplicar atributos al elemento html
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-mode', mode);

    // Guardar en localStorage
    localStorage.setItem('fintrack_theme', theme);
    localStorage.setItem('fintrack_mode', mode);

    // Actualizar UI
    this.updateUI();

    // Disparar evento personalizado
    this.dispatchThemeChange();
  }

  /**
   * Cambia solo el modo (light/dark)
   */
  toggleMode() {
    const newMode = this.currentMode === 'light' ? 'dark' : 'light';
    this.applyTheme(this.currentTheme, newMode);
  }

  /**
   * Cambia a un tema específico
   */
  setTheme(theme) {
    this.applyTheme(theme, this.currentMode);
  }

  /**
   * Actualiza la UI para reflejar el tema actual
   */
  updateUI() {
    // Actualizar botones de tema
    document.querySelectorAll('.theme-btn').forEach(btn => {
      const btnTheme = btn.getAttribute('data-theme');
      btn.classList.toggle('active', btnTheme === this.currentTheme);
    });

    // Actualizar botón de modo
    const modeToggle = document.getElementById('modeToggle');
    if (modeToggle) {
      modeToggle.classList.toggle('dark', this.currentMode === 'dark');
    }
  }

  /**
   * Vincula eventos a los elementos de la UI
   */
  bindEvents() {
    // Botones de tema
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-theme');
        this.setTheme(theme);
      });
    });

    // Botón de toggle de modo
    const modeToggle = document.getElementById('modeToggle');
    if (modeToggle) {
      modeToggle.addEventListener('click', () => {
        this.toggleMode();
      });
    }

    // Escuchar cambios en preferencia del sistema
    if (window.matchMedia) {
      const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
      darkModeQuery.addEventListener('change', (e) => {
        // Solo cambiar si el usuario no ha establecido una preferencia explícita
        if (!this.getStoredMode()) {
          this.applyTheme(this.currentTheme, e.matches ? 'dark' : 'light');
        }
      });
    }
  }

  /**
   * Dispara un evento personalizado cuando cambia el tema
   */
  dispatchThemeChange() {
    const event = new CustomEvent('themechange', {
      detail: {
        theme: this.currentTheme,
        mode: this.currentMode
      }
    });
    window.dispatchEvent(event);
  }

  /**
   * Obtiene los colores del tema actual para Chart.js
   */
  getChartColors() {
    const colors = {
      corporate: {
        light: {
          primary: '#2563eb',
          secondary: '#64748b',
          success: '#10b981',
          danger: '#ef4444',
          warning: '#f59e0b',
          grid: '#e2e8f0',
          text: '#1e293b',
          background: '#ffffff'
        },
        dark: {
          primary: '#3b82f6',
          secondary: '#94a3b8',
          success: '#22c55e',
          danger: '#f87171',
          warning: '#fbbf24',
          grid: '#334155',
          text: '#f1f5f9',
          background: '#0f172a'
        }
      },
      glassmorphism: {
        light: {
          primary: '#8b5cf6',
          secondary: '#a78bfa',
          success: '#34d399',
          danger: '#f87171',
          warning: '#fbbf24',
          grid: 'rgba(139, 92, 246, 0.1)',
          text: '#1f2937',
          background: 'rgba(255, 255, 255, 0.8)'
        },
        dark: {
          primary: '#a78bfa',
          secondary: '#c4b5fd',
          success: '#6ee7b7',
          danger: '#fca5a5',
          warning: '#fcd34d',
          grid: 'rgba(167, 139, 250, 0.2)',
          text: '#f3f4f6',
          background: 'rgba(17, 24, 39, 0.8)'
        }
      },
      cyber: {
        light: {
          primary: '#00ff88',
          secondary: '#00ccff',
          success: '#00ff88',
          danger: '#ff0055',
          warning: '#ffcc00',
          grid: '#1a1a2e',
          text: '#e0e0e0',
          background: '#0d0d1a'
        },
        dark: {
          primary: '#00ff88',
          secondary: '#00ccff',
          success: '#00ff88',
          danger: '#ff0055',
          warning: '#ffcc00',
          grid: '#1a1a2e',
          text: '#e0e0e0',
          background: '#0d0d1a'
        }
      }
    };

    return colors[this.currentTheme]?.[this.currentMode] || colors.corporate.light;
  }

  /**
   * Obtiene una paleta de colores para gráficos
   */
  getChartPalette() {
    const palettes = {
      corporate: [
        '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
        '#06b6d4', '#ec4899', '#84cc16', '#6366f1', '#14b8a6'
      ],
      glassmorphism: [
        '#8b5cf6', '#34d399', '#f87171', '#fbbf24', '#60a5fa',
        '#a78bfa', '#f472b6', '#4ade80', '#818cf8', '#2dd4bf'
      ],
      cyber: [
        '#00ff88', '#00ccff', '#ff0055', '#ffcc00', '#ff00ff',
        '#00ffff', '#ff6600', '#ccff00', '#ff00cc', '#00ffcc'
      ]
    };

    return palettes[this.currentTheme] || palettes.corporate;
  }
}

// Inicializar el motor de temas cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  window.themeEngine = new ThemeEngine();
});
