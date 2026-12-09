/**
 * Frontend - Lógica de Vue 3 para Catálogo de Peluches y Regalos
 * Curso: Construcción y Evolución de Software
 *
 * Utiliza la API Reactiva de Vue 3 (CDN).
 * Implementa consumo de API REST del backend con datos de respaldo
 * en caso el backend no esté disponible.
 */

const { createApp, ref, computed, onMounted, onUnmounted } = Vue;

createApp({
  setup() {
    // URL base relativa de la API REST (permite despliegue en localhost, Docker o nube)
    const API_URL = '/api';

    // Número de WhatsApp de la tienda: código de Perú (51) + número.
    // Este valor (solo dígitos) se usa para armar los enlaces wa.me.
    const NUMERO_WHATSAPP = '51999400862';
    // Enlace directo al chat de WhatsApp (sin mensaje prellenado).
    // Debe coincidir con NUMERO_WHATSAPP: https://wa.me/51999400862
    const urlWhatsApp = 'https://wa.me/51999400862';

    // Página de Facebook de la tienda.
    // TODO: reemplazar por la URL real de la página de Facebook cuando exista.
    const urlFacebook = 'https://www.facebook.com/tienda.peluches.y.regalos';

    // Fotografías de entregas reales para la sección "Nuestras Referencias".
    // Colocar los archivos en frontend/img/ con estos nombres (ref-1.jpeg … ref-8.jpeg);
    // mientras una foto no exista, la interfaz muestra un placeholder limpio.
    const referencias = ref([
      { src: 'img/Entrega-1.jpg', alt: 'Foto de entrega real 1 realizada a un cliente', cargada: true },
      { src: 'img/entrega-2.jpg', alt: 'Foto de entrega real 2 realizada a un cliente', cargada: true },
      { src: 'img/Entrega-3.jpg', alt: 'Foto de entrega real 3 realizada a un cliente', cargada: true },
      { src: 'img/Entrega-4.jpg', alt: 'Foto de entrega real 4 realizada a un cliente', cargada: true },
      { src: 'img/ref-5.jpeg', alt: 'Foto de entrega real 5 realizada a un cliente', cargada: false },
      { src: 'img/ref-6.jpeg', alt: 'Foto de entrega real 6 realizada a un cliente', cargada: false },
      { src: 'img/ref-7.jpeg', alt: 'Foto de entrega real 7 realizada a un cliente', cargada: false },
      { src: 'img/ref-8.jpeg', alt: 'Foto de entrega real 8 realizada a un cliente', cargada: false }
    ]);

    // Secciones principales del catálogo (además de "Todas las secciones")
    const SECCIONES = ['Peluches', 'Regalos', 'Navidad'];

    // Estados reactivos
    const peluches = ref([]);
    const categorias = ref([...SECCIONES]);
    const categoriaSeleccionada = ref('todas');
    const soloDescuentos = ref(false);
    const cargando = ref(true);

    // Estado del carrito de compras y checkout: { ...producto, cantidad }
    const carrito = ref([]);
    const carritoAbierto = ref(false);
    const pasoCheckout = ref('carrito'); // 'carrito' | 'pago' | 'confirmacion'
    const metodoPagoSeleccionado = ref('yape');
    const datosCliente = ref({ nombre: '', telefono: '' });
    const copiadoReciente = ref('');
    const procesandoPedido = ref(false);
    const pedidoConfirmado = ref(null);

    // Datos de pago de la tienda (reemplazar cuenta bancaria y titular por los reales)
    const datosPago = {
      yape: {
        numero: '999 400 862',
        numeroSinEspacios: '999400862',
        titular: 'Kusi - Tienda de Peluches y Regalos'
      },
      plin: {
        numero: '999 400 862',
        numeroSinEspacios: '999400862',
        titular: 'Kusi - Tienda de Peluches y Regalos'
      },
      transferencia: {
        banco: 'BCP',
        titular: 'Kusi - Tienda de Peluches y Regalos',
        cuenta: '191-00000000-0-00',
        cci: '00219100000000000000'
      }
    };

    const NOMBRES_METODO_PAGO = {
      yape: 'Yape',
      plin: 'Plin',
      transferencia: 'Transferencia Bancaria',
      whatsapp: 'Coordinar por WhatsApp'
    };

    // Carrusel / pasarela horizontal de "Nuestras Referencias"
    const referenciasViewport = ref(null);
    let carruselIntervalo = null;
    let carruselPausado = false;

    // Datos iniciales de respaldo (sincronizados con backend/data/peluches.json)
    const datosFallback = [
      {
        id: 1,
        nombre: "Oso Clásico Marrón",
        categoria: "Peluches",
        descripcion: "Peluche suave de algodón con moño satinado, ideal para regalo.",
        precio: 45.00,
        descuento: 10,
        dimensiones: { alto: "35 cm", ancho: "22 cm", profundidad: "18 cm" },
        imagen: "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=500&auto=format&fit=crop&q=60",
        stock: 15
      },
      {
        id: 2,
        nombre: "Corona Navideña Roja",
        categoria: "Navidad",
        descripcion: "Corona navideña para colgarla en tu puerta",
        precio: 38.00,
        descuento: 8,
        dimensiones: { alto: "30 cm", ancho: "30 cm", profundidad: "15 cm" },
        imagen: "img/corona-roja.jpeg",
        stock: 3
      },
      {
        id: 3,
        nombre: "Conejo Orejas Largas Pastel",
        categoria: "Peluches",
        descripcion: "Conejito de textura ultra suave aterciopelada y orejas flexibles.",
        precio: 42.00,
        descuento: 15,
        dimensiones: { alto: "40 cm", ancho: "20 cm", profundidad: "15 cm" },
        imagen: "https://mipeluche.pe/cdn/shop/files/mipeluche.pe_coneja_peluche.jpg?v=1789746661&width=1920",
        stock: 12
      },
      {
        id: 4,
        nombre: "Dinosaurio Rex",
        categoria: "Peluches",
        descripcion: "T-Rex de felpa verde hipoalergénica con detalles bordados seguros para niños.",
        precio: 50.00,
        descuento: 0,
        dimensiones: { alto: "32 cm", ancho: "24 cm", profundidad: "30 cm" },
        imagen: "https://rimage.ripley.com.pe/home.ripley/Attachment/WOP/1/2032368290333/thumbnail-2032368290333.webp",
        stock: 20
      },
      {
        id: 5,
        nombre: "Peluche Stitch",
        categoria: "Peluches",
        descripcion: "Peluches de la serie animada Stitch",
        precio: 45.00,
        descuento: 0,
        dimensiones: { alto: "40", ancho: "20", profundidad: "10" },
        imagen: "img/Stitch.jpg",
        stock: 2
      },
      {
        id: 6,
        nombre: "Peluche de Pingüino",
        categoria: "Peluches",
        descripcion: "Tierno peluche de Pingüino",
        precio: 35.00,
        descuento: 0,
        dimensiones: { alto: "22", ancho: "8", profundidad: "5" },
        imagen: "img/pengin.jpg",
        stock: 1
      },
      {
        id: 7,
        nombre: "Peluche de Elefante",
        categoria: "Peluches",
        descripcion: "Peluche de Elefante Plomo",
        precio: 45.00,
        descuento: 10,
        dimensiones: { alto: "29", ancho: "11", profundidad: "7" },
        imagen: "img/elefante.jpg",
        stock: 2
      },
      {
        id: 8,
        nombre: "Arreglo en Caja",
        categoria: "Regalos",
        descripcion: "Arreglo con peluche y dulces en caja",
        precio: 45.00,
        descuento: 0,
        dimensiones: { alto: "40", ancho: "30", profundidad: "10" },
        imagen: "img/arreglo-caja.jpg",
        stock: 1
      },
      {
        id: 9,
        nombre: "Arreglo de Pareja",
        categoria: "Regalos",
        descripcion: "Arreglo con pareja de peluches de Stitch",
        precio: 75.00,
        descuento: 0,
        dimensiones: { alto: "40", ancho: "35", profundidad: "8" },
        imagen: "img/arreglo-pareja.jpg",
        stock: 1
      },
      {
        id: 10,
        nombre: "Arreglo Azul",
        categoria: "Regalos",
        descripcion: "Arreglo Azul con Carrito y Golosinas",
        precio: 50.00,
        descuento: 10,
        dimensiones: { alto: "50", ancho: "20", profundidad: "5" },
        imagen: "img/Arreglo-Azul.jpg",
        stock: 2
      },
      {
        id: 11,
        nombre: "Corona Navideña Azul",
        categoria: "Navidad",
        descripcion: "Corona navideña para colgarla en tu puerta",
        precio: 38,
        descuento: 8,
        dimensiones: { alto: "30", ancho: "30", profundidad: "15" },
        imagen: "img/corona-azul.jpeg",
        stock: 3
      },
      {
        id: 12,
        nombre: "Corona Navideña Rosa",
        categoria: "Navidad",
        descripcion: "Corona navideña para colgarla en tu puerta",
        precio: 38,
        descuento: 8,
        dimensiones: { alto: "30", ancho: "30", profundidad: "15" },
        imagen: "img/corona-rosa.jpeg",
        stock: 3
      },
      {
        id: 13,
        nombre: "Nomo",
        categoria: "Navidad",
        descripcion: "Nomo para decorar la casa",
        precio: 20,
        descuento: 10,
        dimensiones: { alto: "15", ancho: "7", profundidad: "5" },
        imagen: "img/nomo.jpeg",
        stock: 2
      }
    ];

    // Deja solo las secciones principales que tengan productos, en orden fijo
    const actualizarSecciones = () => {
      categorias.value = SECCIONES.filter(seccion =>
        peluches.value.some(p => p.categoria === seccion)
      );
    };

    // Cliente HTTP resiliente con Timeout + Retry antes de activar datosFallback (RNF-03)
    const fetchConReintento = async (url, { timeoutMs = 2500, reintentos = 2 } = {}) => {
      let ultimoError;
      for (let intento = 0; intento <= reintentos; intento++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timer);
          if (!res.ok) throw new Error('Respuesta no válida del servidor');
          return res;
        } catch (err) {
          clearTimeout(timer);
          ultimoError = err;
          if (intento < reintentos) {
            await new Promise((resolve) => setTimeout(resolve, 200 * (intento + 1)));
          }
        }
      }
      throw ultimoError;
    };

    // Cargar datos desde el Backend (con respaldo local silencioso)
    const cargarDatos = async () => {
      cargando.value = true;
      try {
        const res = await fetchConReintento(`${API_URL}/peluches`);
        const json = await res.json();
        peluches.value = json.data;
        actualizarSecciones();
      } catch (err) {
        console.warn('Backend no disponible, cargando datos de contingencia:', err);
        peluches.value = datosFallback;
        actualizarSecciones();
      } finally {
        cargando.value = false;
      }
    };

    // Filtros computados (Escalabilidad de catálogo)
    const peluchesFiltrados = computed(() => {
      return peluches.value.filter(item => {
        // Filtro por categoría / sección
        const coincideCategoria = categoriaSeleccionada.value === 'todas' ||
                                  item.categoria.toLowerCase() === categoriaSeleccionada.value.toLowerCase();

        // Filtro por descuento
        const coincideDescuento = !soloDescuentos.value || item.descuento > 0;

        return coincideCategoria && coincideDescuento;
      });
    });

    // Precio unitario con descuento aplicado (número)
    const precioConDescuento = (precio, descuento) => {
      const precioBase = Number(precio) || 0;
      const desc = Number(descuento) || 0;
      if (desc <= 0) return precioBase;
      return precioBase - (precioBase * desc) / 100;
    };

    // Calcular precio con descuento (texto, para mostrar en tarjetas)
    const calcularPrecioFinal = (precio, descuento) => {
      return precioConDescuento(precio, descuento).toFixed(2);
    };

    // Formatear un monto como "0.00"
    const formatearPrecio = (valor) => (Number(valor) || 0).toFixed(2);

    // ---- Carrito de compras ----

    const agregarAlCarrito = (producto) => {
      if (!producto || producto.stock <= 0 || producto.precio <= 0) return;
      const itemExistente = carrito.value.find(item => item.id === producto.id);
      if (itemExistente) {
        if (itemExistente.cantidad < producto.stock) {
          itemExistente.cantidad++;
        }
      } else {
        carrito.value.push({ ...producto, cantidad: 1 });
      }
    };

    const aumentarCantidad = (item) => {
      if (item.cantidad < item.stock) {
        item.cantidad++;
      }
    };

    const disminuirCantidad = (item) => {
      if (item.cantidad > 1) {
        item.cantidad--;
      } else {
        eliminarDelCarrito(item.id);
      }
    };

    const eliminarDelCarrito = (id) => {
      carrito.value = carrito.value.filter(item => item.id !== id);
    };

    const precioUnitario = (item) => precioConDescuento(item.precio, item.descuento);

    const subtotalItem = (item) => precioUnitario(item) * item.cantidad;

    const cantidadTotalCarrito = computed(() =>
      carrito.value.reduce((total, item) => total + item.cantidad, 0)
    );

    const totalCarrito = computed(() =>
      carrito.value.reduce((total, item) => total + subtotalItem(item), 0)
    );

    const abrirCarrito = () => {
      if (pasoCheckout.value === 'confirmacion') {
        pasoCheckout.value = 'carrito';
      }
      carritoAbierto.value = true;
    };

    const cerrarCarrito = () => {
      carritoAbierto.value = false;
      if (pasoCheckout.value === 'confirmacion') {
        pasoCheckout.value = 'carrito';
        pedidoConfirmado.value = null;
      } else {
        pasoCheckout.value = 'carrito';
      }
    };

    const irAPago = () => {
      if (carrito.value.length === 0) return;
      pasoCheckout.value = 'pago';
    };

    const nombreMetodoPago = (metodo) => NOMBRES_METODO_PAGO[metodo] || 'Coordinar por WhatsApp';

    let copiadoTimer = null;
    const copiarDato = async (texto, etiqueta) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(texto);
        }
        copiadoReciente.value = etiqueta;
        if (copiadoTimer) clearTimeout(copiadoTimer);
        copiadoTimer = setTimeout(() => {
          copiadoReciente.value = '';
        }, 1800);
      } catch (_err) {
        copiadoReciente.value = '';
      }
    };

    const construirMensajeWhatsApp = (items, total, metodoPago, clienteNombre, pedidoId = null) => {
      const lineasDetalle = items.map(item =>
        `- ${item.nombre} x${item.cantidad} — S/ ${formatearPrecio(precioUnitario(item))} c/u`
      );

      const partes = [
        '¡Hola! Quiero hacer un pedido desde Tienda de Peluches y Regalos:',
        ''
      ];
      if (pedidoId) {
        partes.push(`Código de pedido: ${pedidoId}`);
      }
      if (clienteNombre && clienteNombre !== 'Cliente Web') {
        partes.push(`Cliente: ${clienteNombre}`);
      }
      partes.push(
        'Detalle de mi pedido:',
        ...lineasDetalle,
        '',
        `Total: S/ ${formatearPrecio(total)}`,
        `Método de pago: ${nombreMetodoPago(metodoPago)}`
      );
      return partes.join('\n');
    };

    // Registra el pedido en el backend (si está disponible) y pasa a confirmación
    const confirmarPedido = async () => {
      if (carrito.value.length === 0 || procesandoPedido.value) return;
      procesandoPedido.value = true;

      const itemsSnapshot = carrito.value.map(item => ({ ...item }));
      const totalSnapshot = totalCarrito.value;
      const metodo = metodoPagoSeleccionado.value;
      const clienteNombre = datosCliente.value.nombre || 'Cliente Web';
      const telefono = datosCliente.value.telefono || null;

      const payloadPedido = {
        clienteNombre,
        telefono,
        metodoPago: metodo,
        items: itemsSnapshot.map(item => ({
          pelucheId: item.id,
          cantidad: item.cantidad
        }))
      };

      let pedidoId = null;
      try {
        const res = await fetch(`${API_URL}/pedidos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadPedido)
        });
        if (res.ok) {
          const json = await res.json();
          pedidoId = json?.data?.id || null;
        }
      } catch (_err) {
        // Si el backend no está disponible, continuamos con el flujo local
      } finally {
        procesandoPedido.value = false;
      }

      const mensaje = construirMensajeWhatsApp(itemsSnapshot, totalSnapshot, metodo, clienteNombre, pedidoId);

      pedidoConfirmado.value = {
        id: pedidoId,
        metodoPago: metodo,
        total: totalSnapshot,
        mensajeWhatsApp: mensaje
      };

      carrito.value = [];
      pasoCheckout.value = 'confirmacion';
    };

    const abrirWhatsAppPedido = () => {
      if (!pedidoConfirmado.value?.mensajeWhatsApp) return;
      const url = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(pedidoConfirmado.value.mensajeWhatsApp)}`;
      window.open(url, '_blank');
    };

    // ---- Pasarela horizontal de referencias (auto-desplazamiento continuo) ----

    const anchoDeUnaReferencia = () => {
      const viewport = referenciasViewport.value;
      if (!viewport) return 276;
      const slide = viewport.querySelector('.referencia-item');
      return slide ? slide.offsetWidth + 16 : 276;
    };

    const desplazarReferencias = (direccion = 1) => {
      const viewport = referenciasViewport.value;
      if (!viewport) return;
      const paso = anchoDeUnaReferencia() * direccion;
      const alFinal = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 10;
      const alInicio = viewport.scrollLeft <= 0;

      if (direccion > 0 && alFinal) {
        viewport.scrollTo({ left: 0, behavior: 'smooth' });
      } else if (direccion < 0 && alInicio) {
        viewport.scrollTo({ left: viewport.scrollWidth, behavior: 'smooth' });
      } else {
        viewport.scrollBy({ left: paso, behavior: 'smooth' });
      }
    };

    const iniciarCarruselReferencias = () => {
      detenerCarruselReferencias();
      carruselIntervalo = setInterval(() => {
        if (!carruselPausado) desplazarReferencias(1);
      }, 3500);
    };

    const detenerCarruselReferencias = () => {
      if (carruselIntervalo) {
        clearInterval(carruselIntervalo);
        carruselIntervalo = null;
      }
    };

    // Se pausa mientras el usuario mira/desliza la pasarela y se reanuda al salir
    const pausarCarruselReferencias = () => { carruselPausado = true; };
    const reanudarCarruselReferencias = () => { carruselPausado = false; };

    // Restablecer filtros
    const resetFiltros = () => {
      categoriaSeleccionada.value = 'todas';
      soloDescuentos.value = false;
    };

    // Ciclo de vida: Montaje del componente
    onMounted(() => {
      cargarDatos();
      iniciarCarruselReferencias();
    });

    onUnmounted(() => {
      detenerCarruselReferencias();
    });

    return {
      peluches,
      categorias,
      categoriaSeleccionada,
      soloDescuentos,
      cargando,
      peluchesFiltrados,
      calcularPrecioFinal,
      formatearPrecio,
      resetFiltros,
      // Carrito y checkout
      carrito,
      carritoAbierto,
      pasoCheckout,
      metodoPagoSeleccionado,
      datosCliente,
      datosPago,
      copiadoReciente,
      procesandoPedido,
      pedidoConfirmado,
      cantidadTotalCarrito,
      totalCarrito,
      agregarAlCarrito,
      aumentarCantidad,
      disminuirCantidad,
      eliminarDelCarrito,
      precioUnitario,
      subtotalItem,
      abrirCarrito,
      cerrarCarrito,
      irAPago,
      copiarDato,
      nombreMetodoPago,
      confirmarPedido,
      abrirWhatsAppPedido,
      // Contacto / referencias
      urlWhatsApp,
      urlFacebook,
      referencias,
      referenciasViewport,
      desplazarReferencias,
      pausarCarruselReferencias,
      reanudarCarruselReferencias
    };
  }
}).mount('#app');
