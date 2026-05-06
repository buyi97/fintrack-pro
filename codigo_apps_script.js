/**
 * API RESTful para Gestión Financiera Personal
 * Backend en Google Apps Script
 *
 * Estructura de la hoja de cálculo:
 * - ID_Unico | Fecha | Tipo | Categoría | Subcategoría | Monto | Descripción
 */

// Configuración de CORS
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

/**
 * Manejador principal de solicitudes HTTP
 * @param {Object} e - Evento de la solicitud
 * @returns {ContentService} - Respuesta JSON
 */
function doGet(e) {
  try {
    // Manejar preflight OPTIONS
    if (e.parameter.method === 'OPTIONS') {
      return createResponse({ status: 'ok' }, 200);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Transacciones');

    if (!sheet) {
      return createResponse(
        { error: 'Hoja "Transacciones" no encontrada' },
        404
      );
    }

    // Obtener parámetros de consulta
    const params = e.parameter;
    let data = getAllTransactions(sheet);

    // Aplicar filtros si existen
    if (params.fechaDesde) {
      data = data.filter(row => row.fecha >= params.fechaDesde);
    }
    if (params.fechaHasta) {
      data = data.filter(row => row.fecha <= params.fechaHasta);
    }
    if (params.tipo) {
      data = data.filter(row => row.tipo.toLowerCase() === params.tipo.toLowerCase());
    }
    if (params.categoria) {
      data = data.filter(row => row.categoria.toLowerCase() === params.categoria.toLowerCase());
    }

    return createResponse({ data, count: data.length }, 200);

  } catch (error) {
    return createResponse(
      { error: error.toString(), message: 'Error al obtener transacciones' },
      500
    );
  }
}

/**
 * Manejador de solicitudes POST para crear transacciones
 * @param {Object} e - Evento de la solicitud
 * @returns {ContentService} - Respuesta JSON
 */
function doPost(e) {
  try {
    // Manejar preflight OPTIONS
    if (e.parameter.method === 'OPTIONS') {
      return createResponse({ status: 'ok' }, 200);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Transacciones');

    if (!sheet) {
      return createResponse(
        { error: 'Hoja "Transacciones" no encontrada' },
        404
      );
    }

    // Parsear el payload JSON
    let payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseError) {
      return createResponse(
        { error: 'JSON inválido', message: parseError.toString() },
        400
      );
    }

    // Validar campos requeridos
    const requiredFields = ['tipo', 'categoria', 'monto'];
    for (const field of requiredFields) {
      if (payload[field] === undefined || payload[field] === null || payload[field] === '') {
        return createResponse(
          { error: `Campo requerido faltante: ${field}` },
          400
        );
      }
    }

    // Generar UUID y Timestamp
    const idUnico = generateUUID();
    const timestamp = new Date().toISOString();
    const fecha = payload.fecha || timestamp.split('T')[0];

    // Crear fila de datos
    const newRow = [
      idUnico,
      fecha,
      payload.tipo,
      payload.categoria,
      payload.subcategoria || '',
      parseFloat(payload.monto),
      payload.descripcion || ''
    ];

    // Insertar fila
    sheet.appendRow(newRow);

    // Respuesta exitosa
    return createResponse({
      success: true,
      message: 'Transacción creada exitosamente',
      data: {
        idUnico,
        fecha,
        tipo: payload.tipo,
        categoria: payload.categoria,
        subcategoria: payload.subcategoria,
        monto: parseFloat(payload.monto),
        descripcion: payload.descripcion,
        timestamp
      }
    }, 201);

  } catch (error) {
    return createResponse(
      { error: error.toString(), message: 'Error al crear transacción' },
      500
    );
  }
}

/**
 * Obtiene todas las transacciones de la hoja
 * @param {Sheet} sheet - Hoja de cálculo
 * @returns {Array} - Array de objetos con las transacciones
 */
function getAllTransactions(sheet) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();

  if (lastRow <= 1) return [];

  const data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];

  return data.map(row => {
    const obj = {};
    headers.forEach((header, index) => {
      const key = header.toLowerCase().replace(/\s+/g, '');
      obj[key] = row[index];
    });
    return obj;
  });
}

/**
 * Genera un UUID v4
 * @returns {string} - UUID único
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Crea una respuesta JSON con headers CORS
 * @param {Object} data - Datos a enviar
 * @param {number} statusCode - Código de estado HTTP
 * @returns {ContentService} - Respuesta JSON
 */
function createResponse(data, statusCode) {
  const response = ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);

  // Establecer headers CORS
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  return response;
}

/**
 * Función auxiliar para obtener estadísticas
 * @returns {Object} - Estadísticas de las transacciones
 */
function getEstadisticas() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Transacciones');

    if (!sheet) {
      return { error: 'Hoja no encontrada' };
    }

    const data = getAllTransactions(sheet);

    if (data.length === 0) {
      return { message: 'No hay transacciones' };
    }

    // Calcular estadísticas
    const ingresos = data
      .filter(row => row.tipo.toLowerCase() === 'ingreso')
      .reduce((sum, row) => sum + parseFloat(row.monto), 0);

    const gastos = data
      .filter(row => row.tipo.toLowerCase() === 'gasto')
      .reduce((sum, row) => sum + parseFloat(row.monto), 0);

    const balance = ingresos - gastos;

    // Agrupar por categoría
    const porCategoria = {};
    data.forEach(row => {
      const cat = row.categoria;
      const monto = parseFloat(row.monto);
      if (!porCategoria[cat]) {
        porCategoria[cat] = { ingresos: 0, gastos: 0 };
      }
      if (row.tipo.toLowerCase() === 'ingreso') {
        porCategoria[cat].ingresos += monto;
      } else {
        porCategoria[cat].gastos += monto;
      }
    });

    return {
      balance,
      ingresos,
      gastos,
      totalTransacciones: data.length,
      porCategoria
    };

  } catch (error) {
    return { error: error.toString() };
  }
}
