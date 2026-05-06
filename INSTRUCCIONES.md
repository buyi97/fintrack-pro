# 📋 Guía de Instalación - FinTrack Pro

Esta guía te llevará paso a paso a través de la configuración y despliegue de **FinTrack Pro**, tu plataforma de gestión financiera personal.

---

## 📊 Paso 1: Preparar Google Sheets

### 1.1 Crear una nueva hoja de cálculo

1. Ve a [Google Sheets](https://sheets.google.com)
2. Crea una nueva hoja en blanco
3. Nombra la hoja como desees (ej: "FinTrack Pro - Base de Datos")

### 1.2 Configurar la hoja de transacciones

1. En la parte inferior, haz clic en el nombre de la hoja (por defecto "Hoja 1")
2. Cámbiale el nombre a: **`Transacciones`**

### 1.3 Agregar las cabeceras

En la primera fila de la hoja "Transacciones", agrega las siguientes cabeceras **exactamente** en este orden:

| A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|
| **ID_Unico** | **Fecha** | **Tipo** | **Categoría** | **Subcategoría** | **Monto** | **Descripción** |

> ⚠️ **Importante:** Los nombres de las columnas deben ser idénticos, incluyendo mayúsculas/minúsculas.

---

## 💻 Paso 2: Configurar Google Apps Script

### 2.1 Abrir el editor de Apps Script

1. En tu hoja de Google Sheets, ve a **Extensiones** > **Apps Script**
2. Se abrirá una nueva pestaña con el editor de código

### 2.2 Pegar el código del backend

1. Borra cualquier código que aparezca por defecto
2. Copia todo el contenido del archivo `codigo_apps_script.js`
3. Pégalo en el editor
4. Haz clic en el icono de **Guardar** (💾) o presiona `Ctrl + S`

### 2.3 Verificar el código

Asegúrate de que el código contenga las siguientes funciones principales:
- `doGet(e)` - Para obtener transacciones
- `doPost(e)` - Para crear nuevas transacciones
- `getAllTransactions(sheet)` - Función auxiliar
- `generateUUID()` - Generador de IDs únicos

---

## 🚀 Paso 3: Desplegar como Aplicación Web

Este es el paso **más crítico** para evitar errores de CORS.

### 3.1 Iniciar el despliegue

1. En el editor de Apps Script, haz clic en el botón azul **Implementar** (arriba a la derecha)
2. Selecciona **Nueva implementación**

### 3.2 Configurar la implementación

Se abrirá un panel de configuración. Configúralo así:

| Campo | Valor |
|-------|-------|
| **Seleccionar tipo** | Aplicación web |
| **Descripción** | (opcional) FinTrack Pro API v1.0 |
| **Ejecutar como** | **Yo** |
| **Quién tiene acceso** | **Cualquier persona** |

> ⚠️ **CRÍTICO:** Debes seleccionar **"Cualquier persona"** en "Quién tiene acceso". Si seleccionas "Solo yo", tu frontend no podrá conectarse a la API debido a restricciones de CORS.

### 3.3 Obtener la URL

1. Haz clic en **Implementar**
2. Espera unos segundos mientras se procesa
3. Copia la **URL de la aplicación web** que aparecerá

La URL tendrá un formato similar a:
```
https://script.google.com/macros/s/AKfycbx.../exec
```

> 💾 **Guarda esta URL**, la necesitarás en el siguiente paso.

---

## 🔐 Paso 4: Autorizar la Aplicación

### 4.1 Primera autorización

Al intentar usar la API por primera vez, Google mostrará una advertencia:

> **"Google no ha verificado esta app"**

Esto es **normal** porque es tu propia aplicación personal.

### 4.2 Cómo proceder

1. Haz clic en **Avanzado**
2. Haz clic en **Ir a FinTrack Pro (no seguro)**
3. Selecciona tu cuenta de Google
4. Revisa los permisos solicitados:
   - Ver y editar tus hojas de cálculo
5. Haz clic en **Permitir**

> ⚠️ **Nota:** Solo necesitas hacer esto una vez. Las siguientes veces no te pedirá autorización.

---

## 🔗 Paso 5: Conectar el Frontend con la API

### 5.1 Editar el archivo `app.js`

1. Abre el archivo `app.js` en tu editor de código
2. Busca la línea que contiene:

```javascript
const API_URL = "";
```

3. Reemplaza el string vacío con la URL que copiaste en el Paso 3:

```javascript
const API_URL = "https://script.google.com/macros/s/AKfycbx.../exec";
```

> ⚠️ **Importante:** No agregues comillas adicionales ni espacios extra.

### 5.2 Verificar la conexión

1. Abre el archivo `index.html` en tu navegador
2. Deberías ver la interfaz de FinTrack Pro
3. Si la API está correctamente configurada, los datos se cargarán automáticamente

---

## 🌐 Paso 6: Desplegar en GitHub Pages

### 6.1 Crear un repositorio en GitHub

1. Ve a [GitHub](https://github.com) e inicia sesión
2. Haz clic en el botón **+** > **New repository**
3. Nombra el repositorio (ej: `fintrack-pro`)
4. Marca la opción **Public**
5. Haz clic en **Create repository**

### 6.2 Subir los archivos

Usa Git para subir tus archivos:

```bash
# Navega al directorio del proyecto
cd gestion-financiera

# Inicializa Git
git init

# Agrega todos los archivos
git add .

# Haz el primer commit
git commit -m "Initial commit - FinTrack Pro"

# Agrega el remoto (reemplaza TU_USUARIO con tu usuario de GitHub)
git remote add origin https://github.com/TU_USUARIO/fintrack-pro.git

# Sube los archivos
git push -u origin main
```

### 6.3 Activar GitHub Pages

1. Ve a tu repositorio en GitHub
2. Haz clic en la pestaña **Settings**
3. En el menú lateral, haz clic en **Pages**
4. En la sección **Build and deployment** > **Source**, selecciona:
   - **Deploy from a branch**
   - **Branch:** `main`
   - **Folder:** `/ (root)`
5. Haz clic en **Save**

### 6.4 Obtener la URL de tu sitio

1. Espera unos minutos mientras GitHub despliega tu sitio
2. La URL aparecerá en la parte superior de la página de Settings > Pages
3. Tendrá el formato: `https://TU_USUARIO.github.io/fintrack-pro/`

¡Felicidades! 🎉 Tu aplicación de gestión financiera está ahora en línea.

---

## 🧪 Paso 7: Probar la Aplicación

### 7.1 Probar el registro de transacciones

1. Ve a la pestaña **"Nuevo Registro"**
2. Completa el formulario:
   - Tipo: Gasto
   - Fecha: (hoy)
   - Categoría: Alimentación
   - Monto: 50.00
   - Descripción: Compra supermercado
3. Haz clic en **"Guardar Transacción"**
4. Deberías ver un mensaje de éxito

### 7.2 Probar el Dashboard

1. Ve a la pestaña **"Dashboard Analítico"**
2. Deberías ver:
   - Los KPIs actualizados
   - Los gráficos con tus datos
   - Los filtros funcionando

### 7.3 Probar los filtros

1. En el panel de filtros, selecciona un rango de fechas
2. Haz clic en **"Aplicar Filtros"**
3. Los KPIs y gráficos deberían actualizarse

---

## 🎨 Paso 8: Personalizar (Opcional)

### Cambiar el tema por defecto

En `index.html`, modifica la línea:

```html
<html lang="es" data-theme="corporate" data-mode="light">
```

Puedes cambiar:
- `data-theme`: `corporate`, `glassmorphism`, o `cyber`
- `data-mode`: `light` o `dark`

### Agregar más categorías

En `index.html`, busca el `<select id="categoria">` y agrega más opciones:

```html
<option value="Nueva Categoría">Nueva Categoría</option>
```

---

## 🐛 Solución de Problemas

### Error: "Hoja 'Transacciones' no encontrada"

**Solución:** Asegúrate de que la hoja en Google Sheets se llame exactamente "Transacciones" (con mayúscula inicial y sin espacios extra).

### Error: "CORS policy" o "Network Error"

**Solución:** Verifica que en el despliegue de Apps Script hayas seleccionado:
- **Ejecutar como:** Yo
- **Quién tiene acceso:** Cualquier persona

### Los gráficos no se muestran

**Solución:**
1. Verifica que Chart.js se esté cargando correctamente (abre la consola del navegador con F12)
2. Asegúrate de que hay datos en la hoja de Google Sheets
3. Recarga la página

### La API no responde

**Solución:**
1. Verifica que `API_URL` en `app.js` sea correcta
2. Abre la URL en el navegador - debería devolver un JSON
3. Verifica que hayas autorizado la aplicación (Paso 4)

---

## 📚 Estructura del Proyecto

```
gestion-financiera/
├── index.html              # Estructura HTML principal
├── style.css               # Estilos y temas
├── theme_engine.js         # Motor de temas
├── app.js                  # Conexión a la API y estado global
├── dashboard.js            # Visualización y análisis de datos
├── codigo_apps_script.js   # Backend en Google Apps Script
└── INSTRUCCIONES.md        # Este archivo
```

---

## 🚀 Características Implementadas

- ✅ Backend RESTful en Google Apps Script
- ✅ Frontend estático para GitHub Pages
- ✅ 3 temas personalizables (Corporate, Glassmorphism, Cyberpunk)
- ✅ Modo oscuro/claro para cada tema
- ✅ Registro de transacciones
- ✅ Dashboard analítico con KPIs
- ✅ 3 gráficos interactivos (Chart.js)
- ✅ Filtros avanzados (fecha, tipo, categorías)
- ✅ Diseño responsivo (Mobile-first)
- ✅ Persistencia de preferencias (localStorage)

---

## 📝 Notas Finales

- La aplicación es **totalmente gratuita** (usa Google Sheets y GitHub Pages)
- Los datos se almacenan en tu Google Sheet personal
- No hay límite de transacciones (depende de Google Sheets)
- La API de Google Apps Script tiene límites de cuota, pero son generosos para uso personal

---

**¡Disfruta gestionando tus finanzas con FinTrack Pro!** 💰📊
