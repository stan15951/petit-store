/**
 * Backend - Servidor de API REST para Tienda de Peluches y Regalos
 * Curso: Construcción y Evolución de Software
 * 
 * Este servidor provee los endpoints iniciales para el catálogo.
 * Su diseño está desacoplado para permitir evolución futura a bases de datos
 * relacionales (SQL) o NoSQL, autenticación, pasarela de pagos y gestión de stock.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());

// Servir archivos estáticos del frontend para pruebas directas en localhost
app.use(express.static(path.join(__dirname, '../frontend')));

// Ruta del archivo de datos (Simulador de persistencia)
const DATA_FILE = path.join(__dirname, 'data', 'peluches.json');

// Función auxiliar para leer los peluches
function obtenerPeluches() {
  try {
    const rawData = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(rawData);
  } catch (error) {
    console.error('Error al leer el archivo de peluches:', error);
    return [];
  }
}

// ==========================================
// ENDPOINTS DE LA API (Avance Backend)
// ==========================================

/**
 * GET /api/peluches
 * Retorna todos los peluches disponibles.
 * Escalabilidad: Admite filtros por categoría o si tienen descuento.
 * Ejemplo: /api/peluches?categoria=Peluches o /api/peluches?conDescuento=true
 */
app.get('/api/peluches', (req, res) => {
  let peluches = obtenerPeluches();
  const { categoria, conDescuento } = req.query;

  // Filtro escalable por categoría
  if (categoria) {
    peluches = peluches.filter(p => p.categoria.toLowerCase() === categoria.toLowerCase());
  }

  // Filtro escalable por descuentos
  if (conDescuento === 'true') {
    peluches = peluches.filter(p => p.descuento > 0);
  }

  res.json({
    success: true,
    total: peluches.length,
    data: peluches
  });
});

/**
 * GET /api/peluches/:id
 * Retorna el detalle de un peluche por su ID.
 */
app.get('/api/peluches/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const peluches = obtenerPeluches();
  const peluche = peluches.find(p => p.id === id);

  if (!peluche) {
    return res.status(404).json({
      success: false,
      message: `Peluche con id ${id} no encontrado.`
    });
  }

  res.json({
    success: true,
    data: peluche
  });
});

/**
 * GET /api/categorias
 * Retorna las secciones principales del catálogo que tengan productos,
 * en orden fijo: Peluches, Regalos, Navidad.
 */
app.get('/api/categorias', (req, res) => {
  const peluches = obtenerPeluches();
  const seccionesPrincipales = ['Peluches', 'Regalos', 'Navidad'];
  const categorias = seccionesPrincipales.filter(seccion =>
    peluches.some(p => p.categoria === seccion)
  );

  res.json({
    success: true,
    data: categorias
  });
});

// Inicio del servidor
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`Servidor de Tienda Kusi (Peluches y Regalos) iniciado exitosamente.`);
  console.log(`URL Backend API: http://localhost:${PORT}/api/peluches`);
  console.log(`URL Frontend:    http://localhost:${PORT}`);
  console.log(`====================================================`);
});
