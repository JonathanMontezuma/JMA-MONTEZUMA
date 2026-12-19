import React, { useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Share,
} from "react-native";

const CATEGORIAS_PRODUCTO = [
  "Alimentos",
  "Detergentes",
  "Electrodomésticos",
  "Escolar",
];

const CATEGORIAS_CON_ITBMS = new Set([
  "Detergentes",
  "Electrodomésticos",
  "Escolar",
]);

const YAPPY_NUMERO = "64767069";
const MAX_VENDEDORES = 5;

const USUARIOS_INICIALES = [
  {
    id: "u-admin",
    nombre: "Jonathan Montezuma (Admin)",
    usuario: "admin",
    password: "123",
    rol: "ADMIN",
    puedeGestionarProductos: true,
  },
  {
    id: "u-v1",
    nombre: "Vendedor 1",
    usuario: "vendedor1",
    password: "111",
    rol: "VENDEDOR",
    puedeGestionarProductos: false,
  },
];

const PRODUCTOS_INICIALES = [
  {
    id: "p1",
    codigo: "7451001001",
    nombre: "Arroz 5lb",
    categoria: "Alimentos",
    precio: 4.25,
    stock: 30,
    descuentoClientePct: 5,
    itbmsPct: 0,
  },
  {
    id: "p2",
    codigo: "7451001002",
    nombre: "Detergente Líquido 1L",
    categoria: "Detergentes",
    precio: 5.5,
    stock: 20,
    descuentoClientePct: 10,
    itbmsPct: 7,
  },
  {
    id: "p3",
    codigo: "7451001003",
    nombre: "Cuaderno 100 Hojas",
    categoria: "Escolar",
    precio: 2.25,
    stock: 45,
    descuentoClientePct: 8,
    itbmsPct: 7,
  },
  {
    id: "p4",
    codigo: "7451001004",
    nombre: "Licuadora 2 Velocidades",
    categoria: "Electrodomésticos",
    precio: 28.0,
    stock: 8,
    descuentoClientePct: 12,
    itbmsPct: 7,
  },
];

const CLIENTES_INICIALES = [
  {
    id: "c1",
    identificacion: "8-888-1234",
    nombre: "Carlos Mendoza",
    email: "carlos.mendoza@correo.com",
    saldoPendiente: 0,
    deudas: [],
  },
  {
    id: "c2",
    identificacion: "PE-45-987",
    nombre: "Ana Batista",
    email: "ana.batista@correo.com",
    saldoPendiente: 0,
    deudas: [],
  },
];

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

function generarPatronQR(texto) {
  const seed = texto || "SUPER-JMA-POS";
  const filas = [];
  for (let r = 0; r < 9; r++) {
    let fila = "";
    for (let c = 0; c < 9; c++) {
      const esquina =
        (r < 2 && c < 2) || (r < 2 && c > 6) || (r > 6 && c < 2);
      const charCode = seed.charCodeAt((r * 9 + c) % seed.length) || 65;
      fila += esquina || (charCode + r * 3 + c) % 2 === 0 ? "1" : "0";
    }
    filas.push(fila);
  }
  return filas;
}

function QRVisual({ payload, size = 132 }) {
  const matriz = useMemo(() => generarPatronQR(payload), [payload]);
  const cellSize = Math.floor(size / matriz.length);

  return (
    <View style={styles.qrBox}>
      <View
        style={{
          width: cellSize * matriz.length,
          height: cellSize * matriz.length,
          backgroundColor: "#FFFFFF",
          padding: 4,
        }}
      >
        {matriz.map((fila, rIdx) => (
          <View key={rIdx} style={{ flexDirection: "row" }}>
            {fila.split("").map((bit, cIdx) => (
              <View
                key={cIdx}
                style={{
                  width: cellSize,
                  height: cellSize,
                  backgroundColor: bit === "1" ? "#0F172A" : "#FFFFFF",
                }}
              />
            ))}
          </View>
        ))}
      </View>
      <Text style={styles.qrCaption} numberOfLines={1}>
        {payload}
      </Text>
    </View>
  );
}

export default function App() {
  // Navegación principal: "VENTA" | "INVENTARIO" | "CLIENTES" | "REPORTES" | "AJUSTES"
  const [tab, setTab] = useState("VENTA");

  // Usuarios y sesión
  const [usuarios, setUsuarios] = useState(USUARIOS_INICIALES);
  const [usuarioActivo, setUsuarioActivo] = useState(USUARIOS_INICIALES[0]);
  const [modalLoginVisible, setModalLoginVisible] = useState(false);
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");

  // Nuevo vendedor (máximo 5 vendedores)
  const [nuevoVendNombre, setNuevoVendNombre] = useState("");
  const [nuevoVendUsuario, setNuevoVendUsuario] = useState("");
  const [nuevoVendPass, setNuevoVendPass] = useState("");
  const [nuevoVendPermisoProd, setNuevoVendPermisoProd] = useState(false);

  // Aviso de permiso denegado
  const [alertaPermiso, setAlertaPermiso] = useState("");

  // Configuración del negocio y recibo
  const [configTienda, setConfigTienda] = useState({
    nombreNegocio: "SUPER JMA POS",
    logoTexto: "JMA",
    ruc: "8-JMA-2026",
    yappyNumero: YAPPY_NUMERO,
    mostrarAhorroEnRecibo: true,
    periodoReporte: "DIA", // "DIA" | "SEMANA" | "MES" | "ANIO"
  });

  // Inventario y carrito
  const [productos, setProductos] = useState(PRODUCTOS_INICIALES);
  const [filtroCategoria, setFiltroCategoria] = useState("TODOS");
  const [codigoEscaneado, setCodigoEscaneado] = useState("");
  const [carrito, setCarrito] = useState([]); // { productoId, nombre, categoria, precioBase, descuentoPct, itbmsPct, cantidad }

  // Clientes y deudas
  const [clientes, setClientes] = useState(CLIENTES_INICIALES);
  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState(null);
  const [nuevoCliId, setNuevoCliId] = useState("");
  const [nuevoCliNombre, setNuevoCliNombre] = useState("");
  const [nuevoCliEmail, setNuevoCliEmail] = useState("");
  const [clienteDeudaActivaId, setClienteDeudaActivaId] = useState("c1");
  const [montoAbono, setMontoAbono] = useState("");
  const [comprobanteCancelacion, setComprobanteCancelacion] = useState(null);

  // Producto nuevo / editar inventario
  const [prodIdEdicion, setProdIdEdicion] = useState(null);
  const [prodCodigo, setProdCodigo] = useState("");
  const [prodNombre, setProdNombre] = useState("");
  const [prodCategoria, setProdCategoria] = useState("Alimentos");
  const [prodPrecio, setProdPrecio] = useState("");
  const [prodStock, setProdStock] = useState("");
  const [prodDescuento, setProdDescuento] = useState("5");
  const [prodAplicarItbms, setProdAplicarItbms] = useState(false);

  // Pago y ventas
  const [metodoPago, setMetodoPago] = useState("EFECTIVO"); // "EFECTIVO" | "CREDITO" | "YAPPY"
  const [efectivoRecibido, setEfectivoRecibido] = useState("");
  const [ventas, setVentas] = useState([]);
  const [reciboActual, setReciboActual] = useState(null);

  // Devolución por QR con validación de usuario y contraseña
  const [modalDevolucionVisible, setModalDevolucionVisible] = useState(false);
  const [qrDevolucionInput, setQrDevolucionInput] = useState("");
  const [devAuthUser, setDevAuthUser] = useState("");
  const [devAuthPass, setDevAuthPass] = useState("");
  const [devAuthError, setDevAuthError] = useState("");
  const [devAutorizada, setDevAutorizada] = useState(false);
  const [ventaParaDevolver, setVentaParaDevolver] = useState(null);
  const [cantidadesDevolver, setCantidadesDevolver] = useState({});
  const [mensajeEstado, setMensajeEstado] = useState("");

  const clienteSeleccionado = useMemo(
    () => clientes.find((c) => c.id === clienteSeleccionadoId) || null,
    [clientes, clienteSeleccionadoId]
  );

  const vendedoresRegistrados = useMemo(
    () => usuarios.filter((u) => u.rol === "VENDEDOR"),
    [usuarios]
  );

  const productosFiltrados = useMemo(() => {
    if (filtroCategoria === "TODOS") return productos;
    return productos.filter((p) => p.categoria === filtroCategoria);
  }, [productos, filtroCategoria]);

  // Cálculos del carrito: descuento automático y ahorro solo si hay cliente registrado
  const resumenCarrito = useMemo(() => {
    let subtotalBruto = 0;
    let totalDescuento = 0;
    let totalItbms = 0;

    const itemsCalculados = carrito.map((item) => {
      const bruto = item.precioBase * item.cantidad;
      const pctDesc = clienteSeleccionado ? item.descuentoPct : 0;
      const montoDesc = bruto * (pctDesc / 100);
      const netoTrasDesc = bruto - montoDesc;
      const montoItbms = netoTrasDesc * (item.itbmsPct / 100);
      const totalLinea = netoTrasDesc + montoItbms;

      subtotalBruto += bruto;
      totalDescuento += montoDesc;
      totalItbms += montoItbms;

      return {
        ...item,
        pctDesc,
        bruto,
        montoDesc,
        netoTrasDesc,
        montoItbms,
        totalLinea,
      };
    });

    const totalPagar = subtotalBruto - totalDescuento + totalItbms;
    const ahorroCliente = clienteSeleccionado ? totalDescuento : 0;

    return {
      itemsCalculados,
      subtotalBruto,
      totalDescuento,
      totalItbms,
      totalPagar,
      ahorroCliente,
    };
  }, [carrito, clienteSeleccionado]);

  const vueltoCalculado = useMemo(() => {
    const recibido = parseFloat(efectivoRecibido);
    if (Number.isNaN(recibido)) return 0;
    return Math.max(0, recibido - resumenCarrito.totalPagar);
  }, [efectivoRecibido, resumenCarrito.totalPagar]);

  const mostrarMensaje = (msg) => {
    setAlertaPermiso("");
    setMensajeEstado(msg);
  };

  const agregarAlCarrito = (producto) => {
    if (producto.stock <= 0) {
      mostrarMensaje(`Sin existencias para "${producto.nombre}".`);
      return;
    }

    setCarrito((prev) => {
      const existente = prev.find((i) => i.productoId === producto.id);
      if (existente) {
        if (existente.cantidad + 1 > producto.stock) {
          mostrarMensaje(
            `Solo hay ${producto.stock} unidades disponibles de "${producto.nombre}".`
          );
          return prev;
        }
        return prev.map((i) =>
          i.productoId === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productoId: producto.id,
          codigo: producto.codigo,
          nombre: producto.nombre,
          categoria: producto.categoria,
          precioBase: producto.precio,
          descuentoPct: producto.descuentoClientePct,
          itbmsPct: producto.itbmsPct,
          cantidad: 1,
        },
      ];
    });
    setMensajeEstado("");
  };

  const cambiarCantidadCarrito = (productoId, delta) => {
    const prod = productos.find((p) => p.id === productoId);
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.productoId !== productoId) return item;
          const nuevaCant = item.cantidad + delta;
          if (nuevaCant <= 0) return null;
          if (prod && nuevaCant > prod.stock) {
            mostrarMensaje(`Stock máximo de ${prod.nombre}: ${prod.stock}.`);
            return item;
          }
          return { ...item, cantidad: nuevaCant };
        })
        .filter(Boolean)
    );
  };

  const buscarPorCodigoBarras = () => {
    const limpio = codigoEscaneado.trim();
    if (!limpio) return;
    const encontrado = productos.find(
      (p) =>
        p.codigo.toLowerCase() === limpio.toLowerCase() ||
        p.nombre.toLowerCase().includes(limpio.toLowerCase())
    );
    if (!encontrado) {
      mostrarMensaje(`No se encontró producto con código/texto "${limpio}".`);
      return;
    }
    agregarAlCarrito(encontrado);
    setCodigoEscaneado("");
  };

  const confirmarVenta = () => {
    if (resumenCarrito.itemsCalculados.length === 0) {
      mostrarMensaje("Agrega al menos un producto al carrito antes de cobrar.");
      return;
    }

    if (metodoPago === "CREDITO" && !clienteSeleccionado) {
      mostrarMensaje(
        "Las ventas a crédito solo están permitidas para clientes registrados."
      );
      return;
    }

    if (metodoPago === "EFECTIVO") {
      const recibido = parseFloat(efectivoRecibido);
      if (Number.isNaN(recibido) || recibido < resumenCarrito.totalPagar) {
        mostrarMensaje(
          `El efectivo recibido debe ser igual o mayor a ${money(
            resumenCarrito.totalPagar
          )}.`
        );
        return;
      }
    }

    // Descontar inventario
    setProductos((prev) =>
      prev.map((prod) => {
        const itemVend = resumenCarrito.itemsCalculados.find(
          (i) => i.productoId === prod.id
        );
        if (!itemVend) return prod;
        return {
          ...prod,
          stock: Math.max(0, prod.stock - itemVend.cantidad),
        };
      })
    );

    const folio = `JMA-${Date.now().toString().slice(-6)}`;
    const qrPayload = `QR|${folio}|TOTAL:${resumenCarrito.totalPagar.toFixed(
      2
    )}|YAPPY:${configTienda.yappyNumero}`;

    const nuevaVenta = {
      id: `v-${Date.now()}`,
      folio,
      qrPayload,
      fecha: new Date().toISOString(),
      fechaLegible: new Date().toLocaleString(),
      cajero: usuarioActivo.nombre,
      cliente: clienteSeleccionado
        ? {
            id: clienteSeleccionado.id,
            nombre: clienteSeleccionado.nombre,
            identificacion: clienteSeleccionado.identificacion,
            email: clienteSeleccionado.email,
          }
        : null,
      metodoPago,
      subtotalBruto: resumenCarrito.subtotalBruto,
      totalDescuento: resumenCarrito.totalDescuento,
      ahorroCliente: resumenCarrito.ahorroCliente,
      totalItbms: resumenCarrito.totalItbms,
      totalPagar: resumenCarrito.totalPagar,
      efectivoRecibido:
        metodoPago === "EFECTIVO" ? parseFloat(efectivoRecibido) : 0,
      vuelto: metodoPago === "EFECTIVO" ? vueltoCalculado : 0,
      yappyNumero: metodoPago === "YAPPY" ? configTienda.yappyNumero : null,
      items: resumenCarrito.itemsCalculados,
      devoluciones: [],
    };

    // Si es crédito, registrar deuda y productos acreditados al cliente
    if (metodoPago === "CREDITO" && clienteSeleccionado) {
      const nuevaDeuda = {
        id: `d-${Date.now()}`,
        folioVenta: folio,
        fecha: nuevaVenta.fechaLegible,
        montoOriginal: resumenCarrito.totalPagar,
        saldoRestante: resumenCarrito.totalPagar,
        productosAcreditados: resumenCarrito.itemsCalculados.map((i) => ({
          nombre: i.nombre,
          cantidad: i.cantidad,
          totalLinea: i.totalLinea,
        })),
      };

      setClientes((prev) =>
        prev.map((c) => {
          if (c.id !== clienteSeleccionado.id) return c;
          return {
            ...c,
            saldoPendiente: Number(
              (c.saldoPendiente + resumenCarrito.totalPagar).toFixed(2)
            ),
            deudas: [nuevaDeuda, ...c.deudas],
          };
        })
      );
    }

    setVentas((prev) => [nuevaVenta, ...prev]);
    setReciboActual(nuevaVenta);
    setCarrito([]);
    setEfectivoRecibido("");
    setMensajeEstado(`Venta ${folio} registrada correctamente.`);
  };

  // Permisos de inventario: vendedor sin permiso recibe "Usuario no autorizado"
  const prepararNuevoProducto = () => {
    if (!usuarioActivo.puedeGestionarProductos) {
      setAlertaPermiso("Usuario no autorizado");
      return;
    }
    setAlertaPermiso("");
    setProdIdEdicion(null);
    setProdCodigo("");
    setProdNombre("");
    setProdCategoria("Alimentos");
    setProdPrecio("");
    setProdStock("");
    setProdDescuento("5");
    setProdAplicarItbms(false);
  };

  const prepararEditarProducto = (prod) => {
    if (!usuarioActivo.puedeGestionarProductos) {
      setAlertaPermiso("Usuario no autorizado");
      return;
    }
    setAlertaPermiso("");
    setProdIdEdicion(prod.id);
    setProdCodigo(prod.codigo);
    setProdNombre(prod.nombre);
    setProdCategoria(prod.categoria);
    setProdPrecio(String(prod.precio));
    setProdStock(String(prod.stock));
    setProdDescuento(String(prod.descuentoClientePct));
    setProdAplicarItbms(prod.itbmsPct > 0);
  };

  const guardarProductoInventario = () => {
    if (!usuarioActivo.puedeGestionarProductos) {
      setAlertaPermiso("Usuario no autorizado");
      return;
    }

    const precioNum = parseFloat(prodPrecio);
    const stockNum = parseInt(prodStock, 10);
    const descNum = Math.max(0, Math.min(100, parseFloat(prodDescuento) || 0));
    const itbmsFinal = prodAplicarItbms ? 7 : 0;

    if (!prodNombre.trim() || Number.isNaN(precioNum) || precioNum <= 0) {
      mostrarMensaje("Completa el nombre y un precio válido mayor a 0.");
      return;
    }
    if (Number.isNaN(stockNum) || stockNum < 0) {
      mostrarMensaje("Ingresa una existencia (stock) válida.");
      return;
    }

    if (prodIdEdicion) {
      setProductos((prev) =>
        prev.map((p) =>
          p.id === prodIdEdicion
            ? {
                ...p,
                codigo: prodCodigo.trim() || p.codigo,
                nombre: prodNombre.trim(),
                categoria: prodCategoria,
                precio: precioNum,
                stock: stockNum,
                descuentoClientePct: descNum,
                itbmsPct: itbmsFinal,
              }
            : p
        )
      );
      mostrarMensaje(`Producto "${prodNombre.trim()}" actualizado.`);
    } else {
      const nuevoProd = {
        id: `p-${Date.now()}`,
        codigo: prodCodigo.trim() || `7451${Date.now().toString().slice(-6)}`,
        nombre: prodNombre.trim(),
        categoria: prodCategoria,
        precio: precioNum,
        stock: stockNum,
        descuentoClientePct: descNum,
        itbmsPct: itbmsFinal,
      };
      setProductos((prev) => [nuevoProd, ...prev]);
      mostrarMensaje(`Producto "${nuevoProd.nombre}" agregado al inventario.`);
    }

    setProdIdEdicion(null);
    setProdCodigo("");
    setProdNombre("");
    setProdPrecio("");
    setProdStock("");
  };

  // Devolución por QR: exige usuario y contraseña antes de mostrar productos
  const abrirModalDevolucion = (qrSugerido = "") => {
    setQrDevolucionInput(qrSugerido);
    setDevAuthUser("");
    setDevAuthPass("");
    setDevAuthError("");
    setDevAutorizada(false);
    setVentaParaDevolver(null);
    setCantidadesDevolver({});
    setModalDevolucionVisible(true);
  };

  const validarAccesoDevolucionQR = () => {
    const uClean = devAuthUser.trim().toLowerCase();
    const pClean = devAuthPass.trim();
    const encontrado = usuarios.find(
      (u) => u.usuario.toLowerCase() === uClean && u.password === pClean
    );

    if (!encontrado) {
      setDevAuthError("Usuario o contraseña inválidos para devoluciones.");
      return;
    }

    const textoQR = qrDevolucionInput.trim();
    const ventaBuscada =
      ventas.find(
        (v) =>
          v.qrPayload.toLowerCase() === textoQR.toLowerCase() ||
          v.folio.toLowerCase() === textoQR.toLowerCase() ||
          textoQR.includes(v.folio)
      ) || ventas[0] || null;

    if (!ventaBuscada) {
      setDevAuthError(
        "No hay ventas registradas para ese código QR. Realiza una venta primero."
      );
      return;
    }

    const iniciales = {};
    ventaBuscada.items.forEach((it) => {
      iniciales[it.productoId] = 0;
    });

    setDevAuthError("");
    setDevAutorizada(true);
    setVentaParaDevolver(ventaBuscada);
    setCantidadesDevolver(iniciales);
  };

  const aplicarDevolucionProductos = () => {
    if (!ventaParaDevolver) return;
    let totalDevuelto = 0;
    const detalleDevuelto = [];

    ventaParaDevolver.items.forEach((it) => {
      const cant = parseInt(cantidadesDevolver[it.productoId] || 0, 10);
      const maxPermitido = it.cantidad - (it.devueltoCant || 0);
      if (cant > 0 && cant <= maxPermitido) {
        const unitarioReal = it.totalLinea / it.cantidad;
        const subtotalItemDev = unitarioReal * cant;
        totalDevuelto += subtotalItemDev;
        detalleDevuelto.push({
          productoId: it.productoId,
          nombre: it.nombre,
          cantidad: cant,
          monto: subtotalItemDev,
        });
      }
    });

    if (detalleDevuelto.length === 0) {
      setDevAuthError("Selecciona al menos 1 unidad válida para devolver.");
      return;
    }

    // Reponer inventario
    setProductos((prev) =>
      prev.map((prod) => {
        const devItem = detalleDevuelto.find((d) => d.productoId === prod.id);
        if (!devItem) return prod;
        return { ...prod, stock: prod.stock + devItem.cantidad };
      })
    );

    // Actualizar cantidades devueltas en la venta
    setVentas((prev) =>
      prev.map((v) => {
        if (v.id !== ventaParaDevolver.id) return v;
        return {
          ...v,
          items: v.items.map((it) => {
            const devItem = detalleDevuelto.find(
              (d) => d.productoId === it.productoId
            );
            if (!devItem) return it;
            return {
              ...it,
              devueltoCant: (it.devueltoCant || 0) + devItem.cantidad,
            };
          }),
          devoluciones: [
            ...v.devoluciones,
            {
              fecha: new Date().toLocaleString(),
              autorizadoPor: devAuthUser.trim(),
              totalDevuelto,
              detalleDevuelto,
            },
          ],
        };
      })
    );

    setModalDevolucionVisible(false);
    mostrarMensaje(
      `Devolución procesada en ${ventaParaDevolver.folio} por ${money(
        totalDevuelto
      )}. Inventario actualizado.`
    );
  };

  // Clientes y abonos de deuda
  const registrarCliente = () => {
    if (!nuevoCliId.trim() || !nuevoCliNombre.trim()) {
      mostrarMensaje("Ingresa identificación (cédula/pasaporte) y nombre.");
      return;
    }
    const cli = {
      id: `c-${Date.now()}`,
      identificacion: nuevoCliId.trim(),
      nombre: nuevoCliNombre.trim(),
      email: nuevoCliEmail.trim() || "sin-correo@jma.com",
      saldoPendiente: 0,
      deudas: [],
    };
    setClientes((prev) => [cli, ...prev]);
    setClienteSeleccionadoId(cli.id);
    setClienteDeudaActivaId(cli.id);
    setNuevoCliId("");
    setNuevoCliNombre("");
    setNuevoCliEmail("");
    mostrarMensaje(`Cliente "${cli.nombre}" registrado.`);
  };

  const registrarAbonoDeuda = () => {
    const cli = clientes.find((c) => c.id === clienteDeudaActivaId);
    const abono = parseFloat(montoAbono);
    if (!cli) {
      mostrarMensaje("Selecciona un cliente con deuda.");
      return;
    }
    if (cli.saldoPendiente <= 0) {
      mostrarMensaje(`${cli.nombre} no tiene saldo pendiente.`);
      return;
    }
    if (Number.isNaN(abono) || abono <= 0) {
      mostrarMensaje("Ingresa un monto de abono válido.");
      return;
    }

    const abonoEfectivo = Math.min(abono, cli.saldoPendiente);
    const nuevoSaldo = Number((cli.saldoPendiente - abonoEfectivo).toFixed(2));
    const cancelada = nuevoSaldo <= 0.009;

    const productosDeuda = cli.deudas.flatMap((d) => d.productosAcreditados);

    setClientes((prev) =>
      prev.map((c) => {
        if (c.id !== cli.id) return c;
        let restanteAbono = abonoEfectivo;
        const deudasActualizadas = c.deudas
          .map((d) => {
            if (restanteAbono <= 0) return d;
            const desc = Math.min(d.saldoRestante, restanteAbono);
            restanteAbono -= desc;
            return {
              ...d,
              saldoRestante: Number((d.saldoRestante - desc).toFixed(2)),
            };
          })
          .filter((d) => d.saldoRestante > 0.009);

        return {
          ...c,
          saldoPendiente: cancelada ? 0 : nuevoSaldo,
          deudas: cancelada ? [] : deudasActualizadas,
        };
      })
    );

    setMontoAbono("");

    if (cancelada) {
      // Comprobante de cancelación SIN código QR
      setComprobanteCancelacion({
        folio: `CANC-${Date.now().toString().slice(-6)}`,
        fecha: new Date().toLocaleString(),
        clienteNombre: cli.nombre,
        clienteId: cli.identificacion,
        clienteEmail: cli.email,
        montoCancelado: abonoEfectivo,
        productosAcreditados: productosDeuda,
        sinQR: true,
      });
      mostrarMensaje(
        `Deuda de ${cli.nombre} cancelada. Comprobante generado sin QR.`
      );
    } else {
      mostrarMensaje(
        `Abono de ${money(abonoEfectivo)} aplicado a ${
          cli.nombre
        }. Saldo restante: ${money(nuevoSaldo)}.`
      );
    }
  };

  // Vendedores (máx. 5)
  const agregarVendedor = () => {
    if (usuarioActivo.rol !== "ADMIN") {
      setAlertaPermiso("Usuario no autorizado");
      return;
    }
    if (vendedoresRegistrados.length >= MAX_VENDEDORES) {
      mostrarMensaje(
        `Límite alcanzado: solo se permiten hasta ${MAX_VENDEDORES} vendedores.`
      );
      return;
    }
    if (!nuevoVendNombre.trim() || !nuevoVendUsuario.trim() || !nuevoVendPass.trim()) {
      mostrarMensaje("Completa nombre, usuario y contraseña para el vendedor.");
      return;
    }
    const existeUser = usuarios.some(
      (u) => u.usuario.toLowerCase() === nuevoVendUsuario.trim().toLowerCase()
    );
    if (existeUser) {
      mostrarMensaje("Ese nombre de usuario ya existe.");
      return;
    }

    const nuevoV = {
      id: `u-v-${Date.now()}`,
      nombre: nuevoVendNombre.trim(),
      usuario: nuevoVendUsuario.trim(),
      password: nuevoVendPass.trim(),
      rol: "VENDEDOR",
      puedeGestionarProductos: nuevoVendPermisoProd,
    };

    setUsuarios((prev) => [...prev, nuevoV]);
    setNuevoVendNombre("");
    setNuevoVendUsuario("");
    setNuevoVendPass("");
    setNuevoVendPermisoProd(false);
    mostrarMensaje(`Vendedor "${nuevoV.nombre}" agregado.`);
  };

  const iniciarSesionUsuario = () => {
    const encontrado = usuarios.find(
      (u) =>
        u.usuario.toLowerCase() === loginUser.trim().toLowerCase() &&
        u.password === loginPass.trim()
    );
    if (!encontrado) {
      setLoginError("Usuario o contraseña incorrectos.");
      return;
    }
    setUsuarioActivo(encontrado);
    setLoginUser("");
    setLoginPass("");
    setLoginError("");
    setAlertaPermiso("");
    setModalLoginVisible(false);
    mostrarMensaje(`Sesión iniciada como ${encontrado.nombre}.`);
  };

  // Reportes por Día, Semana, Mes y Año
  const ventasFiltradasPeriodo = useMemo(() => {
    const ahora = new Date();
    return ventas.filter((v) => {
      const fv = new Date(v.fecha);
      if (configTienda.periodoReporte === "DIA") {
        return fv.toDateString() === ahora.toDateString();
      }
      if (configTienda.periodoReporte === "SEMANA") {
        const diffDias = (ahora - fv) / (1000 * 60 * 60 * 24);
        return diffDias <= 7;
      }
      if (configTienda.periodoReporte === "MES") {
        return (
          fv.getMonth() === ahora.getMonth() &&
          fv.getFullYear() === ahora.getFullYear()
        );
      }
      return fv.getFullYear() === ahora.getFullYear();
    });
  }, [ventas, configTienda.periodoReporte]);

  const metricasReporte = useMemo(() => {
    const totalVentas = ventasFiltradasPeriodo.reduce(
      (acc, v) => acc + v.totalPagar,
      0
    );
    const totalAhorros = ventasFiltradasPeriodo.reduce(
      (acc, v) => acc + (v.ahorroCliente || 0),
      0
    );
    const totalItbmsRecaudado = ventasFiltradasPeriodo.reduce(
      (acc, v) => acc + (v.totalItbms || 0),
      0
    );
    return {
      cantidad: ventasFiltradasPeriodo.length,
      totalVentas,
      totalAhorros,
      totalItbmsRecaudado,
    };
  }, [ventasFiltradasPeriodo]);

  const compartirRecibo = async (recibo) => {
    if (!recibo) return;
    const lineas = recibo.items
      .map(
        (i) =>
          `- ${i.nombre} x${i.cantidad} (${money(i.totalLinea)})`
      )
      .join("\n");
    const texto = [
      `${configTienda.nombreNegocio} (${configTienda.ruc})`,
      `Folio: ${recibo.folio} | Fecha: ${recibo.fechaLegible}`,
      recibo.cliente
        ? `Cliente: ${recibo.cliente.nombre} (${recibo.cliente.identificacion}) | Correo: ${recibo.cliente.email}`
        : "Cliente: Consumidor final",
      `Pago: ${recibo.metodoPago}${
        recibo.metodoPago === "YAPPY" ? ` (Yappy ${recibo.yappyNumero})` : ""
      }`,
      "--- Detalle ---",
      lineas,
      configTienda.mostrarAhorroEnRecibo
        ? `Ahorro cliente: ${money(recibo.ahorroCliente)}`
        : null,
      `ITBMS: ${money(recibo.totalItbms)}`,
      `TOTAL: ${money(recibo.totalPagar)}`,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await Share.share({ message: texto });
    } catch {
      mostrarMensaje("No se pudo abrir el menú de compartir.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Encabezado principal */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoBadgeText}>{configTienda.logoTexto}</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>{configTienda.nombreNegocio}</Text>
            <Text style={styles.headerSubtitle}>
              {usuarioActivo.nombre} · {usuarioActivo.rol}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.btnSwitchUser}
          onPress={() => {
            setLoginError("");
            setModalLoginVisible(true);
          }}
        >
          <Text style={styles.btnSwitchUserText}>Cambiar usuario</Text>
        </TouchableOpacity>
      </View>

      {/* Banners de estado o permiso denegado */}
      {alertaPermiso ? (
        <View style={styles.alertUnauthorized}>
          <Text style={styles.alertUnauthorizedText}>{alertaPermiso}</Text>
          <TouchableOpacity onPress={() => setAlertaPermiso("")}>
            <Text style={styles.alertClose}>X</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {mensajeEstado ? (
        <View style={styles.statusBanner}>
          <Text style={styles.statusBannerText}>{mensajeEstado}</Text>
          <TouchableOpacity onPress={() => setMensajeEstado("")}>
            <Text style={styles.statusClose}>X</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Barra de navegación inferior / superior */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.navBar}
      >
        {[
          { key: "VENTA", label: "Caja / Venta" },
          { key: "INVENTARIO", label: "Inventario" },
          { key: "CLIENTES", label: "Clientes y Deudas" },
          { key: "REPORTES", label: "Informes" },
          { key: "AJUSTES", label: "Vendedores y Recibo" },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.navItem, tab === item.key && styles.navItemActive]}
            onPress={() => {
              setAlertaPermiso("");
              setTab(item.key);
            }}
          >
            <Text
              style={[
                styles.navText,
                tab === item.key && styles.navTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* ================= PESTAÑA VENTA ================= */}
        {tab === "VENTA" && (
          <View>
            {/* Escáner / código de barras + botón devolución QR */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Código de barras / Búsqueda rápida</Text>
              <View style={styles.rowGap}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Ej. 7451001001 o Arroz"
                  value={codigoEscaneado}
                  onChangeText={setCodigoEscaneado}
                />
                <TouchableOpacity
                  style={styles.btnPrimary}
                  onPress={buscarPorCodigoBarras}
                >
                  <Text style={styles.btnText}>Escanear / Agregar</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.btnOutline, { marginTop: 10 }]}
                onPress={() => abrirModalDevolucion("")}
              >
                <Text style={styles.btnOutlineText}>
                  Devolución por QR (Requiere Usuario y Contraseña)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Cliente registrado para descuento y crédito */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Cliente (Descuento automático y Crédito)
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  style={[
                    styles.chip,
                    !clienteSeleccionadoId && styles.chipActive,
                  ]}
                  onPress={() => setClienteSeleccionadoId(null)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      !clienteSeleccionadoId && styles.chipTextActive,
                    ]}
                  >
                    Consumidor Final (Sin desc.)
                  </Text>
                </TouchableOpacity>
                {clientes.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.chip,
                      clienteSeleccionadoId === c.id && styles.chipActive,
                    ]}
                    onPress={() => setClienteSeleccionadoId(c.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        clienteSeleccionadoId === c.id && styles.chipTextActive,
                      ]}
                    >
                      {c.nombre} ({c.identificacion})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {clienteSeleccionado ? (
                <Text style={styles.helperText}>
                  Cliente activo: {clienteSeleccionado.nombre} · Saldo deudor:{" "}
                  {money(clienteSeleccionado.saldoPendiente)}
                </Text>
              ) : (
                <Text style={styles.helperText}>
                  Los descuentos por cliente y las ventas a crédito aplican solo
                  a clientes registrados.
                </Text>
              )}
            </View>

            {/* Filtro categorías y catálogo */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Catálogo por categoría</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 10 }}
              >
                {["TODOS", ...CATEGORIAS_PRODUCTO].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.chip,
                      filtroCategoria === cat && styles.chipActive,
                    ]}
                    onPress={() => setFiltroCategoria(cat)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        filtroCategoria === cat && styles.chipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {productosFiltrados.map((prod) => (
                <TouchableOpacity
                  key={prod.id}
                  style={styles.prodRow}
                  onPress={() => agregarAlCarrito(prod)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.prodName}>{prod.nombre}</Text>
                    <Text style={styles.prodMeta}>
                      {prod.categoria} · Stock: {prod.stock} · ITBMS:{" "}
                      {prod.itbmsPct}% · Desc. cliente: {prod.descuentoClientePct}%
                    </Text>
                  </View>
                  <Text style={styles.prodPrice}>{money(prod.precio)}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Carrito y método de pago */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Carrito ({resumenCarrito.itemsCalculados.length} ítems)
              </Text>

              {resumenCarrito.itemsCalculados.length === 0 ? (
                <Text style={styles.emptyText}>El carrito está vacío.</Text>
              ) : (
                resumenCarrito.itemsCalculados.map((item) => (
                  <View key={item.productoId} style={styles.cartItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.prodName}>{item.nombre}</Text>
                      <Text style={styles.prodMeta}>
                        {money(item.precioBase)} c/u · Desc:{" "}
                        {money(item.montoDesc)} · ITBMS: {money(item.montoItbms)}
                      </Text>
                    </View>
                    <View style={styles.qtyControls}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => cambiarCantidadCarrito(item.productoId, -1)}
                      >
                        <Text style={styles.qtyBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyText}>{item.cantidad}</Text>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => cambiarCantidadCarrito(item.productoId, 1)}
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.cartLineTotal}>
                      {money(item.totalLinea)}
                    </Text>
                  </View>
                ))
              )}

              <View style={styles.divider} />
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Subtotal:</Text>
                <Text style={styles.summaryValue}>
                  {money(resumenCarrito.subtotalBruto)}
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Ahorro cliente:</Text>
                <Text style={[styles.summaryValue, { color: "#15803D" }]}>
                  -{money(resumenCarrito.ahorroCliente)}
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>ITBMS:</Text>
                <Text style={styles.summaryValue}>
                  {money(resumenCarrito.totalItbms)}
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.totalLabel}>Total a pagar:</Text>
                <Text style={styles.totalValue}>
                  {money(resumenCarrito.totalPagar)}
                </Text>
              </View>

              {/* Métodos de pago */}
              <Text style={[styles.cardTitle, { marginTop: 12 }]}>
                Método de pago
              </Text>
              <View style={styles.rowGap}>
                {[
                  { id: "EFECTIVO", label: "Efectivo" },
                  { id: "CREDITO", label: "Crédito" },
                  { id: "YAPPY", label: "Yappy" },
                ].map((mp) => (
                  <TouchableOpacity
                    key={mp.id}
                    style={[
                      styles.payOption,
                      metodoPago === mp.id && styles.payOptionActive,
                    ]}
                    onPress={() => setMetodoPago(mp.id)}
                  >
                    <Text
                      style={[
                        styles.payOptionText,
                        metodoPago === mp.id && styles.payOptionTextActive,
                      ]}
                    >
                      {mp.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {metodoPago === "EFECTIVO" && (
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.label}>Efectivo recibido ($)</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="0.00"
                    value={efectivoRecibido}
                    onChangeText={setEfectivoRecibido}
                  />
                  <Text style={styles.vueltoText}>
                    Vuelto / Cambio: {money(vueltoCalculado)}
                  </Text>
                </View>
              )}

              {metodoPago === "CREDITO" && (
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.helperText}>
                    {clienteSeleccionado
                      ? `Se acreditará a ${clienteSeleccionado.nombre} (${clienteSeleccionado.identificacion}).`
                      : "Selecciona un cliente registrado para habilitar el crédito."}
                  </Text>
                </View>
              )}

              {metodoPago === "YAPPY" && (
                <View style={styles.yappyBox}>
                  <Text style={styles.yappyTitle}>
                    Cobro Yappy · Número {configTienda.yappyNumero}
                  </Text>
                  <QRVisual
                    payload={`YAPPY|${configTienda.yappyNumero}|${resumenCarrito.totalPagar.toFixed(
                      2
                    )}`}
                    size={128}
                  />
                </View>
              )}

              <TouchableOpacity
                style={[styles.btnSuccess, { marginTop: 14 }]}
                onPress={confirmarVenta}
              >
                <Text style={styles.btnText}>
                  Confirmar cobro ({money(resumenCarrito.totalPagar)})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ================= PESTAÑA INVENTARIO ================= */}
        {tab === "INVENTARIO" && (
          <View>
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>
                  {prodIdEdicion ? "Editar producto" : "Agregar producto"}
                </Text>
                <TouchableOpacity
                  style={styles.btnSecondary}
                  onPress={prepararNuevoProducto}
                >
                  <Text style={styles.btnText}>Limpiar / Nuevo</Text>
                </TouchableOpacity>
              </View>

              {!usuarioActivo.puedeGestionarProductos && (
                <Text style={styles.warningText}>
                  Tu usuario actual ({usuarioActivo.usuario}) no tiene permiso
                  para agregar o actualizar productos.
                </Text>
              )}

              <Text style={styles.label}>Código de barras</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. 7451001005"
                value={prodCodigo}
                onChangeText={setProdCodigo}
              />

              <Text style={styles.label}>Nombre del producto</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Aceite Vegetal 900ml"
                value={prodNombre}
                onChangeText={setProdNombre}
              />

              <Text style={styles.label}>Categoría</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 8 }}
              >
                {CATEGORIAS_PRODUCTO.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.chip,
                      prodCategoria === cat && styles.chipActive,
                    ]}
                    onPress={() => {
                      setProdCategoria(cat);
                      setProdAplicarItbms(CATEGORIAS_CON_ITBMS.has(cat));
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        prodCategoria === cat && styles.chipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.rowGap}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Precio ($)</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="0.00"
                    value={prodPrecio}
                    onChangeText={setProdPrecio}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Stock inicial</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="0"
                    value={prodStock}
                    onChangeText={setProdStock}
                  />
                </View>
              </View>

              <View style={styles.rowGap}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Descuento cliente (%)</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="5"
                    value={prodDescuento}
                    onChangeText={setProdDescuento}
                  />
                </View>
                <View style={{ flex: 1, justifyContent: "flex-end" }}>
                  <TouchableOpacity
                    style={[
                      styles.payOption,
                      prodAplicarItbms && styles.payOptionActive,
                      { marginBottom: 8 },
                    ]}
                    onPress={() => setProdAplicarItbms((v) => !v)}
                  >
                    <Text
                      style={[
                        styles.payOptionText,
                        prodAplicarItbms && styles.payOptionTextActive,
                      ]}
                    >
                      ITBMS: {prodAplicarItbms ? "7% Activo" : "Opcional / 0%"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={guardarProductoInventario}
              >
                <Text style={styles.btnText}>
                  {prodIdEdicion ? "Actualizar producto" : "Guardar producto"}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Listado de inventario</Text>
              {productos.map((prod) => (
                <View key={prod.id} style={styles.prodRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.prodName}>{prod.nombre}</Text>
                    <Text style={styles.prodMeta}>
                      {prod.categoria} · Cód: {prod.codigo} · Stock: {prod.stock} ·
                      ITBMS: {prod.itbmsPct}% · Desc: {prod.descuentoClientePct}%
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.prodPrice}>{money(prod.precio)}</Text>
                    <TouchableOpacity
                      style={styles.btnSmall}
                      onPress={() => prepararEditarProducto(prod)}
                    >
                      <Text style={styles.btnSmallText}>Editar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ================= PESTAÑA CLIENTES Y DEUDAS ================= */}
        {tab === "CLIENTES" && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Registrar cliente</Text>
              <Text style={styles.label}>
                Cédula panameña o identificación extranjera
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. 8-900-1122 o PA-123456"
                value={nuevoCliId}
                onChangeText={setNuevoCliId}
              />
              <Text style={styles.label}>Nombre completo</Text>
              <TextInput
                style={styles.input}
                placeholder="Nombre del cliente"
                value={nuevoCliNombre}
                onChangeText={setNuevoCliNombre}
              />
              <Text style={styles.label}>Correo electrónico (para recibos)</Text>
              <TextInput
                style={styles.input}
                placeholder="cliente@correo.com"
                keyboardType="email-address"
                value={nuevoCliEmail}
                onChangeText={setNuevoCliEmail}
              />
              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={registrarCliente}
              >
                <Text style={styles.btnText}>Guardar cliente</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Control de deudas y abonos (sin QR de cancelación)
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 10 }}
              >
                {clientes.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.chip,
                      clienteDeudaActivaId === c.id && styles.chipActive,
                    ]}
                    onPress={() => setClienteDeudaActivaId(c.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        clienteDeudaActivaId === c.id && styles.chipTextActive,
                      ]}
                    >
                      {c.nombre} ({money(c.saldoPendiente)})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {(() => {
                const cliDeuda = clientes.find(
                  (c) => c.id === clienteDeudaActivaId
                );
                if (!cliDeuda) return null;
                const itemsAcreditados = cliDeuda.deudas.flatMap(
                  (d) => d.productosAcreditados
                );

                return (
                  <View>
                    <Text style={styles.summaryLine}>
                      Saldo pendiente de {cliDeuda.nombre}:{" "}
                      <Text style={styles.totalValue}>
                        {money(cliDeuda.saldoPendiente)}
                      </Text>
                    </Text>

                    <Text style={[styles.label, { marginTop: 8 }]}>
                      Productos acreditados pendientes:
                    </Text>
                    {itemsAcreditados.length === 0 ? (
                      <Text style={styles.emptyText}>
                        Sin productos acreditados pendientes.
                      </Text>
                    ) : (
                      itemsAcreditados.map((pa, idx) => (
                        <Text key={idx} style={styles.prodMeta}>
                          • {pa.nombre} x{pa.cantidad} — {money(pa.totalLinea)}
                        </Text>
                      ))
                    )}

                    <Text style={[styles.label, { marginTop: 10 }]}>
                      Monto a abonar ($)
                    </Text>
                    <View style={styles.rowGap}>
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        keyboardType="numeric"
                        placeholder="0.00"
                        value={montoAbono}
                        onChangeText={setMontoAbono}
                      />
                      <TouchableOpacity
                        style={styles.btnSuccess}
                        onPress={registrarAbonoDeuda}
                      >
                        <Text style={styles.btnText}>Abonar / Cancelar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })()}
            </View>
          </View>
        )}

        {/* ================= PESTAÑA REPORTES ================= */}
        {tab === "REPORTES" && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Informes de ventas</Text>
              <View style={styles.rowGap}>
                {[
                  { id: "DIA", label: "Día" },
                  { id: "SEMANA", label: "Semana" },
                  { id: "MES", label: "Mes" },
                  { id: "ANIO", label: "Año" },
                ].map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.chip,
                      configTienda.periodoReporte === p.id && styles.chipActive,
                    ]}
                    onPress={() =>
                      setConfigTienda((prev) => ({
                        ...prev,
                        periodoReporte: p.id,
                      }))
                    }
                  >
                    <Text
                      style={[
                        styles.chipText,
                        configTienda.periodoReporte === p.id &&
                          styles.chipTextActive,
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Ventas</Text>
                  <Text style={styles.statNum}>{metricasReporte.cantidad}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Ingresos</Text>
                  <Text style={styles.statNum}>
                    {money(metricasReporte.totalVentas)}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Ahorros clientes</Text>
                  <Text style={styles.statNum}>
                    {money(metricasReporte.totalAhorros)}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>ITBMS</Text>
                  <Text style={styles.statNum}>
                    {money(metricasReporte.totalItbmsRecaudado)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Historial de ventas y QR</Text>
              {ventasFiltradasPeriodo.length === 0 ? (
                <Text style={styles.emptyText}>
                  No hay ventas en el período seleccionado.
                </Text>
              ) : (
                ventasFiltradasPeriodo.map((v) => (
                  <View key={v.id} style={styles.ventaRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.prodName}>
                        {v.folio} · {money(v.totalPagar)} ({v.metodoPago})
                      </Text>
                      <Text style={styles.prodMeta}>
                        {v.fechaLegible} · Cajero: {v.cajero}
                      </Text>
                      <Text style={styles.prodMeta}>QR: {v.qrPayload}</Text>
                    </View>
                    <View style={{ gap: 6 }}>
                      <TouchableOpacity
                        style={styles.btnSmall}
                        onPress={() => setReciboActual(v)}
                      >
                        <Text style={styles.btnSmallText}>Recibo</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.btnSmall, { backgroundColor: "#B45309" }]}
                        onPress={() => abrirModalDevolucion(v.qrPayload)}
                      >
                        <Text style={styles.btnSmallText}>Devolver</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* ================= PESTAÑA VENDEDORES Y RECIBO ================= */}
        {tab === "AJUSTES" && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Vendedores registrados ({vendedoresRegistrados.length}/
                {MAX_VENDEDORES})
              </Text>
              {vendedoresRegistrados.map((v) => (
                <Text key={v.id} style={styles.prodMeta}>
                  • {v.nombre} (usuario: {v.usuario}) · Permiso productos:{" "}
                  {v.puedeGestionarProductos ? "Sí" : "No"}
                </Text>
              ))}

              <Text style={[styles.label, { marginTop: 10 }]}>
                Agregar vendedor (solo Admin)
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Nombre del vendedor"
                value={nuevoVendNombre}
                onChangeText={setNuevoVendNombre}
              />
              <TextInput
                style={styles.input}
                placeholder="Usuario (ej. vendedor2)"
                value={nuevoVendUsuario}
                onChangeText={setNuevoVendUsuario}
              />
              <TextInput
                style={styles.input}
                placeholder="Contraseña"
                secureTextEntry
                value={nuevoVendPass}
                onChangeText={setNuevoVendPass}
              />
              <TouchableOpacity
                style={[
                  styles.payOption,
                  nuevoVendPermisoProd && styles.payOptionActive,
                  { marginBottom: 10 },
                ]}
                onPress={() => setNuevoVendPermisoProd((p) => !p)}
              >
                <Text
                  style={[
                    styles.payOptionText,
                    nuevoVendPermisoProd && styles.payOptionTextActive,
                  ]}
                >
                  Permiso agregar/actualizar productos:{" "}
                  {nuevoVendPermisoProd ? "Permitido" : "Restringido"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={agregarVendedor}
              >
                <Text style={styles.btnText}>Registrar vendedor</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Personalización de recibo</Text>
              <Text style={styles.label}>Nombre del negocio</Text>
              <TextInput
                style={styles.input}
                value={configTienda.nombreNegocio}
                onChangeText={(txt) =>
                  setConfigTienda((prev) => ({ ...prev, nombreNegocio: txt }))
                }
              />
              <Text style={styles.label}>Texto de logo / insignia</Text>
              <TextInput
                style={styles.input}
                maxLength={5}
                value={configTienda.logoTexto}
                onChangeText={(txt) =>
                  setConfigTienda((prev) => ({
                    ...prev,
                    logoTexto: txt.toUpperCase(),
                  }))
                }
              />
              <Text style={styles.label}>Número Yappy</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={configTienda.yappyNumero}
                onChangeText={(txt) =>
                  setConfigTienda((prev) => ({ ...prev, yappyNumero: txt }))
                }
              />
              <TouchableOpacity
                style={[
                  styles.payOption,
                  configTienda.mostrarAhorroEnRecibo && styles.payOptionActive,
                ]}
                onPress={() =>
                  setConfigTienda((prev) => ({
                    ...prev,
                    mostrarAhorroEnRecibo: !prev.mostrarAhorroEnRecibo,
                  }))
                }
              >
                <Text
                  style={[
                    styles.payOptionText,
                    configTienda.mostrarAhorroEnRecibo &&
                      styles.payOptionTextActive,
                  ]}
                >
                  Mostrar ahorro total en recibo:{" "}
                  {configTienda.mostrarAhorroEnRecibo ? "Sí" : "No"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* MODAL CAMBIAR USUARIO */}
      <Modal visible={modalLoginVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Iniciar sesión</Text>
            <Text style={styles.helperText}>
              Admin: admin / 123 · Vendedor 1: vendedor1 / 111
            </Text>
            <Text style={styles.label}>Usuario</Text>
            <TextInput
              style={styles.input}
              placeholder="Usuario"
              value={loginUser}
              onChangeText={setLoginUser}
            />
            <Text style={styles.label}>Contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Contraseña"
              secureTextEntry
              value={loginPass}
              onChangeText={setLoginPass}
            />
            {loginError ? (
              <Text style={styles.warningText}>{loginError}</Text>
            ) : null}
            <View style={styles.rowGap}>
              <TouchableOpacity
                style={[styles.btnOutline, { flex: 1 }]}
                onPress={() => setModalLoginVisible(false)}
              >
                <Text style={styles.btnOutlineText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, { flex: 1 }]}
                onPress={iniciarSesionUsuario}
              >
                <Text style={styles.btnText}>Entrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL DEVOLUCIÓN POR QR CON CONTRASEÑA */}
      <Modal visible={modalDevolucionVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalCard}>
              <Text style={styles.cardTitle}>
                Devolución por QR (Autorización requerida)
              </Text>

              {!devAutorizada ? (
                <View>
                  <Text style={styles.label}>Código QR o folio de venta</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. QR|JMA-123456... o JMA-123456"
                    value={qrDevolucionInput}
                    onChangeText={setQrDevolucionInput}
                  />
                  <Text style={styles.label}>Usuario autorizado</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Usuario"
                    value={devAuthUser}
                    onChangeText={setDevAuthUser}
                  />
                  <Text style={styles.label}>Contraseña</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Contraseña"
                    secureTextEntry
                    value={devAuthPass}
                    onChangeText={setDevAuthPass}
                  />
                  {devAuthError ? (
                    <Text style={styles.warningText}>{devAuthError}</Text>
                  ) : null}
                  <View style={styles.rowGap}>
                    <TouchableOpacity
                      style={[styles.btnOutline, { flex: 1 }]}
                      onPress={() => setModalDevolucionVisible(false)}
                    >
                      <Text style={styles.btnOutlineText}>Cerrar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btnPrimary, { flex: 1 }]}
                      onPress={validarAccesoDevolucionQR}
                    >
                      <Text style={styles.btnText}>Validar y ver ítems</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View>
                  <Text style={styles.helperText}>
                    Venta: {ventaParaDevolver?.folio} ({ventaParaDevolver?.fechaLegible})
                  </Text>
                  <Text style={[styles.label, { marginTop: 8 }]}>
                    Productos de la venta (selecciona unidades a devolver):
                  </Text>
                  {ventaParaDevolver?.items.map((it) => {
                    const disponibleDev = it.cantidad - (it.devueltoCant || 0);
                    const cantActual = cantidadesDevolver[it.productoId] || 0;
                    return (
                      <View key={it.productoId} style={styles.cartItem}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.prodName}>{it.nombre}</Text>
                          <Text style={styles.prodMeta}>
                            Comprado: {it.cantidad} · Devuelto: {it.devueltoCant || 0} ·
                            Disp.: {disponibleDev}
                          </Text>
                        </View>
                        <View style={styles.qtyControls}>
                          <TouchableOpacity
                            style={styles.qtyBtn}
                            onPress={() =>
                              setCantidadesDevolver((prev) => ({
                                ...prev,
                                [it.productoId]: Math.max(0, cantActual - 1),
                              }))
                            }
                          >
                            <Text style={styles.qtyBtnText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.qtyText}>{cantActual}</Text>
                          <TouchableOpacity
                            style={styles.qtyBtn}
                            onPress={() =>
                              setCantidadesDevolver((prev) => ({
                                ...prev,
                                [it.productoId]: Math.min(
                                  disponibleDev,
                                  cantActual + 1
                                ),
                              }))
                            }
                          >
                            <Text style={styles.qtyBtnText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                  {devAuthError ? (
                    <Text style={styles.warningText}>{devAuthError}</Text>
                  ) : null}
                  <View style={[styles.rowGap, { marginTop: 12 }]}>
                    <TouchableOpacity
                      style={[styles.btnOutline, { flex: 1 }]}
                      onPress={() => setModalDevolucionVisible(false)}
                    >
                      <Text style={styles.btnOutlineText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btnSuccess, { flex: 1 }]}
                      onPress={aplicarDevolucionProductos}
                    >
                      <Text style={styles.btnText}>Confirmar devolución</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* MODAL COMPROBANTE DE VENTA */}
      <Modal visible={Boolean(reciboActual)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.receiptTitle}>
              {configTienda.logoTexto} · {configTienda.nombreNegocio}
            </Text>
            <Text style={styles.prodMeta}>
              Folio: {reciboActual?.folio} · {reciboActual?.fechaLegible}
            </Text>
            <Text style={styles.prodMeta}>
              Cliente:{" "}
              {reciboActual?.cliente
                ? `${reciboActual.cliente.nombre} (${reciboActual.cliente.identificacion})`
                : "Consumidor final"}
            </Text>
            <Text style={styles.prodMeta}>
              Pago: {reciboActual?.metodoPago}
              {reciboActual?.metodoPago === "EFECTIVO"
                ? ` · Recibido: ${money(
                    reciboActual.efectivoRecibido
                  )} · Vuelto: ${money(reciboActual.vuelto)}`
                : ""}
              {reciboActual?.metodoPago === "YAPPY"
                ? ` · Yappy ${reciboActual.yappyNumero}`
                : ""}
            </Text>

            <View style={styles.divider} />
            {reciboActual?.items.map((it) => (
              <View key={it.productoId} style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>
                  {it.nombre} x{it.cantidad}
                </Text>
                <Text style={styles.summaryValue}>{money(it.totalLinea)}</Text>
              </View>
            ))}
            <View style={styles.divider} />

            {configTienda.mostrarAhorroEnRecibo && (
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Ahorro total cliente:</Text>
                <Text style={[styles.summaryValue, { color: "#15803D" }]}>
                  {money(reciboActual?.ahorroCliente)}
                </Text>
              </View>
            )}
            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>ITBMS:</Text>
              <Text style={styles.summaryValue}>
                {money(reciboActual?.totalItbms)}
              </Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>
                {money(reciboActual?.totalPagar)}
              </Text>
            </View>

            {reciboActual?.qrPayload && (
              <QRVisual payload={reciboActual.qrPayload} size={116} />
            )}

            <View style={[styles.rowGap, { marginTop: 12 }]}>
              <TouchableOpacity
                style={[styles.btnOutline, { flex: 1 }]}
                onPress={() => compartirRecibo(reciboActual)}
              >
                <Text style={styles.btnOutlineText}>Compartir</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, { flex: 1 }]}
                onPress={() => setReciboActual(null)}
              >
                <Text style={styles.btnText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL COMPROBANTE DE CANCELACIÓN DE DEUDA (SIN QR) */}
      <Modal
        visible={Boolean(comprobanteCancelacion)}
        transparent
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.receiptTitle}>
              {configTienda.nombreNegocio} · Deuda Cancelada
            </Text>
            <Text style={styles.prodMeta}>
              Comprobante: {comprobanteCancelacion?.folio} ·{" "}
              {comprobanteCancelacion?.fecha}
            </Text>
            <Text style={styles.prodMeta}>
              Cliente: {comprobanteCancelacion?.clienteNombre} (
              {comprobanteCancelacion?.clienteId})
            </Text>
            <Text style={styles.prodMeta}>
              Correo: {comprobanteCancelacion?.clienteEmail}
            </Text>
            <View style={styles.divider} />
            <Text style={styles.label}>Productos acreditados liquidados:</Text>
            {comprobanteCancelacion?.productosAcreditados.map((pa, idx) => (
              <Text key={idx} style={styles.prodMeta}>
                • {pa.nombre} x{pa.cantidad} — {money(pa.totalLinea)}
              </Text>
            ))}
            <View style={styles.divider} />
            <Text style={styles.totalValue}>
              Monto cancelado: {money(comprobanteCancelacion?.montoCancelado)}
            </Text>
            <Text style={styles.helperText}>
              Comprobante emitido sin código QR.
            </Text>
            <TouchableOpacity
              style={[styles.btnPrimary, { marginTop: 12 }]}
              onPress={() => setComprobanteCancelacion(null)}
            >
              <Text style={styles.btnText}>Listo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },
  header: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  logoBadgeText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  headerSubtitle: {
    color: "#CBD5E1",
    fontSize: 12,
  },
  btnSwitchUser: {
    backgroundColor: "#1E293B",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#475569",
  },
  btnSwitchUserText: {
    color: "#F8FAFC",
    fontSize: 12,
    fontWeight: "600",
  },
  alertUnauthorized: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  alertUnauthorizedText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  alertClose: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
    paddingLeft: 10,
  },
  statusBanner: {
    backgroundColor: "#E0F2FE",
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#BAE6FD",
  },
  statusBannerText: {
    color: "#0369A1",
    fontSize: 13,
    flex: 1,
  },
  statusClose: {
    color: "#0369A1",
    fontWeight: "bold",
    paddingLeft: 10,
  },
  navBar: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    maxHeight: 48,
  },
  navItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  navItemActive: {
    borderBottomColor: "#2563EB",
  },
  navText: {
    color: "#475569",
    fontWeight: "600",
    fontSize: 13,
  },
  navTextActive: {
    color: "#2563EB",
    fontWeight: "700",
  },
  content: {
    flex: 1,
    padding: 12,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 4,
  },
  helperText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 6,
  },
  warningText: {
    color: "#B91C1C",
    fontSize: 12,
    fontWeight: "600",
    marginVertical: 6,
  },
  emptyText: {
    color: "#64748B",
    fontSize: 13,
    fontStyle: "italic",
    paddingVertical: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: "#0F172A",
    backgroundColor: "#F8FAFC",
    marginBottom: 8,
  },
  rowGap: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  chip: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  chipActive: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  chipText: {
    fontSize: 12,
    color: "#334155",
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  prodRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  ventaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    gap: 8,
  },
  prodName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  prodMeta: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  prodPrice: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E293B",
  },
  cartItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 6,
  },
  qtyControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnText: {
    fontWeight: "bold",
    color: "#0F172A",
  },
  qtyText: {
    fontWeight: "700",
    minWidth: 18,
    textAlign: "center",
  },
  cartLineTotal: {
    fontWeight: "700",
    color: "#0F172A",
    minWidth: 58,
    textAlign: "right",
  },
  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 10,
  },
  summaryLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 2,
  },
  summaryLabel: {
    fontSize: 13,
    color: "#475569",
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0F172A",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  totalValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#2563EB",
  },
  vueltoText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#15803D",
    marginTop: 4,
  },
  payOption: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
  },
  payOptionActive: {
    backgroundColor: "#0F172A",
    borderColor: "#0F172A",
  },
  payOptionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
  },
  payOptionTextActive: {
    color: "#FFFFFF",
  },
  yappyBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    alignItems: "center",
  },
  yappyTitle: {
    fontWeight: "700",
    color: "#166534",
    marginBottom: 8,
  },
  qrBox: {
    alignItems: "center",
    marginTop: 8,
  },
  qrCaption: {
    fontSize: 11,
    color: "#475569",
    marginTop: 4,
  },
  btnPrimary: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  btnSecondary: {
    backgroundColor: "#475569",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  btnSuccess: {
    backgroundColor: "#16A34A",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: "center",
  },
  btnOutline: {
    borderWidth: 1,
    borderColor: "#2563EB",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: "center",
  },
  btnOutlineText: {
    color: "#2563EB",
    fontWeight: "700",
    fontSize: 13,
  },
  btnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  btnSmall: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: 4,
  },
  btnSmallText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  statBox: {
    width: "48%",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    padding: 10,
  },
  statLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  statNum: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    justifyContent: "center",
    padding: 14,
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: "center",
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
  },
  receiptTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
});
