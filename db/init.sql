CREATE TABLE IF NOT EXISTS peluches (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  categoria VARCHAR(40) NOT NULL,
  descripcion TEXT DEFAULT '',
  precio NUMERIC(10,2) NOT NULL DEFAULT 0,
  descuento INT NOT NULL DEFAULT 0,
  dimensiones JSONB DEFAULT '{"alto":"0","ancho":"0","profundidad":"0"}',
  imagen TEXT DEFAULT '',
  stock INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pedidos (
  id VARCHAR(64) PRIMARY KEY,
  cliente_nombre VARCHAR(120) NOT NULL,
  telefono VARCHAR(30),
  items JSONB NOT NULL,
  total NUMERIC(10,2) NOT NULL,
  estado VARCHAR(30) NOT NULL,
  mensaje_whatsapp TEXT NOT NULL,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO peluches (id, nombre, categoria, descripcion, precio, descuento, dimensiones, imagen, stock) VALUES
(1, 'Oso Clásico Marrón', 'Peluches', 'Peluche suave de algodón con moño satinado, ideal para regalo.', 45.00, 10, '{"alto":"35 cm","ancho":"22 cm","profundidad":"18 cm"}', 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=500&auto=format&fit=crop&q=60', 15),
(2, 'Corona Navideña Roja', 'Navidad', 'Corona navideña para colgarla en tu puerta', 38.00, 8, '{"alto":"30 cm","ancho":"30 cm","profundidad":"15 cm"}', 'img/corona-roja.jpeg', 3),
(3, 'Conejo Orejas Largas Pastel', 'Peluches', 'Conejito de textura ultra suave aterciopelada y orejas flexibles.', 42.00, 15, '{"alto":"40 cm","ancho":"20 cm","profundidad":"15 cm"}', 'https://mipeluche.pe/cdn/shop/files/mipeluche.pe_coneja_peluche.jpg?v=1789746661&width=1920', 12),
(4, 'Dinosaurio Rex', 'Peluches', 'T-Rex de felpa verde hipoalergénica con detalles bordados seguros para niños.', 50.00, 0, '{"alto":"32 cm","ancho":"24 cm","profundidad":"30 cm"}', 'https://rimage.ripley.com.pe/home.ripley/Attachment/WOP/1/2032368290333/thumbnail-2032368290333.webp', 20),
(5, 'Peluche Stitch', 'Peluches', 'Peluches de la serie animada Stitch', 45.00, 0, '{"alto":"40","ancho":"20","profundidad":"10"}', 'img/Stitch.jpg', 2),
(6, 'Peluche de Pingüino', 'Peluches', 'Tierno peluche de Pingüino', 35.00, 0, '{"alto":"22","ancho":"8","profundidad":"5"}', 'img/pengin.jpg', 1),
(7, 'Peluche de Elefante', 'Peluches', 'Peluche de Elefante Plomo', 45.00, 10, '{"alto":"29","ancho":"11","profundidad":"7"}', 'img/elefante.jpg', 2),
(8, 'Arreglo en Caja', 'Regalos', 'Arreglo con peluche y dulces en caja', 45.00, 0, '{"alto":"40","ancho":"30","profundidad":"10"}', 'img/arreglo-caja.jpg', 0),
(9, 'Arreglo de Pareja', 'Regalos', 'Arreglo con pareja de peluches de Stitch', 75.00, 0, '{"alto":"40","ancho":"35","profundidad":"8"}', 'img/arreglo-pareja.jpg', 1),
(10, 'Arreglo Azul', 'Regalos', 'Arreglo Azul con Carrito y Golosinas', 50.00, 10, '{"alto":"50","ancho":"20","profundidad":"5"}', 'img/Arreglo-Azul.jpg', 2),
(11, 'Corona Navideña Azul', 'Navidad', 'Corona navideña para colgarla en tu puerta', 38.00, 8, '{"alto":"30","ancho":"30","profundidad":"15"}', 'img/corona-azul.jpeg', 3),
(12, 'Corona Navideña Rosa', 'Navidad', 'Corona navideña para colgarla en tu puerta', 38.00, 8, '{"alto":"30","ancho":"30","profundidad":"15"}', 'img/corona-rosa.jpeg', 3),
(13, 'Artículo Navidad 3', 'Navidad', '', 0, 0, '{"alto":"0","ancho":"0","profundidad":"0"}', '', 0)
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('peluches', 'id'), COALESCE((SELECT MAX(id) FROM peluches), 1));
