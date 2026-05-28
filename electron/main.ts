import { PrismaClient, Prisma } from "@prisma/client";
import { app, BrowserWindow, ipcMain, dialog, protocol, net } from "electron";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import * as fs from "fs";
import AdmZip from "adm-zip";
import bcrypt from "bcryptjs";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// --- 1. CONFIGURACIÓN DE RUTAS E INTELIGENCIA DE BASE DE DATOS ---
const isDev = !app.isPackaged;
process.env.APP_ROOT = path.join(__dirname, "..");

const dbName = "ferreteria.db";
const userDataPath = app.getPath("userData");

// 🔥 FIX HMR-RELOAD: SIEMPRE usar userData para la DB, incluso en DEV.
// Antes, en DEV se usaba "prisma/dev.db" dentro del proyecto, lo cual
// provocaba que Vite detectara cambios en disco (WAL, SHM) con cada
// operación de escritura (guardar cliente, producto, venta, abono) y
// disparara un Hot Module Replacement que recargaba toda la app,
// perdiendo el estado de React y redirigiendo al usuario al inicio.
const finalDbPath = path.join(userDataPath, dbName);

// 🔥 FIX #6: La copia inicial de DB se realiza de forma asíncrona en
// garantizarBaseDeDatos(), llamada como primer paso en app.whenReady().
// El bloque síncrono fs.copyFileSync fue eliminado para no bloquear
// el Event Loop de Electron durante el arranque.

const dbUrl = `file:${finalDbPath}`;
process.env.DATABASE_URL = dbUrl;

// --- 2. INICIALIZACIÓN DE PRISMA ---
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: dbUrl,
    },
  },
});

// 🔥 Utilidad para registrar auditoría
async function registrarAuditoria(
  accion: string,
  entidad: string,
  entidadId: number | null,
  descripcion: string,
  usuarioId?: number | null,
  tx?: any,
) {
  try {
    const db = tx || prisma;
    await db.auditoria.create({
      data: {
        accion,
        entidad,
        entidadId,
        descripcion,
        usuarioId: usuarioId || sesionUsuarioActivo?.id || null,
      },
    });
  } catch (e) {
    console.error("⚠️ Error registrando auditoría (no crítico):", e);
  }
}

// =============================================================================
// 🛡️ SISTEMA DE MIGRACIONES Y CONTROL DE VERSIONES (NUEVO)
// =============================================================================

// 1. Función para obtener la versión actual de la DB
async function obtenerVersionBD(): Promise<number> {
  try {
    const resultado: any = await prisma.$queryRawUnsafe(`PRAGMA user_version;`);
    // SQLite devuelve algo como [{ user_version: 0 }]
    return resultado[0].user_version;
  } catch (error) {
    console.error("Error leyendo versión de BD, asumiendo 0:", error);
    return 0;
  }
}

// 2. Función para actualizar el número de versión
async function setearVersionBD(version: number) {
  await prisma.$executeRawUnsafe(`PRAGMA user_version = ${version};`);
}

// 3. GESTOR PRINCIPAL DE CAMBIOS
async function ejecutarMigraciones() {
  console.log("🛠️ Iniciando Gestor de Migraciones...");

  try {
    const versionActual = await obtenerVersionBD();
    console.log(`📂 Versión actual de la Base de Datos: v${versionActual}`);

    // --- MIGRACIÓN v1: ESTADO INICIAL ---

    if (versionActual < 1) {
      console.log("✨ Estableciendo base de datos inicial como v1.");
      await setearVersionBD(1);
    }

    // --- MIGRACIÓN v2: FK usuarioId en CajaSesion + índice compuesto en Abono ---
    // 🔥 FIX #9 y #12: Agrega la columna usuarioId a CajaSesion (nullable para
    // compatibilidad con registros existentes que no tienen FK) y los índices de
    // rendimiento para recalcularSaldoCliente.
    if (versionActual < 2) {
      console.log("🚀 [Migración v2] Aplicando cambios de schema...");

      // Usar IF NOT EXISTS para que sea idempotente en caso de re-ejecución
      await prisma
        .$executeRawUnsafe(
          `
        ALTER TABLE "CajaSesion" ADD COLUMN "usuarioId" INTEGER REFERENCES "Usuario"("id");
      `,
        )
        .catch((e: any) => {
          // SQLite lanza error si la columna ya existe; lo ignoramos para seguridad
          if (!e.message?.includes("duplicate column")) throw e;
          console.log("   ⚠️ Columna 'usuarioId' ya existía, omitiendo.");
        });

      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "CajaSesion_usuarioId_idx"
        ON "CajaSesion"("usuarioId");
      `);

      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "Abono_clienteId_anulado_ventaId_idx"
        ON "Abono"("clienteId", "anulado", "ventaId");
      `);

      await setearVersionBD(2);
      console.log("✅ [Migración v2] Completada exitosamente.");
    }

    // 🔥 FIX: Cambiar $executeRawUnsafe por $queryRawUnsafe
    await prisma.$queryRawUnsafe(`PRAGMA journal_mode = WAL;`);
    await prisma.$queryRawUnsafe(`PRAGMA synchronous = NORMAL;`); // WAL + NORMAL = seguro y rápido
    await prisma.$queryRawUnsafe(`PRAGMA foreign_keys = ON;`); // integridad referencial
    await prisma.$queryRawUnsafe(`PRAGMA busy_timeout = 5000;`); // espera hasta 5s si BD está bloqueada (respaldo simultáneo)
    /*
    // MIGRACIÓN v2: SIMULACRO DE PRUEBA
    if (versionActual < 2) {
      console.log(
        "🚀 ¡DETECTADA VERSIÓN 2! Iniciando protocolo de migración...",
      );

      // 1. PRUEBA DE RESPALDO
      try {
        const fecha = new Date().toISOString().replace(/[:.]/g, "-");
        // Asegúrate de importar path y fs arriba si no lo tienes en este scope
        const backupPath = path.join(
          app.getPath("userData"),
          `RESPALDO_TEST_${fecha}.db`,
        );

        // Copiamos la DB actual
        fs.copyFileSync(
          path.join(app.getPath("userData"), "ferreteria.db"),
          backupPath,
        );
        console.log("📦 Respaldo de seguridad creado en:", backupPath);
      } catch (errBackup) {
        console.error("⚠️ Falló el respaldo:", errBackup);
      }

      // 2. APLICAR CAMBIO FALSO (Crear una tabla inútil)
      console.log("🛠️ Aplicando cambios en la base de datos...");
      await prisma.$executeRawUnsafe(`
        CREATE TABLE "_TablaTest" (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mensaje TEXT
        );
      `);

      // 3. ACTUALIZAR VERSIÓN
      await setearVersionBD(2);
      console.log("✅ ¡Migración a v2 completada exitosamente!");
    }

    */
  } catch (error) {
    console.error("❌ ERROR CRÍTICO EN MIGRACIÓN:", error);
    dialog.showErrorBox(
      "Error de Actualización",
      "Hubo un error actualizando la base de datos. Contacte a soporte.\n" +
        error,
    );
  }
}
// =============================================================================

// =============================================================================
// 🧹 AUTO-MANTENIMIENTO SILENCIOSO DE BASE DE DATOS
// =============================================================================
async function mantenimientoBaseDeDatos() {
  try {
    // Calcular la fecha límite: hoy menos 180 días
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() - 180);

    // Eliminar SOLO registros de Auditoria con más de 6 meses de antigüedad
    // Ninguna otra tabla es tocada por esta función
    const resultado = await prisma.auditoria.deleteMany({
      where: {
        createdAt: { lt: fechaLimite },
      },
    });

    if (resultado.count > 0) {
      console.log(
        `🧹 [Mantenimiento] ${resultado.count} registros de auditoría antiguos eliminados.`,
      );
      // 🔥 FIX #3: VACUUM eliminado. En modo WAL requiere lock exclusivo y puede
      // bloquear el Event Loop durante segundos en DBs grandes. SQLite gestiona
      // el espacio eficientemente sin VACUUM manual en uso normal.
      console.log("✅ [Mantenimiento] Limpieza completada.");
    } else {
      console.log(
        "✅ [Mantenimiento] Sin registros antiguos de auditoría. No se requiere limpieza.",
      );
    }
  } catch (error) {
    // Error silencioso: el mantenimiento nunca debe impedir el arranque de la app
    console.warn(
      "⚠️ [Mantenimiento] Falló el mantenimiento de BD (no crítico):",
      error,
    );
  }
}
// =============================================================================

// --- 3. VARIABLES PARA VITE Y ELECTRON ---
export const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
export const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
export const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");

export const PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, "public")
  : RENDERER_DIST;

process.env.VITE_PUBLIC = PUBLIC;

let win: BrowserWindow | null = null;

// 🔥 FIX #4: Estado global de sesión activa en el Main Process
// Se establece al hacer login y se usa para validar TODAS las operaciones financieras
let sesionUsuarioActivo: { id: number; nombre: string; rol: string } | null =
  null;

// 🛡️ SESIÓN PERSISTENTE: Ruta del archivo de sesión en disco
// Esto resuelve el problema de sesión volátil cuando el proceso main
// se reinicia (laptop en sleep, hot-reload en dev, etc.)
const sesionFilePath = path.join(app.getPath("userData"), ".session.json");

function persistirSesion(
  usuario: { id: number; nombre: string; rol: string } | null,
) {
  try {
    if (usuario) {
      fs.writeFileSync(sesionFilePath, JSON.stringify(usuario), "utf-8");
    } else {
      if (fs.existsSync(sesionFilePath)) fs.unlinkSync(sesionFilePath);
    }
  } catch (e) {
    console.error("Error persistiendo sesión:", e);
  }
}

async function restaurarSesionDesdeArchivo() {
  try {
    if (!fs.existsSync(sesionFilePath)) return;
    const raw = fs.readFileSync(sesionFilePath, "utf-8");
    const datos = JSON.parse(raw) as {
      id: number;
      nombre: string;
      rol: string;
    };
    if (!datos?.id) return;
    // Verificar que el usuario sigue activo en la BD antes de restaurar
    const usr = await prisma.usuario.findUnique({
      where: { id: datos.id },
      select: { id: true, nombre: true, rol: true, activo: true },
    });
    if (usr && usr.activo) {
      sesionUsuarioActivo = { id: usr.id, nombre: usr.nombre, rol: usr.rol };
      console.log(
        `🔑 [SESIÓN] Restaurada automáticamente: ${usr.nombre} (ID: ${usr.id})`,
      );
    } else {
      // Usuario desactivado o no existe: limpiar el archivo
      persistirSesion(null);
      console.log("🔓 [SESIÓN] No se restauró: usuario inactivo o eliminado.");
    }
  } catch (e) {
    console.error("Error restaurando sesión desde archivo:", e);
  }
}

// 🔒 Helper: verificar si el usuario activo puede ver costos
async function usuarioPuedeVerCostos(): Promise<boolean> {
  if (!sesionUsuarioActivo) return false;
  if (sesionUsuarioActivo.rol === "ADMIN") return true;
  try {
    const usr = await prisma.usuario.findUnique({
      where: { id: sesionUsuarioActivo.id },
      select: { permisos: true },
    });
    const permisos: string[] = JSON.parse(usr?.permisos || "[]");
    return permisos.includes("VER_COSTOS");
  } catch {
    return false;
  }
}

async function recalcularSaldoCliente(
  clienteId: number,
  tx: Omit<
    typeof prisma,
    "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
  >,
): Promise<void> {
  // 1. Crédito total de TODAS las ventas no anuladas (incluyendo PAGADO)
  // 🔥 P13 FIX: Antes solo contaba PENDIENTE/PARCIAL, pero los abonos cuentan TODAS las ventas.
  // Al excluir PAGADO del crédito, el saldo se volvía negativo incorrectamente.
  const creditoVentas = await (tx as any).venta.aggregate({
    where: {
      clienteId,
      anulada: false,
    },
    _sum: { pagoCredito: true },
  });
  // 2. Abonos aplicados a ventas (no anulados, con ventaId)
  const abonosVentas = await (tx as any).abono.aggregate({
    where: {
      clienteId,
      anulado: false,
      ventaId: { not: null },
    },
    _sum: { monto: true },
  });

  // 3. Anticipos/saldo a favor (ventaId = null, no anulados)
  //    Estos hacen el saldo negativo (a favor del cliente)
  const anticipos = await (tx as any).abono.aggregate({
    where: {
      clienteId,
      anulado: false,
      ventaId: null,
    },
    _sum: { monto: true },
  });

  // 4. Saldo canónico con aritmética Decimal exacta (evita errores de float64)
  //    deuda pendiente − lo que ya pagó en abonos − anticipos disponibles
  const saldoCanónico = new Prisma.Decimal(creditoVentas._sum.pagoCredito || 0)
    .minus(new Prisma.Decimal(abonosVentas._sum.monto || 0))
    .minus(new Prisma.Decimal(anticipos._sum.monto || 0));

  await (tx as any).cliente.update({
    where: { id: clienteId },
    data: { saldoActual: saldoCanónico },
  });
}

// --- FUNCIÓN PARA INICIALIZAR DATOS POR DEFECTO (SEEDING) ---
async function inicializarBaseDeDatos() {
  try {
    console.log("🌱 Iniciando verificación de datos base...");

    // 1. USUARIO ADMIN
    const usuarioCount = await prisma.usuario.count();
    if (usuarioCount === 0) {
      const hashedPassword = await bcrypt.hash("123", 10);
      await prisma.usuario.create({
        data: {
          nombre: "Administrador Principal",
          username: "admin",
          password: hashedPassword,
          rol: "ADMIN",
          permisos: JSON.stringify(["TODO"]),
        },
      });
      console.log("✅ Usuario 'admin' creado por defecto.");
    }

    // 2. UNIDAD DE MEDIDA (DEFAULT)
    await prisma.unidadMedida.upsert({
      where: { nombre: "UNIDAD" },
      update: {},
      create: { nombre: "UNIDAD", codigo: "UND" },
    });

    // 3. CATEGORÍA (DEFAULT)
    await prisma.categoria.upsert({
      where: { nombre: "SIN CATEGORIA" },
      update: { activo: true },
      create: { nombre: "SIN CATEGORIA", activo: true },
    });

    // 4. MARCA (DEFAULT)
    await prisma.marca.upsert({
      where: { nombre: "GENERICA" },
      update: { activo: true },
      create: { nombre: "GENERICA", activo: true },
    });

    // 5. CLIENTE CF
    const clienteCF = await prisma.cliente.findFirst({
      where: { nombre: "CF" },
    });

    if (!clienteCF) {
      await prisma.cliente.create({
        data: {
          nombre: "CF",
          direccion: "Ciudad",
          nit: "CF",
          telefono: "00000000",
          limiteCredito: 0,
        },
      });
      console.log("✅ Cliente 'CF' creado por defecto.");
    }

    console.log("✨ Datos base verificados correctamente.");
  } catch (error: any) {
    console.error("❌ Error inicializando datos:", error);
  }
}

// 🔥 NUEVAS FUNCIONES HELPER AL INICIO DEL ARCHIVO

/**
 * Valida que la suma de pagos coincida con el total
 */
function validarPagosMixtos(params: {
  total: number;
  pagoEfectivo: number;
  pagoDeposito: number;
  pagoCredito: number;
  pagoSaldoFavor?: number;
}): { valido: boolean; error?: string } {
  const {
    total,
    pagoEfectivo,
    pagoDeposito,
    pagoCredito,
    pagoSaldoFavor = 0,
  } = params;

  const sumaPagos = pagoEfectivo + pagoDeposito + pagoCredito + pagoSaldoFavor;
  const diferencia = Math.abs(total - sumaPagos);

  if (diferencia > 0.01) {
    // Tolerancia de centavo por redondeo
    return {
      valido: false,
      error: `La suma de pagos (Q${sumaPagos.toFixed(2)}) no coincide con el total (Q${total.toFixed(2)})`,
    };
  }

  if (
    pagoEfectivo < 0 ||
    pagoDeposito < 0 ||
    pagoCredito < 0 ||
    pagoSaldoFavor < 0
  ) {
    return {
      valido: false,
      error: "Los montos de pago no pueden ser negativos",
    };
  }

  return { valido: true };
}

/**
 * Valida que una referencia de depósito no esté duplicada
 */
// 🔥 FIX #5: se agrega parámetro opcional `tx` para poder llamar esta función
// DENTRO de una $transaction y eliminar la race condition entre validación y escritura.
async function validarReferenciaDeposito(
  referencia: string,
  excluirVentaId?: number,
  excluirAbonoId?: number,
  tx?: any, // Cliente de transacción Prisma (opcional)
): Promise<{ valida: boolean; error?: string }> {
  const db = tx || prisma; // Usa tx si está dentro de una transacción

  // ✅ 1. Si la referencia está vacía o es null, es válida
  if (!referencia || referencia.trim() === "") {
    return { valida: true };
  }

  const referenciaLimpia = referencia.trim().toUpperCase();

  // 🔥 2. ANÁLISIS Y FIX: Permitir múltiples "PENDIENTE"
  // Si la referencia es PENDIENTE, saltamos la búsqueda de duplicados.
  // Esto evita que el sistema bloquee nuevos abonos cuando aún no hay boleta.
  if (referenciaLimpia === "PENDIENTE") {
    return { valida: true };
  }

  // 3. Buscar en ventas
  // Mantenemos la lógica original para referencias reales (ej: números de boleta)
  const ventaDuplicada = await db.venta.findFirst({
    where: {
      referenciaBancaria: referenciaLimpia,
      id: excluirVentaId ? { not: excluirVentaId } : undefined,
      anulada: false,
    },
  });

  if (ventaDuplicada) {
    return {
      valida: false,
      error: `La referencia ${referencia} ya fue usada en la venta #${ventaDuplicada.id}`,
    };
  }

  // 4. Buscar en abonos
  const abonoDuplicado = await db.abono.findFirst({
    where: {
      referenciaBancaria: referenciaLimpia,
      id: excluirAbonoId ? { not: excluirAbonoId } : undefined,
      anulado: false,
    },
  });

  if (abonoDuplicado) {
    return {
      valida: false,
      error: `La referencia ${referencia} ya fue usada en el abono #${abonoDuplicado.id}`,
    };
  }

  return { valida: true };
}

/**
 * Calcula el cambio (vuelto) cuando se paga con efectivo
 */
function calcularCambio(params: {
  totalVenta: number;
  efectivoRecibido: number;
  pagoDeposito: number;
  pagoCredito: number;
  pagoSaldoFavor?: number;
}): number {
  const {
    totalVenta,
    efectivoRecibido,
    pagoDeposito,
    pagoCredito,
    pagoSaldoFavor = 0,
  } = params;

  // El cambio solo aplica al efectivo
  const montoEfectivoNecesario = Math.max(
    0,
    totalVenta - pagoDeposito - pagoCredito - pagoSaldoFavor,
  );

  if (efectivoRecibido > montoEfectivoNecesario) {
    return efectivoRecibido - montoEfectivoNecesario;
  }

  return 0;
}

// 🔥 NUEVA FUNCIÓN: Validar referencia única por día
async function validarReferenciaPorDia(
  referencia: string,
  excluirVentaId?: number,
  excluirAbonoId?: number,
): Promise<{ valida: boolean; error?: string }> {
  // 1. Si no hay referencia, es válida
  if (!referencia || referencia.trim() === "") {
    return { valida: true };
  }

  const referenciaLimpia = referencia.trim().toUpperCase();

  // 🔥 NUEVA REGLA: Si la referencia es "PENDIENTE", no validar duplicados
  // Esto permite que existan muchos registros con la palabra PENDIENTE
  if (referenciaLimpia === "PENDIENTE") {
    return { valida: true };
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const manana = new Date(hoy);
  manana.setDate(manana.getDate() + 1);

  // Buscar en ventas del día
  const ventaDuplicada = await prisma.venta.findFirst({
    where: {
      referenciaBancaria: referenciaLimpia,
      id: excluirVentaId ? { not: excluirVentaId } : undefined,
      anulada: false,
      createdAt: {
        gte: hoy,
        lt: manana,
      },
    },
  });

  if (ventaDuplicada) {
    return {
      valida: false,
      error: `La referencia ${referencia} ya fue usada hoy en la venta #${ventaDuplicada.id}`,
    };
  }

  // Buscar en abonos del día
  const abonoDuplicado = await prisma.abono.findFirst({
    where: {
      referenciaBancaria: referenciaLimpia,
      id: excluirAbonoId ? { not: excluirAbonoId } : undefined,
      anulado: false,
      fecha: {
        gte: hoy,
        lt: manana,
      },
    },
  });

  if (abonoDuplicado) {
    return {
      valida: false,
      error: `La referencia ${referencia} ya fue usada hoy en el abono #${abonoDuplicado.id}`,
    };
  }

  return { valida: true };
}

ipcMain.handle("obtener-usuarios", async () => {
  const usuarios = await prisma.usuario.findMany({
    orderBy: { nombre: "asc" },
  });
  // Convertimos el string de permisos a array para que el frontend lo lea bien
  return usuarios.map((u) => ({
    ...u,
    permisos: u.permisos ? JSON.parse(u.permisos) : [],
  }));
});

ipcMain.handle(
  "imprimir-estado-cuenta",
  async (event, { ventaId, formato }) => {
    try {
      console.log(
        `🖨️ Imprimiendo estado de cuenta - Venta #${ventaId} - Formato: ${formato}`,
      );

      // ═══════════════════════════════════════════════════════════════
      // PASO 1: Obtener datos completos de la venta
      // ═══════════════════════════════════════════════════════════════
      const venta = await prisma.venta.findUnique({
        where: { id: ventaId },
        include: {
          cliente: true,
          detalles: {
            include: {
              producto: true,
            },
          },
        },
      });

      if (!venta) {
        return { success: false, error: "Venta no encontrada" };
      }

      // ═══════════════════════════════════════════════════════════════
      // PASO 2: Obtener abonos (NO anulados)
      // ═══════════════════════════════════════════════════════════════
      // 🔥 FIX #7: se agrega anulado: false para excluir abonos anulados del estado de cuenta
      const abonos = await prisma.abono.findMany({
        where: { ventaId: ventaId, anulado: false },
        include: {
          usuario: true,
        },
        orderBy: {
          fecha: "asc",
        },
      });

      // ═══════════════════════════════════════════════════════════════
      // PASO 3: Obtener configuración de la empresa
      // ═══════════════════════════════════════════════════════════════
      const config = await prisma.configuracion.findFirst();

      // ═══════════════════════════════════════════════════════════════
      // PASO 4: Preparar datos para la ventana de impresión
      // ═══════════════════════════════════════════════════════════════
      // 🔥 P6 FIX: Envolver TODOS los Decimal de Prisma en Number() para evitar ceros en IPC
      const datosHistorial = {
        ventaId: venta.id,
        cliente: venta.cliente?.nombre || "Sin cliente",
        clienteNIT: venta.cliente?.nit || "C/F",
        clienteTelefono: venta.cliente?.telefono || "",
        fecha: venta.createdAt,
        totalVenta: Number(venta.total),
        pagoEfectivo: Number(venta.pagoEfectivo),
        pagoDeposito: Number(venta.pagoDeposito),
        pagoCredito: Number(venta.pagoCredito),
        estadoPago: venta.estadoPago,
        listaAbonos: abonos.map((a) => ({
          id: a.id,
          fecha: a.fecha,
          monto: Number(a.monto),
          pagoEfectivo: Number(a.pagoEfectivo),
          pagoDeposito: Number(a.pagoDeposito),
          referenciaBancaria: a.referenciaBancaria,
          bancoDeposito: a.bancoDeposito,
          nota: a.nota,
          usuario: a.usuario?.nombre || "Sistema",
          anulado: a.anulado,
          motivoAnulacion: a.motivoAnulacion,
          anuladoPor: a.anuladoPorId,
        })),
        config: {
          nombre: config?.nombre || "MI EMPRESA",
          direccion: config?.direccion || "Ciudad, Guatemala",
          nit: config?.nit || "C/F",
          telefono: config?.telefono || "",
          mensajeFinal: config?.mensajeFinal || "Gracias por su preferencia",
        },
      };

      // ═══════════════════════════════════════════════════════════════
      // PASO 5: Crear ventana según el formato
      // ═══════════════════════════════════════════════════════════════
      const { BrowserWindow } = require("electron");
      const path = require("path");

      let ventanaImpresion;

      if (formato === "TICKET") {
        // 🎫 FORMATO TICKET (58mm térmico)
        ventanaImpresion = new BrowserWindow({
          width: 220, // ~58mm
          height: 800,
          show: false,
          webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
          },
        });

        // Cargar template de ticket (crear archivo separado)
        const ticketPath = path.join(
          __dirname,
          "../renderer/HistorialTicketPrint.html",
        );
        ventanaImpresion.loadFile(ticketPath);
      } else {
        // 📄 FORMATO CARTA (Letter)
        ventanaImpresion = new BrowserWindow({
          width: 900,
          height: 1100,
          show: false,
          webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
          },
        });

        // Cargar el componente React existente (HistorialAbonosPrint.tsx compilado)
        const cartaPath = path.join(
          __dirname,
          "../renderer/HistorialAbonosPrint.html",
        );
        ventanaImpresion.loadFile(cartaPath);
      }

      // ═══════════════════════════════════════════════════════════════
      // PASO 6: Enviar datos cuando la ventana esté lista
      // ═══════════════════════════════════════════════════════════════
      ventanaImpresion.webContents.on("did-finish-load", () => {
        ventanaImpresion.webContents.send("datos-historial", datosHistorial);

        // Mostrar ventana después de cargar datos
        setTimeout(() => {
          ventanaImpresion.show();
        }, 100);
      });

      // ═══════════════════════════════════════════════════════════════
      // PASO 7: Manejar cierre de ventana
      // ═══════════════════════════════════════════════════════════════
      ventanaImpresion.on("closed", () => {
        ventanaImpresion = null;
      });

      return { success: true };
    } catch (error) {
      console.error("❌ Error al imprimir estado de cuenta:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  },
);

ipcMain.handle("obtener-inventario", async (event) => {
  try {
    const productos = await prisma.producto.findMany({
      include: {
        categoria: true,
        marca: true,
        unidadMedida: true,
      },
      orderBy: {
        nombre: "asc",
      },
    });

    // ⭐ CONVERTIR Decimals a Numbers para que Electron pueda serializarlos
    const productosSerializables = productos.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      descripcion: p.descripcion,
      codigoBarras: p.codigoBarras,
      precioCompra: Number(p.precioCompra), // ⭐ Decimal → Number
      precioVenta: Number(p.precioVenta), // ⭐ Decimal → Number
      stock: Number(p.stock), // ⭐ Decimal → Number
      stockMinimo: Number(p.stockMinimo), // ⭐ Decimal → Number
      activo: p.activo,
      imagen: p.imagen,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      categoriaId: p.categoriaId,
      marcaId: p.marcaId,
      unidadMedidaId: p.unidadMedidaId,
      // Relaciones
      categoria: p.categoria,
      marca: p.marca,
      unidadMedida: p.unidadMedida,
    }));

    return {
      success: true,
      data: productosSerializables,
    };
  } catch (error) {
    console.error("❌ Error en obtener-inventario:", error);
    return {
      success: false,
      error: error.message,
    };
  }
});

// --- CLAVE MAESTRA QUE SOLO TÚ SABES ---
const MASTER_KEY_DESARROLLADOR = "FERRE-CAMPEON-2024";

ipcMain.handle("reset-admin-emergency", async (e, masterKeyRecibida) => {
  try {
    if (masterKeyRecibida !== MASTER_KEY_DESARROLLADOR) {
      return { success: false, error: "Clave maestra inválida" };
    }

    const hashedPassword = await bcrypt.hash("admin123", 10);

    // Buscamos o creamos al admin y le forzamos los datos
    await prisma.usuario.upsert({
      where: { username: "admin" },
      update: {
        password: hashedPassword, // Contraseña temporal de rescate (hasheada)
        activo: true,
        rol: "ADMIN",
        permisos: JSON.stringify(["TODO"]),
      },
      create: {
        nombre: "Administrador Sistema",
        username: "admin",
        password: hashedPassword,
        activo: true,
        rol: "ADMIN",
        permisos: JSON.stringify(["TODO"]),
      },
    });

    console.log(
      "⚠️ [RESCATE] El usuario administrador ha sido reseteado por clave maestra.",
    );
    return { success: true };
  } catch (error) {
    console.error("Error en reset de emergencia:", error);
    return { success: false, error: "Error de base de datos" };
  }
});
// 2. Crear usuario
// CREAR
ipcMain.handle("crear-usuario", async (e, datos) => {
  try {
    const hashedPassword = await bcrypt.hash(datos.password, 10);
    const usuario = await prisma.usuario.create({
      data: {
        nombre: datos.nombre,
        username: datos.username,
        password: hashedPassword,
        rol: datos.rol,
        // Guardamos el array como texto
        permisos: JSON.stringify(datos.permisos || []),
      },
    });
    return { success: true, usuario };
  } catch (error: any) {
    return {
      success: false,
      error: "Error al crear usuario (¿Quizás ya existe?)",
    };
  }
});

// EDITAR
ipcMain.handle("editar-usuario", async (e, datos) => {
  try {
    // 🛡️ P1 FIX: Proteger usuario 'admin' — su rol siempre debe ser ADMIN y nunca desactivarse
    const usuarioOriginal = await prisma.usuario.findUnique({
      where: { id: datos.id },
    });
    if (usuarioOriginal?.username === "admin") {
      datos.rol = "ADMIN";
      datos.activo = true;
    }

    const dataUpdate = {
      nombre: datos.nombre,
      username: datos.username,
      rol: datos.rol,
      activo: datos.activo,
      permisos: JSON.stringify(datos.permisos || []),
    };

    if (datos.password && datos.password.trim() !== "") {
      (dataUpdate as any).password = await bcrypt.hash(
        datos.password.trim(),
        10,
      );
    }

    // 1. Guardamos el resultado de la actualización en una variable
    const usuarioActualizado = await prisma.usuario.update({
      where: { id: datos.id },
      data: dataUpdate,
    });

    // 2. Preparamos el objeto para devolverlo al frontend (sin password y con permisos en array)
    const { password: _, ...usuarioSinPass } = usuarioActualizado;

    let permisosArray = [];
    try {
      permisosArray = JSON.parse(usuarioActualizado.permisos || "[]");
    } catch (e) {
      permisosArray = [];
    }

    if (usuarioActualizado.rol === "ADMIN") {
      permisosArray = ["TODO"];
    }

    // 3. Devolvemos success Y TAMBIÉN el usuario nuevo
    return {
      success: true,
      usuario: { ...usuarioSinPass, permisos: permisosArray },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});
// 4. Eliminar usuario (Soft delete o físico, haremos físico por simplicidad ahora, excepto el admin principal)
// SOFT DELETE: Toggle activo en vez de eliminar
ipcMain.handle("eliminar-usuario", async (e, id) => {
  try {
    const user = await prisma.usuario.findUnique({ where: { id } });
    if (!user) return { success: false, error: "Usuario no encontrado" };
    if (user.username === "admin")
      return { success: false, error: "No puedes desactivar al Super Admin" };
    await prisma.usuario.update({ where: { id }, data: { activo: false } });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("toggle-usuario-activo", async (_e, id) => {
  try {
    const user = await prisma.usuario.findUnique({ where: { id: Number(id) } });
    if (!user) return { success: false, error: "Usuario no encontrado" };
    if (user.username === "admin")
      return { success: false, error: "No puedes modificar al Super Admin" };
    await prisma.usuario.update({
      where: { id: Number(id) },
      data: { activo: !user.activo },
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// main.js - LOGIN
// main.js - LOGIN ACTUALIZADO
ipcMain.handle("login", async (e, { username, password }) => {
  try {
    const usuario = await prisma.usuario.findUnique({ where: { username } });

    if (!usuario) return { success: false, error: "Usuario no encontrado" };

    const passwordValida = await bcrypt.compare(password, usuario.password);
    if (!passwordValida)
      return { success: false, error: "Contraseña incorrecta" };

    if (!usuario.activo)
      return { success: false, error: "Usuario desactivado." };

    const { password: _, ...usuarioSinPass } = usuario;

    // Convertimos el string "['A','B']" a un array real ['A','B']
    let permisosArray = [];
    try {
      permisosArray = JSON.parse(usuario.permisos || "[]");
    } catch (e) {
      permisosArray = [];
    }

    // Si es ADMIN, le damos permisos "GOD MODE" (opcional, pero útil para frontend)
    if (usuario.rol === "ADMIN") {
      permisosArray = ["TODO"];
    }

    // 🔥 FIX #4: Registrar sesión activa en Main Process
    sesionUsuarioActivo = {
      id: usuario.id,
      nombre: usuario.nombre,
      rol: usuario.rol,
    };
    persistirSesion(sesionUsuarioActivo); // 🛡️ Guardar en disco para sobrevivir reinicios
    console.log(
      `🔐 [SESIÓN] Usuario activo: ${usuario.nombre} (ID: ${usuario.id})`,
    );

    return {
      success: true,
      usuario: { ...usuarioSinPass, permisos: permisosArray },
    };
  } catch (error: any) {
    console.error("Error login:", error);
    return { success: false, error: "Error de servidor" };
  }
});

// 🔥 FIX #4: Handler para obtener/validar sesión activa
// Si sesionUsuarioActivo es null (ej. tras hot-reload o sleep),
// intenta restaurarla desde el archivo de sesión en disco.
ipcMain.handle("obtener-sesion-activa", async () => {
  if (!sesionUsuarioActivo) {
    await restaurarSesionDesdeArchivo();
  }
  return { success: true, usuario: sesionUsuarioActivo };
});

ipcMain.handle("cerrar-sesion", async () => {
  console.log(
    `🔓 [SESIÓN] Cerrando sesión de: ${sesionUsuarioActivo?.nombre || "?"}`,
  );
  sesionUsuarioActivo = null;
  persistirSesion(null); // 🛡️ Eliminar archivo de sesión del disco
  return { success: true };
});

ipcMain.handle("editar-producto", async (event, ...args) => {
  try {
    // ⭐ DETECTAR EL FORMATO DE LOS PARÁMETROS
    let productoId: number;
    let datos: any;

    if (args.length === 1 && args[0].id && args[0].datos) {
      // Formato: { id, datos }
      productoId = args[0].id;
      datos = args[0].datos;
      console.log("📝 Formato detectado: objeto único");
    } else if (args.length === 2) {
      // Formato: (productoId, datos)
      productoId = args[0];
      datos = args[1];
      console.log("📝 Formato detectado: dos parámetros");
    } else {
      throw new Error("Formato de parámetros inválido");
    }

    console.log("📝 Editando producto ID:", productoId);
    console.log("📝 Datos recibidos:", datos);

    // Validación
    if (!datos || !datos.nombre) {
      throw new Error("Datos inválidos: falta el nombre del producto");
    }

    // 🔥 OBTENER PRODUCTO ANTERIOR ANTES DE ACTUALIZAR
    const productoAnterior = await prisma.producto.findUnique({
      where: { id: Number(productoId) },
      include: {
        categoria: true,
        marca: true,
        unidadMedida: true,
      },
    });

    if (!productoAnterior) {
      throw new Error("Producto no encontrado");
    }

    const datosActualizacion: any = {
      nombre: datos.nombre,
      descripcion: datos.descripcion || null,
      codigoBarras: datos.codigoBarras || null,
      precioVenta: Number(datos.precioVenta),
      stock: Number(datos.stock),
      stockMinimo: Number(datos.stockMinimo),
      categoriaId: Number(datos.categoriaId),
      marcaId: Number(datos.marcaId),
      unidadMedidaId: Number(datos.unidadMedidaId),
    };

    // ⭐ INCLUIR precioCompra si viene en los datos
    if (datos.precioCompra !== undefined && datos.precioCompra !== null) {
      datosActualizacion.precioCompra = Number(datos.precioCompra);
    }

    if (datos.imagen !== undefined) {
      datosActualizacion.imagen = datos.imagen;
    }

    console.log("💾 Datos a actualizar:", datosActualizacion);

    const productoActualizado = await prisma.producto.update({
      where: { id: Number(productoId) },
      data: datosActualizacion,
      include: {
        categoria: true,
        marca: true,
        unidadMedida: true,
      },
    });

    // ✅ Si cambió el stock, registrar movimiento de ajuste
    const stockAnterior = Number(productoAnterior.stock);
    const stockNuevo = Number(productoActualizado.stock);
    const diferenciaStock = stockNuevo - stockAnterior;

    if (Math.abs(diferenciaStock) > 0.001) {
      await prisma.movimientoInventario.create({
        data: {
          productoId: productoActualizado.id,
          tipo: diferenciaStock > 0 ? "ENTRADA" : "SALIDA",
          cantidad: Math.abs(diferenciaStock),
          motivo: `Ajuste manual por edición de producto (${stockAnterior} → ${stockNuevo})`,
          usuarioId: datos.usuarioId || sesionUsuarioActivo?.id || null,
        },
      });
    }

    console.log("✅ Producto actualizado correctamente");

    // 🔥 CREAR JSON CON CAMPOS CAMBIADOS
    if (datos.usuarioId) {
      try {
        const cambios: any = {};

        // Comparar cada campo y agregar solo los que cambiaron
        if (productoAnterior.nombre !== productoActualizado.nombre) {
          cambios.nombre = {
            anterior: productoAnterior.nombre,
            nuevo: productoActualizado.nombre,
          };
        }

        if (productoAnterior.descripcion !== productoActualizado.descripcion) {
          cambios.descripcion = {
            anterior: productoAnterior.descripcion,
            nuevo: productoActualizado.descripcion,
          };
        }

        if (
          productoAnterior.codigoBarras !== productoActualizado.codigoBarras
        ) {
          cambios.codigoBarras = {
            anterior: productoAnterior.codigoBarras,
            nuevo: productoActualizado.codigoBarras,
          };
        }

        if (
          Number(productoAnterior.precioCompra) !==
          Number(productoActualizado.precioCompra)
        ) {
          cambios.precioCompra = {
            anterior: Number(productoAnterior.precioCompra),
            nuevo: Number(productoActualizado.precioCompra),
          };
        }

        if (
          Number(productoAnterior.precioVenta) !==
          Number(productoActualizado.precioVenta)
        ) {
          cambios.precioVenta = {
            anterior: Number(productoAnterior.precioVenta),
            nuevo: Number(productoActualizado.precioVenta),
          };
        }

        if (
          Number(productoAnterior.stock) !== Number(productoActualizado.stock)
        ) {
          cambios.stock = {
            anterior: Number(productoAnterior.stock),
            nuevo: Number(productoActualizado.stock),
          };
        }

        if (
          Number(productoAnterior.stockMinimo) !==
          Number(productoActualizado.stockMinimo)
        ) {
          cambios.stockMinimo = {
            anterior: Number(productoAnterior.stockMinimo),
            nuevo: Number(productoActualizado.stockMinimo),
          };
        }

        if (productoAnterior.categoriaId !== productoActualizado.categoriaId) {
          cambios.categoria = {
            anterior: productoAnterior.categoria?.nombre || "N/A",
            nuevo: productoActualizado.categoria?.nombre || "N/A",
          };
        }

        if (productoAnterior.marcaId !== productoActualizado.marcaId) {
          cambios.marca = {
            anterior: productoAnterior.marca?.nombre || "N/A",
            nuevo: productoActualizado.marca?.nombre || "N/A",
          };
        }

        if (
          productoAnterior.unidadMedidaId !== productoActualizado.unidadMedidaId
        ) {
          cambios.unidadMedida = {
            anterior: productoAnterior.unidadMedida?.nombre || "N/A",
            nuevo: productoActualizado.unidadMedida?.nombre || "N/A",
          };
        }

        // Solo registrar si hubo cambios
        if (Object.keys(cambios).length > 0) {
          await prisma.auditoria.create({
            data: {
              accion: "PRODUCTO_EDITADO",
              entidad: "Producto",
              entidadId: productoActualizado.id,
              // IMPORTANTE: Aquí enviamos el JSON.
              // El frontend ahora lo recibirá y el mapeador lo pondrá bonito.
              descripcion: JSON.stringify(cambios),
              usuarioId: datos.usuarioId,
              createdAt: new Date(),
            },
          });
        }
      } catch (auditoriaError) {
        console.warn(
          "⚠️ Error al registrar auditoría (no crítico):",
          auditoriaError,
        );
      }
    }

    // ⭐ CONVERTIR Decimals a Numbers antes de retornar
    const productoSerializable = {
      id: productoActualizado.id,
      nombre: productoActualizado.nombre,
      descripcion: productoActualizado.descripcion,
      codigoBarras: productoActualizado.codigoBarras,
      precioCompra: Number(productoActualizado.precioCompra),
      precioVenta: Number(productoActualizado.precioVenta),
      stock: Number(productoActualizado.stock),
      stockMinimo: Number(productoActualizado.stockMinimo),
      activo: productoActualizado.activo,
      imagen: productoActualizado.imagen,
      createdAt: productoActualizado.createdAt,
      updatedAt: productoActualizado.updatedAt,
      categoriaId: productoActualizado.categoriaId,
      marcaId: productoActualizado.marcaId,
      unidadMedidaId: productoActualizado.unidadMedidaId,
      categoria: productoActualizado.categoria,
      marca: productoActualizado.marca,
      unidadMedida: productoActualizado.unidadMedida,
    };

    return {
      success: true,
      data: productoSerializable,
    };
  } catch (error: any) {
    console.error("❌ Error COMPLETO en editar-producto:", error);
    console.error("❌ Stack trace:", error.stack);

    if (error?.code === "P2002") {
      return {
        success: false,
        error: "El código de barras ya existe",
        message: "CODIGO_DUPLICADO",
      };
    }

    return {
      success: false,
      error: error?.message || "Error desconocido al editar producto",
    };
  }
});

ipcMain.handle(
  "actualizar-deposito",
  async (_event, { id, origen, referencia, banco, ventaId }) => {
    try {
      // Usamos una transacción para asegurar que ambos se actualicen o ninguno
      await prisma.$transaction(async (tx) => {
        // 1. Actualizar el registro del movimiento de caja (el que usa el reporte)
        await tx.movimientoCaja.update({
          where: { id: id },
          data: {
            referenciaDeposito: referencia,
            bancoDeposito: banco,
          },
        });

        // 2. Si el origen es VENTA, actualizar la tabla Venta
        // Nota: Según tu esquema el campo es 'referenciaBancaria' en Venta
        if (origen === "VENTA" && ventaId) {
          await tx.venta.update({
            where: { id: Number(ventaId) },
            data: {
              referenciaBancaria: referencia,
              bancoDeposito: banco,
            },
          });
        }

        // 3. Si el origen es ABONO, podrías agregar aquí la lógica para tu tabla de Abonos
        // if (origen === "ABONO") { ... }
      });

      return { success: true };
    } catch (error: any) {
      console.error("Error al actualizar depósito:", error);
      return { success: false, error: error.message };
    }
  },
);
// ELIMINAR PRODUCTO
// Cambiamos la firma para recibir usuarioId
// Añadimos 'nuevoEstado' a los parámetros
// Cambiamos los parámetros a un solo objeto desestructurado
ipcMain.handle(
  "eliminar-producto",
  async (_event, { id, usuarioId, nuevoEstado }) => {
    try {
      const productoId = Number(id);
      const productoAnterior = await prisma.producto.findUnique({
        where: { id: productoId },
      });

      if (!productoAnterior) throw new Error("Producto no encontrado");

      // Ahora sí tomamos el valor que viene del objeto
      const estadoFinal = Boolean(nuevoEstado);

      await prisma.producto.update({
        where: { id: productoId },
        data: { activo: estadoFinal },
      });

      // Auditoría
      const cambios = {
        activo: {
          anterior: productoAnterior.activo ? "Activo" : "Desactivado",
          nuevo: estadoFinal ? "Activo" : "Desactivado",
        },
      };

      await prisma.auditoria.create({
        data: {
          accion: estadoFinal ? "PRODUCTO_REACTIVADO" : "PRODUCTO_DESACTIVADO",
          entidad: "Producto",
          entidadId: productoId,
          descripcion: JSON.stringify(cambios),
          usuarioId: usuarioId ? Number(usuarioId) : null,
        },
      });

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
);

// 🔥 OBTENER AUDITORÍA DE UN PRODUCTO ESPECÍFICO
ipcMain.handle("obtener-auditoria-producto", async (_event, productoId) => {
  try {
    const auditorias = await prisma.auditoria.findMany({
      where: { entidad: "Producto", entidadId: Number(productoId) },
      orderBy: { createdAt: "desc" },
      include: { usuario: { select: { id: true, nombre: true } } },
    });
    return { success: true, data: JSON.parse(JSON.stringify(auditorias)) };
  } catch (error: any) {
    console.error("❌ Error en obtener-auditoria-producto:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("obtener-auditoria-venta", async (_event, ventaId) => {
  try {
    const auditorias = await prisma.auditoria.findMany({
      where: { entidad: "Venta", entidadId: Number(ventaId) },
      orderBy: { createdAt: "desc" },
      include: { usuario: { select: { id: true, nombre: true } } },
    });
    return { success: true, data: JSON.parse(JSON.stringify(auditorias)) };
  } catch (error: any) {
    console.error("❌ Error en obtener-auditoria-venta:", error);
    return { success: false, error: error.message };
  }
});

// En tu archivo main.ts (o main.js)

// En tu archivo main.ts

// En tu main.ts

ipcMain.handle("validar-sesion-usuario", async (_event, idUsuario) => {
  try {
    const usuarioEncontrado = await prisma.usuario.findUnique({
      where: { id: Number(idUsuario) },
    });
    if (!usuarioEncontrado) return null;

    if (!usuarioEncontrado.activo) {
      console.warn(
        `⛔ Usuario #${idUsuario} está desactivado. Sesión invalidada.`,
      );
      return null;
    }

    const { password: _, ...usuarioSeguro } = usuarioEncontrado;

    // 🔥 FIX SESIÓN: Parsear permisos igual que el handler de login
    // para que el frontend reciba siempre un array, no un string JSON
    let permisosArray: string[] = [];
    try {
      permisosArray = JSON.parse(usuarioEncontrado.permisos || "[]");
    } catch {
      permisosArray = [];
    }
    if (usuarioEncontrado.rol === "ADMIN") {
      permisosArray = ["TODO"];
    }

    return { ...usuarioSeguro, permisos: permisosArray };
  } catch (error) {
    // 🔥 FIX SESIÓN: NO devolver null en errores de DB (lock, timeout, etc.)
    // Devolver un objeto especial que el frontend pueda distinguir de "usuario no existe"
    console.error("Error validando sesión (DB posiblemente ocupada):", error);
    return { __errorDB: true };
  }
});

ipcMain.handle("actualizar-producto", async (event, id, datos) => {
  try {
    const productoActualizado = await prisma.producto.update({
      where: {
        id: Number(id),
      },
      data: datos,
    });

    // --- SOLUCIÓN AQUÍ ---
    // Convertimos a JSON plano para eliminar tipos complejos (como Decimal o Date)
    // que Electron no puede clonar.
    const productoLimpio = JSON.parse(JSON.stringify(productoActualizado));

    return { success: true, data: productoLimpio };
  } catch (error: any) {
    console.error("Error actualizando producto con Prisma:", error);
    return { success: false, error: error.message };
  }
});
// --- 4. MANEJADORES IPC (CONEXIÓN REACT -> DB) ---
ipcMain.handle("editar-categoria", async (_event, { id, nombre }) => {
  try {
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio)
      return { success: false, error: "El nombre no puede estar vacío." };

    await prisma.categoria.update({
      where: { id },
      data: { nombre: nombreLimpio },
    });
    return { success: true };
  } catch (error: any) {
    if (error.code === "P2002") {
      return {
        success: false,
        error: "Ya existe otra categoría con este nombre.",
      };
    }
    return { success: false, error: error.message };
  }
});

// ELIMINAR CATEGORÍA
ipcMain.handle("eliminar-categoria", async (_event, id) => {
  try {
    // A. Revisamos si tiene productos ligados
    const conteoProductos = await prisma.producto.count({
      where: { categoriaId: id },
    });

    if (conteoProductos > 0) {
      // OPCIÓN B: Tiene productos -> SOFT DELETE (Archivar)
      await prisma.categoria.update({
        where: { id },
        data: { activo: false },
      });
      return {
        success: true,
        tipo: "archivado", // Le avisamos al front que fue archivado
        mensaje: `La categoría se archivó porque tiene ${conteoProductos} productos.`,
      };
    } else {
      // OPCIÓN A: Está limpia -> HARD DELETE (Borrar real)
      await prisma.categoria.delete({
        where: { id },
      });
      return {
        success: true,
        tipo: "eliminado",
        mensaje: "Categoría eliminada permanentemente.",
      };
    }
  } catch (error: any) {
    return { success: false, error: "Error al eliminar la categoría." };
  }
});

ipcMain.handle("reactivar-categoria", async (_event, id) => {
  try {
    await prisma.categoria.update({
      where: { id },
      data: { activo: true },
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "No se pudo reactivar." };
  }
});

ipcMain.handle("reactivar-marca", async (_event, id) => {
  try {
    await prisma.marca.update({
      where: { id },
      data: { activo: true },
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "No se pudo reactivar." };
  }
});
ipcMain.handle("editar-marca", async (_event, { id, nombre }) => {
  try {
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio)
      return { success: false, error: "El nombre no puede estar vacío." };

    await prisma.marca.update({
      where: { id },
      data: { nombre: nombreLimpio },
    });
    return { success: true };
  } catch (error: any) {
    if (error.code === "P2002") {
      return { success: false, error: "Ya existe otra marca con este nombre." };
    }
    return { success: false, error: error.message };
  }
});

// ELIMINAR CATEGORÍA
ipcMain.handle("eliminar-marca", async (_event, id) => {
  try {
    // A. Revisamos si tiene productos ligados
    const conteoProductos = await prisma.producto.count({
      where: { marcaId: id },
    });

    if (conteoProductos > 0) {
      // OPCIÓN B: Tiene productos -> SOFT DELETE (Archivar)
      await prisma.marca.update({
        where: { id },
        data: { activo: false },
      });
      return {
        success: true,
        tipo: "archivado",
        mensaje: `La marca se archivó porque tiene ${conteoProductos} productos asociados.`,
      };
    } else {
      // OPCIÓN A: Está limpia -> HARD DELETE (Borrar real)
      await prisma.marca.delete({
        where: { id },
      });
      return {
        success: true,
        tipo: "eliminado",
        mensaje: "Marca eliminada permanentemente.",
      };
    }
  } catch (error: any) {
    return { success: false, error: "Error al eliminar la marca." };
  }
});

ipcMain.handle("guardar-categoria", async (_event, nombreRaw: string) => {
  try {
    const nombre = nombreRaw.trim(); // 1. Quitamos espacios extra
    if (!nombre)
      return { success: false, error: "El nombre no puede estar vacío." };

    const nueva = await prisma.categoria.create({
      data: { nombre },
    });
    return { success: true, data: nueva };
  } catch (error: any) {
    // 2. Controlamos duplicados
    if (error.code === "P2002") {
      return {
        success: false,
        error: "Ya existe una categoría con este nombre.",
      };
    }
    console.error("Error BD:", error);
    return { success: false, error: "Error inesperado: " + error.message };
  }
});

ipcMain.handle("obtener-categorias", async () => {
  try {
    const categorias = await prisma.categoria.findMany({
      orderBy: [
        { activo: "desc" }, // Primero los true (activos)
        { nombre: "asc" }, // Alfabéticamente
      ],
    });
    return { success: true, data: categorias };
  } catch (error: any) {
    console.log(error);
    return { success: false, error: "Error al cargar categorías." };
  }
});

ipcMain.handle("guardar-marca", async (_event, nombreRaw: string) => {
  try {
    const nombre = nombreRaw.trim();
    if (!nombre)
      return { success: false, error: "El nombre no puede estar vacío." };

    const nueva = await prisma.marca.create({
      data: { nombre },
    });
    return { success: true, data: nueva };
  } catch (error: any) {
    if (error.code === "P2002") {
      return { success: false, error: "Ya existe una marca con este nombre." };
    }
    console.error("Error BD:", error);
    return { success: false, error: "Error inesperado: " + error.message };
  }
});

ipcMain.handle("obtener-marcas", async () => {
  try {
    const marcas = await prisma.marca.findMany({
      orderBy: [
        { activo: "desc" }, // Primero las true
        { nombre: "asc" }, // Luego alfabéticamente
      ],
    });
    return { success: true, data: marcas };
  } catch (error: any) {
    console.error("Error al obtener marcas:", error);
    return { success: false, error: "Error al cargar marcas." };
  }
});

ipcMain.handle("guardar-producto", async (_event, datos) => {
  try {
    console.log("Datos recibidos para guardar:", datos); // 1. Limpieza

    const codigoLimpio =
      !datos.codigoBarras || datos.codigoBarras.trim() === ""
        ? null
        : datos.codigoBarras; // 2. Transacción

    const resultado = await prisma.$transaction(async (tx) => {
      const nuevoProducto = await tx.producto.create({
        data: {
          // ... (datos del producto igual que antes)
          nombre: datos.nombre,
          codigoBarras: codigoLimpio,
          precioCompra: parseFloat(datos.precioCompra),
          precioVenta: parseFloat(datos.precioVenta),
          stock: Number(datos.stock),
          stockMinimo: Number(datos.stockMinimo),
          imagen: datos.imagen || "",
          categoria: { connect: { id: Number(datos.categoriaId) } },
          marca: { connect: { id: Number(datos.marcaId) } },
          unidadMedida: { connect: { id: Number(datos.unidadMedidaId) } },
        },
      }); // Historial
      // SOLO CREAMOS HISTORIAL SI HAY STOCK INICIAL

      if (Number(datos.stock) > 0) {
        await tx.movimientoInventario.create({
          data: {
            productoId: nuevoProducto.id,
            tipo: "ENTRADA",
            cantidad: Number(datos.stock),
            motivo: "REGISTRO INICIAL",

            // 🔥 AQUÍ ESTÁ EL CAMBIO:
            // Usamos el ID que viene del frontend. Si falla, usa 1 (Admin)
            usuarioId: Number(datos.usuarioId || 1),
          },
        });
      }

      return nuevoProducto;
    });
    // 1. Convertimos el objeto complejo de Prisma a un objeto plano JSON
    const productoPlano = JSON.parse(JSON.stringify(resultado));

    // 2. Devolvemos el objeto limpio
    return {
      success: true,
      data: {
        ...productoPlano,
        precioCompra: Number(resultado.precioCompra),
        precioVenta: Number(resultado.precioVenta),
        stock: Number(resultado.stock),
        stockMinimo: Number(resultado.stockMinimo),
      },
    };
  } catch (error: any) {
    console.error("Error detallado Prisma:", error);

    if (error.code === "P2002") {
      return {
        success: false,
        error: "El CÓDIGO DE BARRAS ya existe en otro producto.",
      };
    }

    return { success: false, error: `Error al guardar: ${error.message}` };
  }
});

ipcMain.handle(
  "registrar-entrada-stock",
  // 1. Agregamos usuarioId a los argumentos que recibimos
  async (_event, { productoId, cantidad, motivo, usuarioId }) => {
    try {
      const resultado = await prisma.$transaction(async (tx) => {
        // 1. Aumentamos el stock en el producto
        const productoActualizado = await tx.producto.update({
          where: { id: Number(productoId) },
          data: {
            stock: {
              increment: Number(cantidad),
            },
          },
        });

        // 2. Creamos el registro del movimiento
        await tx.movimientoInventario.create({
          data: {
            productoId: Number(productoId),
            tipo: "ENTRADA",
            cantidad: Number(cantidad),
            motivo: motivo || "Entrada de mercadería",

            // 🔥 CORRECCIÓN AQUÍ:
            // Usamos usuarioId en lugar de "usuario".
            // Si no llega un ID (usuarioId || 1), asignamos el 1 (Admin) por defecto.
            usuarioId: sesionUsuarioActivo?.id || Number(usuarioId || 1),
          },
        });

        return productoActualizado;
      });

      // Limpieza de datos
      const resultadoLimpio = JSON.parse(JSON.stringify(resultado));

      return {
        success: true,
        data: {
          ...resultadoLimpio,
          precioCompra: Number(resultadoLimpio.precioCompra),
          precioVenta: Number(resultadoLimpio.precioVenta),
          stock: Number(resultadoLimpio.stock),
        },
      };
    } catch (error: any) {
      console.error("Error en registrar-entrada-stock:", error);
      return { success: false, error: error.message };
    }
  },
);

ipcMain.handle(
  "registrar-movimiento-stock",
  async (_event, { productoId, cantidad, motivo, tipo, usuarioId }) => {
    try {
      // Validamos que el tipo sea correcto
      if (tipo !== "ENTRADA" && tipo !== "SALIDA") {
        throw new Error("Tipo de movimiento inválido.");
      }

      // 🛡️ VALIDACIÓN ZOMBIE: No permitir movimientos en productos desactivados
      const productoCheck = await prisma.producto.findUnique({
        where: { id: Number(productoId) },
        select: { id: true, activo: true, nombre: true },
      });
      if (!productoCheck) throw new Error("Producto no encontrado");
      if (!productoCheck.activo) {
        throw new Error(
          `⛔ El producto "${productoCheck.nombre}" está desactivado y no puede ser modificado`,
        );
      }

      const resultado = await prisma.$transaction(async (tx) => {
        // ✅ VALIDAR stock suficiente ANTES del decrement
        if (tipo === "SALIDA") {
          const productoCheck = await tx.producto.findUnique({
            where: { id: Number(productoId) },
            select: { stock: true, nombre: true },
          });
          if (!productoCheck) throw new Error("Producto no encontrado");
          if (Number(productoCheck.stock) < Number(cantidad)) {
            throw new Error(
              `Stock insuficiente para "${productoCheck.nombre}". Disponible: ${productoCheck.stock}, Solicitado: ${cantidad}`,
            );
          }
        }

        const operacionStock =
          tipo === "ENTRADA"
            ? { increment: Number(cantidad) }
            : { decrement: Number(cantidad) };

        const productoActualizado = await tx.producto.update({
          where: { id: Number(productoId) },
          data: { stock: operacionStock },
        });

        // 3. Crear el registro en el historial (Kardex)
        await tx.movimientoInventario.create({
          data: {
            productoId: Number(productoId),
            tipo: tipo, // "ENTRADA" o "SALIDA"
            cantidad: Number(cantidad),
            motivo:
              motivo ||
              (tipo === "ENTRADA" ? "Entrada Manual" : "Salida Manual"),
            usuarioId: sesionUsuarioActivo?.id || Number(usuarioId || 1), // Asigna el usuario actual o Admin por defecto
          },
        });

        return productoActualizado;
      });

      // Limpieza y respuesta
      const resultadoLimpio = JSON.parse(JSON.stringify(resultado));
      return {
        success: true,
        data: {
          ...resultadoLimpio,
          precioCompra: Number(resultadoLimpio.precioCompra),
          precioVenta: Number(resultadoLimpio.precioVenta),
          stock: Number(resultadoLimpio.stock),
        },
      };
    } catch (error: any) {
      console.error("Error en registrar-movimiento-stock:", error);
      return { success: false, error: error.message };
    }
  },
);

// En tu archivo main.ts

ipcMain.handle("imprimir-historial-abonos", async (event, datosHistorial) => {
  console.log("🚀 [Main] Iniciando proceso de impresión...");

  try {
    const ventaId = datosHistorial.ventaId;
    let listaAbonosFresh = datosHistorial.listaAbonos ?? [];

    const configDB = await prisma.configuracion.findFirst();
    const configParaReporte = {
      nombre: configDB?.nombre || "MI FERRETERÍA",
      direccion: configDB?.direccion || "Ciudad, Guatemala",
      nit: configDB?.nit || "C/F",
      telefono: configDB?.telefono || "",
      mensajeFinal: configDB?.mensajeFinal || "¡Gracias por su preferencia!",
    };

    // ═══════════════════════════════════════════════════════════
    // MODO A: Estado de Cuenta GLOBAL del cliente (ventaId = null)
    // Se construye un resumen completo: deuda total, abonos, saldo
    // ═══════════════════════════════════════════════════════════
    if (!ventaId) {
      // Usamos las ventas y abonos que vienen de Clientes.tsx (historial completo)
      const ventasCliente: any[] = datosHistorial.ventas || [];
      const abonosCliente: any[] = datosHistorial.listaAbonos || [];

      // ── Cálculos globales ──
      // Deuda base = suma de pagoCredito de ventas activas
      const deudaTotal = ventasCliente
        .filter((v: any) => !v.anulada)
        .reduce((acc: number, v: any) => acc + Number(v.pagoCredito || 0), 0);

      // Total abonado real (sin anulados, sin anticipos de saldo a favor)
      const totalAbonado = abonosCliente
        .filter((a: any) => !a.anulado && a.ventaId != null)
        .reduce((acc: number, a: any) => acc + Number(a.monto || 0), 0);

      // Anticipos/saldo a favor (ventaId = null, no anulados)
      const totalAnticipos = abonosCliente
        .filter((a: any) => !a.anulado && a.ventaId == null)
        .reduce((acc: number, a: any) => acc + Number(a.monto || 0), 0);

      // Saldo pendiente real (incluyendo saldo a favor como negativo)
      const saldoPendiente = Math.max(
        0,
        deudaTotal - totalAbonado - totalAnticipos,
      );

      // Últimos 10 movimientos para el detalle (ventas + abonos mezclados, ordenados por fecha desc)
      const movimientosDetalle: any[] = [];

      for (const v of ventasCliente.filter((v: any) => !v.anulada)) {
        movimientosDetalle.push({
          tipo: "VENTA",
          id: v.id,
          fecha: v.createdAt,
          descripcion: `Venta #${v.id}`,
          monto: Number(v.pagoCredito || v.total || 0), // ← muestra el crédito si existe
          credito: Number(v.pagoCredito || 0),
          estadoPago: v.estadoPago,
        });
      }
      for (const a of abonosCliente.filter((a: any) => !a.anulado)) {
        movimientosDetalle.push({
          tipo: a.ventaId ? "ABONO" : "ANTICIPO",
          id: a.id,
          ventaId: a.ventaId,
          fecha: a.fecha,
          descripcion: a.ventaId
            ? `Abono Venta #${a.ventaId}`
            : "Saldo a Favor",
          monto: Number(a.monto || 0),
          metodoPago: Number(a.pagoDeposito || 0) > 0 ? "DEPOSITO" : "EFECTIVO",
        });
      }

      // Ordenar por fecha descendente y tomar los últimos 10
      movimientosDetalle.sort(
        (a: any, b: any) =>
          new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
      );
      const ultimosMovimientos = movimientosDetalle.slice(0, 10);

      const datosCompletos = {
        // Modo resumen global
        modoGlobal: true,
        clienteNombre: datosHistorial.clienteNombre || "Cliente",
        clienteNit: datosHistorial.clienteNit || "C/F",
        saldoActual: Number(datosHistorial.saldoActual || 0),
        // Cifras calculadas
        deudaTotal,
        totalAbonado,
        totalAnticipos,
        saldoPendiente,
        // Detalle de movimientos
        ultimosMovimientos,
        // Contadores
        totalVentas: ventasCliente.filter((v: any) => !v.anulada).length,
        ventasPendientes: ventasCliente.filter(
          (v: any) =>
            !v.anulada &&
            (v.estadoPago === "PENDIENTE" || v.estadoPago === "PARCIAL"),
        ).length,
        // Para compatibilidad con el ticket
        ventaId: null,
        listaAbonos: abonosCliente,
        config: configParaReporte,
      };

      const formatoHistorial = datosHistorial.formato || "TICKET";
      let ventanaReporte: BrowserWindow;

      if (formatoHistorial === "CARTA") {
        ventanaReporte = new BrowserWindow({
          title: "Estado de Cuenta - Carta",
          width: 850,
          height: 650,
          show: true,
          webPreferences: { nodeIntegration: true, contextIsolation: false },
        });
        const urlImpresion = !app.isPackaged
          ? "http://localhost:5173/#/imprimir-historial-carta"
          : `file://${path.join(__dirname, "../dist/index.html")}#/imprimir-historial-carta`;
        // 🔥 FIX #5: Limpiar listener previo antes de registrar el nuevo.
        const channelId1 = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
        ipcMain.once(channelId1, (ev) => {
          ev.sender.send("datos-historial", datosCompletos);
        });
        await ventanaReporte.loadURL(
          `${urlImpresion}?channel=${encodeURIComponent(channelId1)}`,
        );
      } else {
        ventanaReporte = new BrowserWindow({
          title: "Estado de Cuenta - Ticket",
          width: 350,
          height: 700,
          show: true,
          webPreferences: { nodeIntegration: true, contextIsolation: false },
        });
        const urlImpresion = !app.isPackaged
          ? "http://localhost:5173/#/imprimir-historial-ticket"
          : `file://${path.join(__dirname, "../dist/index.html")}#/imprimir-historial-ticket`;
        // 🔥 FIX #5: Limpiar listener previo antes de registrar el nuevo.
        // 🔥 FIX #5: Limpiar listener previo antes de registrar el nuevo.
        // FIX race condition: canal único por sesión, sin removeAllListeners
        const channelId2 = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
        ipcMain.once(channelId2, (ev) => {
          ev.sender.send("datos-historial", datosCompletos);
        });
        await ventanaReporte.loadURL(
          `${urlImpresion}?channel=${encodeURIComponent(channelId2)}`,
        );
      }

      return { success: true };
    }

    // ═══════════════════════════════════════════════════════════
    // MODO B: Estado de Cuenta de una VENTA INDIVIDUAL (ventaId != null)
    // Lógica original intacta
    // ═══════════════════════════════════════════════════════════
    if (ventaId) {
      const abonosDB = await prisma.abono.findMany({
        where: { ventaId: Number(ventaId) },
        include: { usuario: true, anuladoPor: true },
        orderBy: { fecha: "asc" },
      });

      listaAbonosFresh = abonosDB.map((a) => ({
        id: a.id,
        monto: Number(a.monto),
        fecha: a.fecha,
        nota: a.nota || "Abono a cuenta",
        anulado: a.anulado,
        motivoAnulacion: a.motivoAnulacion,
        usuario: a.usuario?.nombre || "Sistema",
        anuladoPor: a.anuladoPor?.nombre || "Admin",
        pagoEfectivo: Number(a.pagoEfectivo || 0),
        pagoDeposito: Number(a.pagoDeposito || 0),
        referenciaBancaria: a.referenciaBancaria || null,
        bancoDeposito: a.bancoDeposito || null,
      }));

      console.log("✅ [Main] Abonos re-consultados desde DB:", {
        ventaId,
        total: listaAbonosFresh.length,
        anulados: listaAbonosFresh.filter((a: any) => a.anulado).length,
      });
    }

    let pagoEfectivoInicial = Number(datosHistorial.pagoEfectivo || 0);
    let pagoDepositoInicial = Number(datosHistorial.pagoDeposito || 0);
    let pagoCreditoInicial = Number(datosHistorial.pagoCredito || 0);
    let estadoPagoActual = datosHistorial.estadoPago || "";

    if (ventaId) {
      const ventaDB = await prisma.venta.findUnique({
        where: { id: Number(ventaId) },
      });
      if (ventaDB) {
        pagoEfectivoInicial = Number(ventaDB.pagoEfectivo || 0);
        pagoDepositoInicial = Number(ventaDB.pagoDeposito || 0);
        pagoCreditoInicial = Number(ventaDB.pagoCredito || 0);
        estadoPagoActual = ventaDB.estadoPago;
      }
    }

    const datosCompletos = {
      ...datosHistorial,
      modoGlobal: false,
      listaAbonos: listaAbonosFresh,
      config: configParaReporte,
      pagoEfectivo: pagoEfectivoInicial,
      pagoDeposito: pagoDepositoInicial,
      pagoCredito: pagoCreditoInicial,
      estadoPago: estadoPagoActual,
    };

    const formatoHistorial = datosHistorial.formato || "TICKET";
    let ventanaReporte: BrowserWindow;

    if (formatoHistorial === "CARTA") {
      ventanaReporte = new BrowserWindow({
        title: "Imprimir Estado de Cuenta - Carta",
        width: 850,
        height: 650,
        show: true,
        webPreferences: {
          nodeIntegration: true,
          contextIsolation: false,
        },
      });

      const urlImpresion = !app.isPackaged
        ? "http://localhost:5173/#/imprimir-historial-carta"
        : `file://${path.join(__dirname, "../dist/index.html")}#/imprimir-historial-carta`;

      // 🔥 FIX #5: Limpiar listener previo antes de registrar el nuevo.
      // FIX race condition: canal único por sesión, sin removeAllListeners
      const channelId3 = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
      ipcMain.once(channelId3, (ev) => {
        ev.sender.send("datos-historial", datosCompletos);
      });
      await ventanaReporte.loadURL(
        `${urlImpresion}?channel=${encodeURIComponent(channelId3)}`,
      );
    } else {
      // MODO TICKET
      // MODO TICKET
      ventanaReporte = new BrowserWindow({
        title: "Imprimir Estado de Cuenta - Ticket",
        width: 350, // Ancho correcto
        height: 650,
        show: true,
        webPreferences: {
          nodeIntegration: true,
          contextIsolation: false,
        },
      });

      const urlImpresion = !app.isPackaged
        ? "http://localhost:5173/#/imprimir-historial-ticket"
        : `file://${path.join(__dirname, "../dist/index.html")}#/imprimir-historial-ticket`;

      // 🔥 FIX #5: Limpiar listener previo antes de registrar el nuevo.
      // FIX race condition: canal único por sesión, sin removeAllListeners
      const channelId4 = `ventana-historial-lista-${Date.now()}-${Math.random()}`;
      ipcMain.once(channelId4, (ev) => {
        ev.sender.send("datos-historial", datosCompletos);
      });
      await ventanaReporte.loadURL(
        `${urlImpresion}?channel=${encodeURIComponent(channelId4)}`,
      );
    }

    return { success: true };
  } catch (error) {
    console.error("❌ Error en impresión:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("obtener-abonos-sesion-actual", async () => {
  try {
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
    });

    if (!cajaAbierta) return [];

    const cajaFechaInicio = cajaAbierta.fechaInicio;

    // 🔥 FIX BUG #3.1: Incluir abonos huérfanos (ventaId: null) además de los
    // vinculados a ventas, para que los "saldo a favor" aparezcan en el resumen.
    // Antes el filtro `ventaId: { not: null }` los excluía silenciosamente.
    const abonosReales = await prisma.abono.findMany({
      where: {
        fecha: { gte: cajaFechaInicio },
        // 🔥 FIX BUG #3.1: Eliminado el filtro `ventaId: { not: null }`.
        // Ahora se traen TODOS los abonos del turno (con y sin venta).
      },
      include: {
        usuario: { select: { nombre: true } },
        venta: {
          select: {
            id: true,
            cliente: { select: { nombre: true } },
          },
        },
      },
      orderBy: { fecha: "desc" },
    });

    const abonosConEstado = abonosReales.map((a) => {
      const deposito = Number(a.pagoDeposito || 0);
      const efectivo = Number(a.pagoEfectivo || 0);

      // Derivar metodoPago desde los campos numéricos si el campo no existe
      let metodoPago: string;
      if (deposito > 0 && efectivo === 0) {
        metodoPago = "DEPOSITO";
      } else if (efectivo > 0 && deposito === 0) {
        metodoPago = "EFECTIVO";
      } else if (deposito > 0 && efectivo > 0) {
        metodoPago = "MIXTO";
      } else {
        metodoPago = "EFECTIVO"; // fallback seguro
      }

      return {
        ...a,
        monto: Number(a.monto),
        pagoEfectivo: efectivo,
        pagoDeposito: deposito,
        // 🔥 FIX BUG #3.1: Incluir `nota` explícitamente para que el frontend
        // pueda detectar "saldo a favor" y clasificar correctamente el abono.
        nota: a.nota || null,
        metodoPago,
        anulado: a.anulado,
        motivoAnulacion: a.motivoAnulacion || null,
      };
    });

    // 🔥 CORRECCIÓN: Convertimos el array a JSON y de vuelta a Objeto
    // para eliminar cualquier rastro de tipos no clonables de Prisma.
    return JSON.parse(JSON.stringify(abonosConEstado));
  } catch (error: any) {
    console.error("Error obteniendo abonos sesión:", error);
    return [];
  }
});

ipcMain.handle("imprimir-ticket-abono", async (event, datosAbono) => {
  try {
    console.log("🖨️ Preparando recibo de abono...", datosAbono);

    // 1. BUSCAR DATOS DE LA EMPRESA
    const config = await prisma.configuracion.findFirst();

    // 2. COMBINAR DATOS
    const datosCompletos = {
      ...datosAbono,
      empresaNombre: config?.nombre || "Mi Empresa",
      empresaDireccion: config?.direccion || "Ciudad",
      empresaTel: config?.telefono || "",
      empresaNit: config?.nit || "",
    };

    // --- CORRECCIÓN CLAVE PARA EL FOCO ---
    // Obtenemos la ventana principal para que el recibo sea su "hijo"
    const ventanaPrincipal = BrowserWindow.getFocusedWindow();

    const formatoAbono = datosAbono.formato || "ticket";
    const esCarta = formatoAbono === "carta" || formatoAbono === "CARTA";

    let ventanaImpresion = new BrowserWindow({
      show: false,
      parent: ventanaPrincipal || undefined,
      modal: true,
      width: esCarta ? 850 : 350,
      height: esCarta ? 600 : 650,
      title: esCarta ? "Imprimir Recibo - Carta" : "Imprimir Recibo - Ticket",
      autoHideMenuBar: true,
      minimizable: false,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false,
      },
    });

    const isDev = process.env.NODE_ENV === "development";
    const rutaAbono = esCarta
      ? "imprimir-abono-carta"
      : "imprimir-ticket-abono";
    const urlCarga = isDev
      ? `http://localhost:5173/#/${rutaAbono}`
      : `file://${path.join(__dirname, "../dist/index.html")}#/${rutaAbono}`;

    await ventanaImpresion.loadURL(urlCarga);

    // 🔥 FIX #1: Limpiar handler anterior ANTES de registrar el nuevo.
    // Evita el crash "Attempted to register a second handler" si el usuario
    // imprime más de un recibo de abono en la misma sesión.
    ipcMain.removeHandler("guardar-pdf-abono");

    ipcMain.once("ventana-ticket-lista", (evt) => {
      if (ventanaImpresion && !ventanaImpresion.isDestroyed()) {
        ventanaImpresion.webContents.send(
          "datos-para-imprimir",
          datosCompletos,
        );

        // Mostrar y forzar foco
        ventanaImpresion.show();
        ventanaImpresion.focus();
      }
    });

    ipcMain.handle("guardar-pdf-abono", async () => {
      if (!ventanaImpresion || ventanaImpresion.isDestroyed())
        return { success: false, error: "Ventana cerrada" };

      const { filePath, canceled } = await dialog.showSaveDialog(
        ventanaImpresion,
        {
          title: "Guardar Recibo de Abono",
          defaultPath: `Recibo_Abono_${datosAbono.idVenta ?? ""}_${new Date().toISOString().slice(0, 10)}.pdf`,
          filters: [{ name: "PDF", extensions: ["pdf"] }],
        },
      );

      if (canceled || !filePath)
        return { success: false, message: "Cancelado" };

      const pdfData = await ventanaImpresion.webContents.printToPDF({
        printBackground: true,
        margins: { marginType: "none" },
        pageSize: esCarta ? "Letter" : { width: 80_000, height: 600_000 },
      });

      fs.writeFileSync(filePath, pdfData);
      return { success: true };
    });

    ventanaImpresion.on("closed", () => {
      ipcMain.removeHandler("guardar-pdf-abono");
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error imprimiendo:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("anular-abono", async (_event, payload) => {
  console.log("🔄 [ANULAR-ABONO] Iniciando proceso...");
  console.log("📦 Payload:", payload);

  try {
    const { abonoId, motivo, usuarioId } = payload;

    if (!abonoId) throw new Error("ID de abono no proporcionado.");

    // 🛡️ P2 FIX: Recuperar sesión desde disco si la memoria es null
    if (!sesionUsuarioActivo) await restaurarSesionDesdeArchivo();

    // 🔥 FIX #4: Usar sesión del main process como fuente de verdad
    const idUsuarioReal =
      sesionUsuarioActivo?.id || (usuarioId ? Number(usuarioId) : null);
    if (!idUsuarioReal)
      throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");

    return await prisma.$transaction(async (tx) => {
      // 🔥 FIX #5: Require open caja
      const cajaCheck = await tx.cajaSesion.findFirst({
        where: { estado: "ABIERTA" },
      });
      if (!cajaCheck) {
        throw new Error(
          "No se puede anular sin una caja abierta. Abre la caja primero.",
        );
      }

      // 1. Obtener abono con información de venta
      const abono = await tx.abono.findUnique({
        where: { id: Number(abonoId) },
        include: {
          venta: {
            include: {
              abonos: true, // Necesario para recalcular
            },
          },
        },
      });

      if (!abono) throw new Error("El abono no existe.");
      if (abono.anulado) throw new Error("Este abono ya fue anulado.");

      const montoAbono = Number(abono.monto);
      console.log(`💰 Monto a anular: Q${montoAbono.toFixed(2)}`);

      // 2. Marcar como anulado
      await tx.abono.update({
        where: { id: abono.id },
        data: {
          anulado: true,
          motivoAnulacion: motivo || "Sin motivo especificado",
          anuladoPorId: idUsuarioReal,
          fechaAnulacion: new Date(),
        },
      });
      console.log("✅ Abono marcado como anulado");

      // 3. Devolver deuda al cliente
      // 3. Devolver deuda al cliente y recalcular saldo canónico
      await tx.cliente.update({
        where: { id: abono.clienteId },
        data: { saldoActual: { increment: montoAbono } },
      });
      await recalcularSaldoCliente(abono.clienteId, tx);
      console.log("✅ Deuda devuelta al cliente");

      // 4. Registrar movimiento de caja
      if (cajaCheck) {
        // 🔥 FIX: Reversar por método de pago separado + ventaId
        const efectivoAbono = Number(abono.pagoEfectivo || 0);
        const depositoAbono = Number(abono.pagoDeposito || 0);

        if (efectivoAbono > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaCheck.id,
              tipo: "EGRESO",
              metodoPago: "EFECTIVO",
              monto: efectivoAbono,
              descripcion: `ANULACIÓN ABONO #${abono.id} - Efectivo: ${motivo}`,
              ventaId: abono.ventaId,
              usuarioId: idUsuarioReal,
            },
          });
        }

        if (depositoAbono > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaCheck.id,
              tipo: "EGRESO",
              metodoPago: "DEPOSITO",
              monto: depositoAbono,
              // ✅ El motivo de anulación va en descripcion, NO en referenciaDeposito
              descripcion: abono.ventaId
                ? `ANULACIÓN ABONO #${abono.id} - Depósito: ${motivo}`
                : `ANULACIÓN SALDO A FAVOR #${abono.id} - ${motivo}`,
              // ✅ Se conserva la referencia original para trazabilidad bancaria
              referenciaDeposito: abono.referenciaBancaria || null,
              bancoDeposito: abono.bancoDeposito || null,
              ventaId: abono.ventaId,
              usuarioId: idUsuarioReal,
            },
          });
        }

        // Fallback: abonos legacy sin desglose
        if (efectivoAbono === 0 && depositoAbono === 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaCheck.id,
              tipo: "EGRESO",
              metodoPago: "EFECTIVO",
              monto: montoAbono,
              descripcion: `ANULACIÓN ABONO #${abono.id}: ${motivo}`,
              ventaId: abono.ventaId,
              usuarioId: idUsuarioReal,
            },
          });
        }
        console.log("✅ Movimiento de caja registrado");
      }

      // 5. 🔥 RECALCULAR ESTADO DE PAGO DE LA VENTA
      if (abono.ventaId && abono.venta) {
        const creditoOriginal = Number(abono.venta.pagoCredito || 0);
        const totalVenta = Number(abono.venta.total);

        // 🔥 FIX: Excluir abonos de saldo a favor
        const totalAbonado = abono.venta.abonos.reduce((sum, a) => {
          if (a.id === abono.id || a.anulado) return sum;

          const notaMencionaSaldoFavor = (a.nota || "")
            .toLowerCase()
            .includes("saldo a favor");
          const sinMetodosPago =
            Number(a.pagoEfectivo || 0) === 0 &&
            Number(a.pagoDeposito || 0) === 0;
          const esSaldoFavor =
            notaMencionaSaldoFavor || (sinMetodosPago && Number(a.monto) > 0);

          if (esSaldoFavor) return sum;
          return sum + Number(a.monto);
        }, 0);

        const deudaBase = creditoOriginal > 0 ? creditoOriginal : totalVenta;
        const deudaRestante = deudaBase - totalAbonado;
        const nuevoEstado = deudaRestante > 0.01 ? "PENDIENTE" : "PAGADO";

        await tx.venta.update({
          where: { id: abono.ventaId },
          data: { estadoPago: nuevoEstado },
        });

        console.log(`✅ Estado de venta #${abono.ventaId}: ${nuevoEstado}`);
        console.log(`   📊 Total: Q${totalVenta.toFixed(2)}`);
        console.log(`   💵 Abonado: Q${totalAbonado.toFixed(2)}`);
        console.log(`   🔴 Deuda: Q${deudaRestante.toFixed(2)}`);
      }

      console.log("✅ [ANULAR-ABONO] Proceso completado con éxito");
      return { success: true };
    });
  } catch (error: any) {
    console.error("❌ [ANULAR-ABONO] Error:", error.message);
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "registrar-ingreso-masivo",
  // 1. Agregamos usuarioId aquí también
  async (_event, { listaProductos, motivoGeneral, usuarioId }) => {
    try {
      const resultado = await prisma.$transaction(async (tx) => {
        const registrosProcesados = [];

        for (const item of listaProductos) {
          // 1. Actualizar stock de cada producto
          const p = await tx.producto.update({
            where: { id: Number(item.id) },
            data: { stock: { increment: Number(item.cantidad) } },
          });

          // 2. Crear movimiento
          await tx.movimientoInventario.create({
            data: {
              productoId: p.id,
              tipo: "ENTRADA",
              cantidad: Number(item.cantidad),
              motivo: motivoGeneral || "Ingreso por lote / Camión",

              // 🔥 CORRECCIÓN AQUÍ TAMBIÉN:
              usuarioId: sesionUsuarioActivo?.id || Number(usuarioId || 1),
            },
          });

          registrosProcesados.push(p);
        }
        return registrosProcesados;
      });

      return { success: true, count: resultado.length };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
);

ipcMain.handle(
  "registrar-venta",
  async (
    _,
    {
      carrito,
      clienteId,
      usuarioId,
      total,
      pagoEfectivo = 0,
      pagoDeposito = 0,
      pagoCredito = 0,
      pagoSaldoFavor = 0,
      efectivoRecibido = 0,
      referenciaDeposito = null,
      bancoDeposito = null,
      pagoCon = 0,
      tipoPago = "CONTADO",
      estadoEntrega = "ENTREGADO",
      fechaEntrega = null,
      notas = null,
    },
  ) => {
    console.log("📦 [REGISTRAR-VENTA] Iniciando proceso...");

    try {
      // 🛡️ SAFETY: normalizar carrito
      if (typeof carrito === "string") {
        try {
          carrito = JSON.parse(carrito);
        } catch {
          carrito = [];
        }
      }
      if (!Array.isArray(carrito) || carrito.length === 0) {
        throw new Error("El carrito está vacío o es inválido");
      }

      // 🛡️ FIX CRÍTICO: Recalcular total en backend desde el carrito.
      // Evita que un bug de redondeo en el frontend grabe una venta con total
      // distinto a la suma real de los detalles (desfasaría reportes de utilidad).
      const totalRecalculado = carrito.reduce((acc: number, item: any) => {
        const precio = Number(item.precioVenta) || 0;
        const cantidad = Number(item.cantidadVenta) || 0;
        const descuento = Number(item.descuento) || 0;
        return acc + (precio * cantidad - descuento);
      }, 0);

      if (Math.abs(totalRecalculado - Number(total)) > 0.01) {
        throw new Error(
          `⛔ Total inconsistente: enviado Q${Number(total).toFixed(2)}, calculado Q${totalRecalculado.toFixed(2)}. Reinicia la venta.`,
        );
      }

      // 🛡️ P2 FIX: Recuperar sesión desde disco si la memoria es null
      if (!sesionUsuarioActivo) await restaurarSesionDesdeArchivo();

      const idUsuarioReal =
        sesionUsuarioActivo?.id || (usuarioId ? Number(usuarioId) : null);
      if (!idUsuarioReal)
        throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");

      // PASO 1: VALIDAR CAJA ABIERTA
      // PASO 1: VALIDAR CAJA ABIERTA (pre-check rápido fuera de tx para mensaje amigable)
      const cajaPreCheck = await prisma.cajaSesion.findFirst({
        where: { estado: "ABIERTA" },
      });
      if (!cajaPreCheck) {
        throw new Error("⛔ No hay caja abierta. Debe abrir caja primero.");
      }

      // VALIDAR USUARIO
      const usr = await prisma.usuario.findUnique({
        where: { id: Number(idUsuarioReal) },
      });
      if (!usr) throw new Error("Usuario no encontrado");
      if (!usr.activo)
        throw new Error("Usuario desactivado, no puede registrar ventas");

      // PASO 2: VALIDAR INTEGRIDAD DE PAGOS
      const validacionPagos = validarPagosMixtos({
        total: Number(total),
        pagoEfectivo: Number(pagoEfectivo),
        pagoDeposito: Number(pagoDeposito),
        pagoCredito: Number(pagoCredito),
        pagoSaldoFavor: Number(pagoSaldoFavor) || 0,
      });
      if (!validacionPagos.valido) {
        throw new Error(validacionPagos.error);
      }

      // PASO 3: VALIDAR REFERENCIA DE DEPÓSITO
      // 🔥 FIX #5: Solo verificamos que no esté vacía aquí (validación rápida sin riesgo).
      // La verificación de DUPLICADOS se mueve al interior de $transaction (PASO 8)
      // para eliminar la race condition entre la validación y la escritura.
      // 🔥 P5 FIX: Referencia de depósito ahora es opcional — se usa "PENDIENTE" si está vacía
      if (Number(pagoDeposito) > 0) {
        if (!referenciaDeposito || referenciaDeposito.trim() === "") {
          referenciaDeposito = "PENDIENTE";
        }
      }

      // ✅ PASO 4 ELIMINADO — la validación de stock ahora es atómica dentro de la $transaction

      // PASO 5: VALIDAR CRÉDITO DEL CLIENTE
      if (Number(pagoCredito) > 0) {
        if (!clienteId) {
          throw new Error(
            "⛔ Debe seleccionar un cliente para ventas a crédito",
          );
        }

        const cliente = await prisma.cliente.findUnique({
          where: { id: Number(clienteId) },
        });
        if (!cliente) throw new Error("Cliente no encontrado");
        if (!cliente.activo) {
          throw new Error(
            "⛔ El cliente está desactivado y no puede realizar esta operación",
          );
        }

        const nombreClienteUpper = (cliente.nombre || "").toUpperCase().trim();
        const nitClienteUpper = (cliente.nit || "").toUpperCase().trim();

        const NITS_CF = ["CF", "C/F", "C.F.", "C-F"];
        const nombreEsCF =
          nombreClienteUpper === "CONSUMIDOR FINAL" ||
          nombreClienteUpper.startsWith("CONSUMIDOR F");
        const soloNitCF =
          NITS_CF.includes(nitClienteUpper) && !nombreClienteUpper;

        if (nombreEsCF || soloNitCF) {
          throw new Error(
            "⛔ No se puede otorgar crédito a Consumidor Final. Seleccione un cliente registrado.",
          );
        }

        if (Number(cliente.saldoActual) < 0) {
          const saldoFavorDisponible = Math.abs(Number(cliente.saldoActual));
          if (
            Number(pagoSaldoFavor) < saldoFavorDisponible &&
            Number(total) >= saldoFavorDisponible
          ) {
            throw new Error(
              `⛔ El cliente tiene Q${saldoFavorDisponible.toFixed(2)} a favor. Debe consumirlos totalmente antes de solicitar crédito adicional.`,
            );
          }
        }
      }
      // PASO 6: CALCULAR CAMBIO
      const cambio = calcularCambio({
        totalVenta: Number(total),
        efectivoRecibido: Number(efectivoRecibido),
        pagoDeposito: Number(pagoDeposito),
        pagoCredito: Number(pagoCredito),
        pagoSaldoFavor: Number(pagoSaldoFavor) || 0,
      });

      // PASO 7: DETERMINAR ESTADO DE PAGO
      const estadoPago = Number(pagoCredito) > 0 ? "PENDIENTE" : "PAGADO";

      // PASO 8: EJECUTAR TRANSACCIÓN
      const resultado = await prisma.$transaction(async (tx) => {
        // 🔥 FIX #2: Re-leer la caja DENTRO de la tx para evitar race condition.
        // Si alguien cierra la caja entre el pre-check y esta línea, la tx falla
        // de forma segura sin registrar dinero en una caja ya cerrada.
        const cajaAbierta = await tx.cajaSesion.findFirst({
          where: { estado: "ABIERTA" },
        });
        if (!cajaAbierta) {
          throw new Error(
            "⛔ La caja fue cerrada durante la operación. Intente nuevamente.",
          );
        }

        // 🔥 FIX #5: Validar referencia de depósito DENTRO de la tx para eliminar
        // race condition. Si dos ventas intentan usar la misma referencia
        // simultáneamente, la que llegue segunda fallará aquí (lectura con lock de tx).
        if (Number(pagoDeposito) > 0 && referenciaDeposito) {
          const validacionRef = await validarReferenciaDeposito(
            referenciaDeposito,
            undefined,
            undefined,
            tx,
          );
          if (!validacionRef.valida) throw new Error(validacionRef.error);
        }

        // ✅ R1 FIX: validar Y decrementar stock en operación atómica dentro de la tx
        for (const item of carrito) {
          const productoActualizado = await tx.producto.update({
            where: { id: item.id },
            data: { stock: { decrement: Number(item.cantidadVenta) } },
            select: { id: true, nombre: true, stock: true },
          });

          if (Number(productoActualizado.stock) < 0) {
            // El decrement dejó el stock negativo: abortar la transacción
            const stockAntes =
              Number(productoActualizado.stock) + Number(item.cantidadVenta);
            throw new Error(
              `Stock insuficiente para ${productoActualizado.nombre}. ` +
                `Disponible: ${stockAntes}, Solicitado: ${item.cantidadVenta}`,
            );
          }
        }

        // 8.1 Crear venta
        const nuevaVenta = await tx.venta.create({
          data: {
            total: Number(total),
            pagoEfectivo: Number(pagoEfectivo),
            pagoDeposito: Number(pagoDeposito),
            pagoCredito: Number(pagoCredito),
            referenciaBancaria:
              referenciaDeposito?.trim().toUpperCase() || null,
            bancoDeposito: bancoDeposito?.trim() || null,
            pagoCon: Number(efectivoRecibido),
            cambio: Number(cambio),
            clienteId: clienteId ? Number(clienteId) : null,
            usuarioId: idUsuarioReal,
            estadoPago,
            estadoEntrega,
            tipoPago: estadoPago === "PENDIENTE" ? "CREDITO" : "CONTADO",
            fechaEntrega,
            notas,
            detalles: {
              create: carrito.map((item: any) => ({
                productoId: item.id,
                cantidad: Number(item.cantidadVenta),
                precioUnit: Number(item.precioVenta),
                descuento: Number(item.descuento || 0),
                subtotal:
                  Number(item.precioVenta) * Number(item.cantidadVenta) -
                  Number(item.descuento || 0),
              })),
            },
          },
          include: { usuario: true, cliente: true },
        });

        // 8.3 Registrar en kardex
        await tx.movimientoInventario.createMany({
          data: carrito.map((item: any) => ({
            productoId: item.id,
            tipo: "SALIDA",
            cantidad: Number(item.cantidadVenta),
            motivo: `Venta #${nuevaVenta.id}`,
            usuarioId: idUsuarioReal,
          })),
        });

        // 8.4 REGISTRAR MOVIMIENTOS DE CAJA
        if (Number(pagoEfectivo) > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "INGRESO",
              metodoPago: "EFECTIVO",
              monto: Number(pagoEfectivo),
              descripcion: `Venta #${nuevaVenta.id} - Pago Efectivo`,
              ventaId: nuevaVenta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }

        if (Number(pagoDeposito) > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "INGRESO",
              metodoPago: "DEPOSITO",
              monto: Number(pagoDeposito),
              descripcion: `Venta #${nuevaVenta.id} - Depósito`,
              referenciaDeposito:
                referenciaDeposito?.trim().toUpperCase() || null,
              bancoDeposito: bancoDeposito?.trim() || null,
              ventaId: nuevaVenta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }

        // 8.5 ACTUALIZAR SALDO DEL CLIENTE (CRÉDITO NUEVO)
        if (Number(pagoCredito) > 0 && clienteId) {
          await tx.cliente.update({
            where: { id: clienteId },
            data: { saldoActual: { increment: Number(pagoCredito) } },
          });
          await recalcularSaldoCliente(Number(clienteId), tx);
        }

        // 8.6 CONSUMIR SALDO A FAVOR
        // 🔥 FIX ROJO #3: El diseño anterior creaba un abono con ventaId SIN anular
        // el anticipo original (ventaId=null). Esto hacía que recalcularSaldoCliente
        // contara AMBOS (anticipo + abono de consumo), duplicando el saldo a favor.
        //
        // Solución: consumir los anticipos directamente (FIFO) marcándolos como anulados,
        // sin crear un nuevo abono. El recálculo canónico se ejecuta AL FINAL,
        // cuando los anticipos ya han desaparecido de la suma.
        if (Number(pagoSaldoFavor) > 0 && clienteId) {
          // Buscar anticipos activos del cliente, orden FIFO (más antiguos primero)
          const anticiposActivos = await tx.abono.findMany({
            where: {
              clienteId: Number(clienteId),
              ventaId: null, // son anticipos, no abonos de venta
              anulado: false,
            },
            orderBy: { fecha: "asc" },
            select: { id: true, monto: true },
          });

          let pendienteDeConsumir = Number(pagoSaldoFavor);

          for (const anticipo of anticiposActivos) {
            if (pendienteDeConsumir <= 0.01) break;

            const montoAnticipo = Number(anticipo.monto);

            if (montoAnticipo <= pendienteDeConsumir + 0.01) {
              // Consumo total: anular el anticipo completo
              await tx.abono.update({
                where: { id: anticipo.id },
                data: {
                  anulado: true,
                  motivoAnulacion: `Consumido en Venta #${nuevaVenta.id}`,
                  anuladoPorId: idUsuarioReal,
                  fechaAnulacion: new Date(),
                },
              });
              pendienteDeConsumir -= montoAnticipo;
            } else {
              // Consumo parcial: reducir el monto del anticipo por el resto
              await tx.abono.update({
                where: { id: anticipo.id },
                data: { monto: montoAnticipo - pendienteDeConsumir },
              });
              pendienteDeConsumir = 0;
            }
          }

          // Recalcular DESPUÉS de que los anticipos ya fueron consumidos ✅
          await recalcularSaldoCliente(Number(clienteId), tx);
        }

        // Auditoría
        const partes = [`Total: Q${Number(total).toFixed(2)}`];
        if (Number(pagoEfectivo) > 0) partes.push(`Efec: Q${pagoEfectivo}`);
        if (Number(pagoDeposito) > 0) partes.push(`Dep: Q${pagoDeposito}`);
        if (Number(pagoCredito) > 0) partes.push(`Cred: Q${pagoCredito}`);
        if (Number(pagoSaldoFavor) > 0)
          partes.push(`S.Favor: Q${pagoSaldoFavor}`);

        await registrarAuditoria(
          "VENTA_CREADA",
          "Venta",
          nuevaVenta.id,
          `${partes.join(" | ")}`,
          idUsuarioReal,
          tx,
        );

        return {
          id: nuevaVenta.id,
          total: Number(nuevaVenta.total),
          pagoEfectivo: Number(nuevaVenta.pagoEfectivo),
          pagoDeposito: Number(nuevaVenta.pagoDeposito),
          pagoCredito: Number(nuevaVenta.pagoCredito),
          pagoSaldoFavor: Number(pagoSaldoFavor) || 0,
          pagoCon: Number(nuevaVenta.pagoCon),
          cambio: Number(nuevaVenta.cambio),
          estadoPago: nuevaVenta.estadoPago,
          createdAt: nuevaVenta.createdAt.toISOString(),
          usuario: nuevaVenta.usuario
            ? { id: nuevaVenta.usuario.id, nombre: nuevaVenta.usuario.nombre }
            : null,
          cliente: nuevaVenta.cliente
            ? {
                id: nuevaVenta.cliente.id,
                nombre: nuevaVenta.cliente.nombre,
                saldoActual: Number(nuevaVenta.cliente.saldoActual),
              }
            : null,
        };
      });

      return { success: true, data: resultado };
    } catch (error) {
      console.error("❌ [REGISTRAR-VENTA] Error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido",
      };
    }
  },
);

ipcMain.handle(
  "obtener-ventas",
  async (_event, opciones?: { page?: number; limit?: number }) => {
    try {
      // 🔥 FIX #8: Paginación con cursor
      const page = opciones?.page || 1;
      const limit = opciones?.limit || 200;
      const skip = (page - 1) * limit;

      const [ventas, totalCount] = await Promise.all([
        prisma.venta.findMany({
          include: {
            cliente: true,
            usuario: true,
            abonos: { include: { usuario: true } },
            detalles: {
              include: { producto: true },
            },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.venta.count(),
      ]);

      const ventasLimpias = ventas.map((v) => {
        const eventosAbonos = v.abonos.map((abono) => ({
          id: `abono-${abono.id}`,
          accion: "💰 ABONO RECIBIDO",
          descripcion: `Pago de Q${Number(abono.monto).toFixed(2)} (${Number(abono.pagoDeposito) > 0 ? "Depósito" : "Efectivo"}). ${abono.nota ? `Nota: ${abono.nota}` : ""}`,
          createdAt: abono.fecha.toISOString(),
          usuario: { nombre: abono.usuario?.nombre || "Caja" },
        }));

        const otrosEventos: any[] = [];
        const historialCompleto = [...eventosAbonos, ...otrosEventos].sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );

        return {
          id: Number(v.id),
          total: Number(v.total),
          anulada: v.anulada,
          motivoAnulacion: v.motivoAnulacion,
          pagoCon: Number(v.pagoCon),
          cambio: Number(v.cambio),
          estadoPago: v.estadoPago,
          estadoEntrega: v.estadoEntrega,
          tipoPago: v.tipoPago,
          fechaEntrega: v.fechaEntrega
            ? new Date(v.fechaEntrega).toISOString()
            : null,
          createdAt: v.createdAt.toISOString(),
          pagoEfectivo: Number(v.pagoEfectivo || 0),
          pagoDeposito: Number(v.pagoDeposito || 0),
          pagoCredito: Number(v.pagoCredito || 0),
          referenciaBancaria: v.referenciaBancaria || null,
          bancoDeposito: v.bancoDeposito || null,

          historial: historialCompleto,

          abonos: v.abonos.map((a) => ({
            id: Number(a.id),
            ventaId: Number(v.id), // ← fix: garantiza que nunca llegue undefined
            monto: Number(a.monto),
            fecha: a.fecha.toISOString(),
            nota: a.nota,
            anulado: a.anulado,
            motivoAnulacion: a.motivoAnulacion,
            pagoEfectivo: Number(a.pagoEfectivo || 0),
            pagoDeposito: Number(a.pagoDeposito || 0),
            referenciaBancaria: a.referenciaBancaria || null,
            bancoDeposito: a.bancoDeposito || null,
            usuario: a.usuario?.nombre || "Sistema",
          })),

          usuario: v.usuario ? { nombre: v.usuario.nombre } : null,
          cliente: v.cliente
            ? {
                id: Number(v.cliente.id),
                nombre: v.cliente.nombre,
                saldoActual: Number(v.cliente.saldoActual),
              }
            : null,
          detalles: v.detalles.map((d) => ({
            id: Number(d.id),
            productoId: Number(d.productoId),
            cantidad: Number(d.cantidad),
            cantidadEntregada: Number(d.cantidadEntregada || 0),
            descuento: Number(d.descuento || 0),
            precioUnitario: Number(
              (d as any).precioUnit || (d as any).precioUnitario || 0,
            ),
            subtotal: Number((d as any).subtotal || 0),
            producto: {
              id: Number(d.producto.id),
              nombre: d.producto.nombre,
              codigoBarras: d.producto.codigoBarras,
              precioVenta: Number(d.producto.precioVenta),
              precioCompra: Number(d.producto.precioCompra),
            },
          })),
        };
      });

      return {
        success: true,
        data: JSON.parse(JSON.stringify(ventasLimpias)),
        pagination: {
          page,
          limit,
          total: totalCount,
          pages: Math.ceil(totalCount / limit),
        },
      };
    } catch (error: any) {
      console.error("Error fatal obteniendo ventas:", error);
      return { success: false, error: error.message };
    }
  },
);

// --- A. EDITAR CLIENTE (CORREGIDO) ---
ipcMain.handle("editar-cliente", async (_, { id, data }) => {
  try {
    // Validación de NIT duplicado al editar (excluyendo al propio cliente)
    const nitLimpio = data.nit?.trim() || "C/F"; // Asumiendo que envías NIT al editar

    if (nitLimpio !== "C/F" && nitLimpio !== "") {
      const duplicado = await prisma.cliente.findFirst({
        where: {
          nit: nitLimpio,
          NOT: { id: Number(id) }, // Que no sea yo mismo
        },
      });
      if (duplicado) {
        return {
          success: false,
          error: `El NIT ${nitLimpio} ya está en uso por ${duplicado.nombre}.`,
        };
      }
    }

    const clienteActualizado = await prisma.cliente.update({
      where: { id: Number(id) },
      data: {
        nombre: data.nombre.trim(),
        telefono: data.telefono?.trim(),
        direccion: data.direccion?.trim(),
        nit: nitLimpio, // Asegúrate de enviar esto desde el frontend
      },
    });

    const clienteLimpio = JSON.parse(JSON.stringify(clienteActualizado));
    return { success: true, data: clienteLimpio };
  } catch (error: any) {
    console.error("Error al editar cliente:", error);
    return { success: false, error: error.message };
  }
});

// --- B. ELIMINAR CLIENTE (SOFT DELETE) ---
ipcMain.handle("eliminar-cliente", async (_, id) => {
  try {
    const cliente = await prisma.cliente.findUnique({
      where: { id: Number(id) },
    });

    if (!cliente) throw new Error("Cliente no encontrado");

    // 🛡️ Proteger al cliente CF del sistema, nunca puede archivarse
    if (cliente.nit === "CF" && cliente.nombre === "CF") {
      return {
        success: false,
        error: "El cliente 'CF' es del sistema y no puede ser archivado.",
      };
    }

    await prisma.cliente.update({
      where: { id: Number(id) },
      data: { activo: false },
    });

    return { success: true, message: "Cliente archivado correctamente." };
  } catch (error: any) {
    console.error("Error al eliminar cliente:", error);
    return { success: false, error: error.message };
  }
});

// --- D. REACTIVAR CLIENTE (REVIVIR) ---
ipcMain.handle("reactivar-cliente", async (_, id) => {
  try {
    const cliente = await prisma.cliente.update({
      where: { id: Number(id) },
      data: { activo: true }, // Simplemente lo volvemos a despertar
    });
    return { success: true, message: "Cliente reactivado exitosamente." };
  } catch (error: any) {
    console.error("Error reactivando cliente:", error);
    return { success: false, error: error.message };
  }
});

// --- CARGAR SALDO A FAVOR (ANTICIPO) ---
ipcMain.handle(
  "cargar-saldo",
  async (event, { clienteId, monto, metodo, referencia, banco, usuarioId }) => {
    try {
      const cajaAbierta = await prisma.cajaSesion.findFirst({
        where: { estado: "ABIERTA" },
        orderBy: { fechaInicio: "desc" },
      });

      if (!cajaAbierta) {
        return {
          success: false,
          error: "No hay Caja Abierta. Abra caja primero.",
        };
      }

      const resultado = await prisma.$transaction(async (tx) => {
        // PASO 1: Obtener cliente y verificar deuda actual
        const cliente = await tx.cliente.findUnique({
          where: { id: clienteId },
          select: {
            id: true,
            nombre: true,
            saldoActual: true,
            activo: true,
          },
        });

        if (!cliente) {
          throw new Error("Cliente no encontrado");
        }

        if (!cliente.activo) {
          throw new Error(
            "⛔ El cliente está desactivado y no puede realizar esta operación",
          );
        }

        const deudaActual = Number(cliente.saldoActual || 0);
        let montoRestante = Number(monto);
        let ventasAmortizadas = 0;
        const ventasAmortizadasDetalle = [];

        console.log(
          `💰 Cargar Saldo: Cliente "${cliente.nombre}" | Monto Q${monto} | Deuda actual Q${deudaActual.toFixed(2)}`,
        );

        // PASO 2: LÓGICA FIFO - Si tiene deuda, pagar ventas antiguas primero
        if (deudaActual > 0) {
          console.log(`🔍 Cliente tiene deuda. Aplicando FIFO...`);

          const ventasPendientes = await tx.venta.findMany({
            where: {
              clienteId: clienteId,
              estadoPago: { in: ["PENDIENTE", "PARCIAL"] },
              anulada: false,
            },
            orderBy: {
              createdAt: "asc",
            },
            select: {
              id: true,
              createdAt: true,
              total: true,
              pagoEfectivo: true,
              pagoDeposito: true,
              pagoCredito: true,
              estadoPago: true,
            },
          });

          // PASO 3: Iterar ventas y abonar hasta agotar el monto
          for (const venta of ventasPendientes) {
            if (montoRestante <= 0.01) break;

            const abonosVenta = await tx.abono.aggregate({
              where: {
                ventaId: venta.id,
                anulado: false,
              },
              _sum: {
                monto: true,
              },
            });

            const totalAbonado = Number(abonosVenta._sum.monto || 0);
            const creditoOriginal = Number(venta.pagoCredito || 0);

            if (creditoOriginal <= 0) continue;

            const saldoPendiente = creditoOriginal - totalAbonado;

            if (saldoPendiente > 0.01) {
              const montoAbonar = Math.min(montoRestante, saldoPendiente);

              // PASO 4: Crear el abono vinculado a la venta
              const abonoFifo = await tx.abono.create({
                data: {
                  ventaId: venta.id,
                  clienteId: clienteId,
                  monto: montoAbonar,
                  pagoEfectivo: metodo === "EFECTIVO" ? montoAbonar : 0,
                  pagoDeposito: metodo === "DEPOSITO" ? montoAbonar : 0,
                  referenciaBancaria: metodo === "DEPOSITO" ? referencia : null,
                  bancoDeposito: metodo === "DEPOSITO" ? banco : null,
                  nota: `Abono automático vía Cargar Saldo (FIFO)`,
                  usuarioId: usuarioId,
                  anulado: false,
                  fecha: new Date(),
                },
              });

              // PASO 5: Actualizar estado de la venta
              const nuevoSaldoPendiente = saldoPendiente - montoAbonar;
              const nuevoEstado =
                nuevoSaldoPendiente <= 0.01 ? "PAGADO" : "PARCIAL";

              await tx.venta.update({
                where: { id: venta.id },
                data: { estadoPago: nuevoEstado },
              });

              // PASO 6: Auditoría
              await tx.auditoria.create({
                data: {
                  accion: "ABONO_RECIBIDO",
                  entidad: "Abono",
                  entidadId: venta.id,
                  descripcion: `Abono FIFO: Q${montoAbonar.toFixed(2)}. Estado: ${nuevoEstado}`,
                  usuarioId: usuarioId,
                  createdAt: new Date(),
                },
              });

              // PASO 7: Movimiento de caja
              await tx.movimientoCaja.create({
                data: {
                  cajaSesionId: cajaAbierta.id,
                  tipo: "INGRESO",
                  metodoPago: metodo === "EFECTIVO" ? "EFECTIVO" : "DEPOSITO",
                  monto: montoAbonar,
                  descripcion: `Abono de ${cliente.nombre} (#${abonoFifo.id})`,
                  referenciaDeposito: metodo === "DEPOSITO" ? referencia : null,
                  bancoDeposito: metodo === "DEPOSITO" ? banco : null,
                  usuarioId: usuarioId,
                  ventaId: venta.id,
                  fecha: new Date(),
                },
              });

              ventasAmortizadasDetalle.push({
                ventaId: venta.id,
                monto: montoAbonar,
                fechaVenta: venta.createdAt,
              });

              montoRestante -= montoAbonar;
              ventasAmortizadas++;
            }
          }
        }

        const montoAplicadoADeuda = Number(monto) - montoRestante;

        // PASO 9: Si sobra dinero, crear registro de ANTICIPO
        if (montoRestante > 0.01) {
          await tx.abono.create({
            data: {
              ventaId: null,
              clienteId: clienteId,
              monto: montoRestante,
              pagoEfectivo: metodo === "EFECTIVO" ? montoRestante : 0,
              pagoDeposito: metodo === "DEPOSITO" ? montoRestante : 0,
              referenciaBancaria: metodo === "DEPOSITO" ? referencia : null,
              bancoDeposito: metodo === "DEPOSITO" ? banco : null,
              nota: `Carga de saldo a favor (Anticipo)`,
              usuarioId: usuarioId,
              anulado: false,
              fecha: new Date(),
            },
          });

          // 🔥 P3 FIX: Registrar MovimientoCaja INGRESO para el anticipo
          // Sin esto, el dinero entra al saldo del cliente pero no aparece en la caja física
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "INGRESO",
              metodoPago: metodo === "EFECTIVO" ? "EFECTIVO" : "DEPOSITO",
              monto: montoRestante,
              descripcion: `Carga Saldo a Favor - ${cliente.nombre}`,
              referenciaDeposito: metodo === "DEPOSITO" ? referencia : null,
              bancoDeposito: metodo === "DEPOSITO" ? banco : null,
              usuarioId: usuarioId,
              ventaId: null,
              fecha: new Date(),
            },
          });

          await tx.auditoria.create({
            data: {
              accion: "SALDO_CARGADO",
              entidad: "Cliente",
              entidadId: clienteId,
              descripcion: `Carga de saldo a favor: Q${montoRestante.toFixed(2)}`,
              usuarioId: usuarioId,
              createdAt: new Date(),
            },
          });
        }

        // ✅ R5 FIX: recalcularSaldoCliente SIEMPRE al final,
        // independientemente de si hubo anticipo o solo amortización.
        await recalcularSaldoCliente(clienteId, tx);

        // PASO 10: Feedback
        let mensaje =
          ventasAmortizadas > 0
            ? `✅ Amortizadas ${ventasAmortizadas} ventas (Q${montoAplicadoADeuda.toFixed(2)})`
            : `✅ Saldo cargado: Q${Number(monto).toFixed(2)} a favor`;

        if (ventasAmortizadas > 0 && montoRestante > 0.01) {
          mensaje += `\n💰 Q${montoRestante.toFixed(2)} extra como saldo a favor`;
        }

        return {
          mensaje,
          montoAplicadoADeuda,
          montoRestante,
          ventasAmortizadas,
          ventasAmortizadasDetalle,
        };
      });

      return {
        success: true,
        mensaje: resultado.mensaje,
        detalles: resultado,
      };
    } catch (error) {
      console.error("❌ Error en cargarSaldo:", error);
      return {
        success: false,
        error: error.message || "Error al cargar saldo",
      };
    }
  },
);

ipcMain.handle("obtener-clientes", async () => {
  try {
    const clientes = await prisma.cliente.findMany({
      orderBy: { nombre: "asc" },
    });
    // Limpieza de Decimal para Electron
    return {
      success: true,
      data: clientes.map((c: any) => ({
        ...c,
        limiteCredito: Number(c.limiteCredito),
        saldoActual: Number(c.saldoActual),
      })),
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Guardar o Crear Cliente
ipcMain.handle("guardar-cliente", async (_event, datos) => {
  try {
    // Limpieza básica
    const nitLimpio = datos.nit?.trim() || "C/F";
    // Si el NIT viene vacío, lo convertimos a "C/F" (Consumidor Final)
    // OJO: Si tu lógica de negocio requiere NIT único incluso para C/F, avísame.
    // Lo estándar en Guatemala es que "C/F" se repita, pero NITs reales no.
    // Si tu campo NIT en Prisma es @unique, fallará con varios C/F.
    // RECOMENDACIÓN: El campo NIT en Prisma NO debe ser @unique si permites C/F repetidos.
    // Si quieres unicidad solo en NITs reales, hay que validarlo manualmente antes de crear.

    // VALIDACIÓN MANUAL DE DUPLICADOS (Mejor que try/catch para este caso)
    if (nitLimpio !== "C/F" && nitLimpio !== "") {
      const existente = await prisma.cliente.findFirst({
        where: { nit: nitLimpio, activo: true },
      });
      if (existente) {
        return {
          success: false,
          error: `El NIT ${nitLimpio} ya pertenece a ${existente.nombre}.`,
        };
      }
    }

    const nuevoCliente = await prisma.cliente.create({
      data: {
        nombre: datos.nombre.trim(),
        telefono: datos.telefono?.trim(),
        direccion: datos.direccion?.trim(),
        nit: nitLimpio,
        limiteCredito: Number(datos.limiteCredito) || 0,
        saldoActual: 0,
      },
    });

    // Limpieza de retorno
    const clienteLimpio = JSON.parse(JSON.stringify(nuevoCliente));
    return { success: true, data: clienteLimpio };
  } catch (error: any) {
    console.error("Error al guardar cliente:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("obtener-historial-producto", async (_event, productoId) => {
  try {
    const historial = await prisma.movimientoInventario.findMany({
      where: { productoId: Number(productoId) },
      orderBy: { createdAt: "desc" },
      include: { usuario: true },
    });

    const historialLimpio = historial.map((mov) => ({
      ...mov,
      id: Number(mov.id),
      cantidad: Number(mov.cantidad),
      createdAt: mov.createdAt.toISOString(),
      usuario: mov.usuario
        ? { id: Number(mov.usuario.id), nombre: mov.usuario.nombre }
        : null,
    }));

    return { success: true, data: JSON.parse(JSON.stringify(historialLimpio)) };
  } catch (error: any) {
    console.error("❌ Error en obtener-historial-producto:", error);
    return { success: false, error: error.message };
  }
});

// 2. MODIFICAR EL HANDLER DE SUBIDA
ipcMain.handle("seleccionar-imagen", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: "Imágenes", extensions: ["jpg", "png", "jpeg", "webp"] }],
  });

  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  const extension = path.extname(filePath);
  // Usamos timestamp para nombre único: "17458293-imagen.jpg"
  const fileName = `${Date.now()}${extension}`;
  const destinationFolder = path.join(
    app.getPath("userData"),
    "imagenes-productos",
  );

  await fs.promises.mkdir(destinationFolder, { recursive: true });

  const finalPath = path.join(destinationFolder, fileName);

  // 👇 AQUÍ TAMBIÉN AGREGAS .promises
  await fs.promises.copyFile(filePath, finalPath);

  return fileName;
});

ipcMain.handle("obtener-ruta-imagenes", () => {
  const ruta = path.join(app.getPath("userData"), "imagenes-productos");
  return ruta;
});

// --- 3. INICIO DE LA APP ---
app.whenReady().then(async () => {
  try {
    console.log("🚀 Electron está listo, inicializando...");

    // --- 1. REGISTRAR PROTOCOLO 'media://' ---
    protocol.handle("media", (request) => {
      const imageName = request.url.replace("media://", "");
      // Ajusta 'imagenes-productos' si tu carpeta se llama diferente
      const fullPath = path.join(
        app.getPath("userData"),
        "imagenes-productos",
        imageName,
      );
      return net.fetch(pathToFileURL(fullPath).toString());
    });

    // --- 2. GESTIÓN DE BASE DE DATOS (Orden Importante) ---
    console.log("🔄 Conectando/Sincronizando base de datos...");

    // 🔥 FIX #6: Garantizar existencia de DB de forma asíncrona ANTES de migrar.
    // Reemplaza el bloque síncrono fs.copyFileSync que existía en el top-level.
    await garantizarBaseDeDatos();
    await ejecutarMigraciones();
    await inicializarBaseDeDatos();
    await restaurarSesionDesdeArchivo();
    await mantenimientoBaseDeDatos();

    // --- 3. CREAR VENTANA (Solo una vez) ---
    createWindow();
    console.log("✅ Ventana creada exitosamente");
  } catch (error: any) {
    console.error("💥 ERROR CRÍTICO AL INICIALIZAR:", error);
    dialog.showErrorBox(
      "Error de Inicio",
      `La aplicación no pudo inicializarse:\n\n${error.message}`,
    );
    app.quit();
  }
});

ipcMain.handle("actualizar-entrega", async (_, ventaId) => {
  try {
    const venta = await prisma.$transaction(async (tx) => {
      const detalles = await tx.detalleVenta.findMany({
        where: { ventaId: Number(ventaId) },
      });
      for (const d of detalles) {
        await tx.detalleVenta.update({
          where: { id: d.id },
          data: { cantidadEntregada: d.cantidad },
        });
      }
      return await tx.venta.update({
        where: { id: Number(ventaId) },
        data: { estadoEntrega: "ENTREGADO", fechaEntrega: new Date() },
      });
    });

    const ventaLimpia = {
      ...venta,
      total: Number(venta.total),
      pagoCon: Number(venta.pagoCon),
      cambio: Number(venta.cambio),
      pagoEfectivo: Number(venta.pagoEfectivo || 0),
      pagoDeposito: Number(venta.pagoDeposito || 0),
      pagoCredito: Number(venta.pagoCredito || 0),
      createdAt: venta.createdAt.toISOString(),
      //updatedAt: venta.updatedAt ? venta.updatedAt.toISOString() : null,
      fechaEntrega: venta.fechaEntrega
        ? new Date(venta.fechaEntrega).toISOString()
        : null,
    };

    return { success: true, data: JSON.parse(JSON.stringify(ventaLimpia)) };
  } catch (error: any) {
    console.error("Error en actualizar-entrega:", error);
    return { success: false, error: error.message };
  }
});

// --- ENTREGA PARCIAL ---
ipcMain.handle(
  "entrega-parcial",
  async (
    _,
    {
      ventaId,
      entregas,
    }: {
      ventaId: number;
      entregas: { detalleId: number; cantidadEntregar: number }[];
    },
  ) => {
    try {
      return await prisma.$transaction(async (tx) => {
        const venta = await tx.venta.findUnique({
          where: { id: Number(ventaId) },
          include: { detalles: true },
        });
        if (!venta) throw new Error("Venta no encontrada");
        if (venta.estadoEntrega === "ENTREGADO")
          throw new Error("Esta venta ya fue entregada completamente");

        // Actualizar cada detalle con la cantidad entregada
        for (const e of entregas) {
          const detalle = venta.detalles.find((d) => d.id === e.detalleId);
          if (!detalle) continue;

          const yaEntregado = Number(detalle.cantidadEntregada);
          const nuevaEntrega = Number(e.cantidadEntregar);
          const totalEntregado = yaEntregado + nuevaEntrega;
          const cantidadTotal = Number(detalle.cantidad);

          if (totalEntregado > cantidadTotal) {
            throw new Error(
              `No se puede entregar más de lo vendido para el producto del detalle #${detalle.id}`,
            );
          }

          await tx.detalleVenta.update({
            where: { id: e.detalleId },
            data: { cantidadEntregada: totalEntregado },
          });
        }

        // Verificar si TODO fue entregado
        const detallesActualizados = await tx.detalleVenta.findMany({
          where: { ventaId: Number(ventaId) },
        });

        const todoEntregado = detallesActualizados.every(
          (d) => Number(d.cantidadEntregada) >= Number(d.cantidad) - 0.001,
        );

        const algunoEntregado = detallesActualizados.some(
          (d) => Number(d.cantidadEntregada) > 0,
        );

        let nuevoEstado = venta.estadoEntrega;
        if (todoEntregado) {
          nuevoEstado = "ENTREGADO";
        } else if (algunoEntregado) {
          nuevoEstado = "PARCIAL";
        }

        await tx.venta.update({
          where: { id: Number(ventaId) },
          data: {
            estadoEntrega: nuevoEstado,
            fechaEntrega: todoEntregado ? new Date() : null,
          },
        });

        const detallesEntregados = entregas
          .filter((e) => e.cantidadEntregar > 0)
          .map((e) => `Detalle#${e.detalleId}: ${e.cantidadEntregar}`)
          .join(", ");
        await registrarAuditoria(
          nuevoEstado === "ENTREGADO" ? "ENTREGA_TOTAL" : "ENTREGA_PARCIAL",
          "Venta",
          Number(ventaId),
          `Estado → ${nuevoEstado} | ${detallesEntregados}`,
          null,
          tx,
        );

        return { success: true, estadoEntrega: nuevoEstado };
      });
    } catch (error: any) {
      console.error("❌ Error en entrega-parcial:", error);
      return { success: false, error: error.message };
    }
  },
);

// --- LIQUIDAR VENTA (Pagar deuda restante de una venta específica) ---
ipcMain.handle("liquidar-venta", async (_, ventaId) => {
  try {
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
    });

    if (!cajaAbierta) {
      return {
        success: false,
        error: "No hay Caja Abierta. Abra caja primero.",
      };
    }

    const resultado = await prisma.$transaction(async (tx) => {
      // 1. Obtener venta
      const venta = await tx.venta.findUnique({
        where: { id: Number(ventaId) },
        include: { cliente: true },
      });

      if (!venta) throw new Error("Venta no encontrada");
      if (venta.estadoPago === "PAGADO")
        throw new Error("Esta venta ya está pagada");
      if (!venta.clienteId)
        throw new Error("Esta venta no tiene cliente asociado");
      // 🔥 FIX #4: validar que el cliente no esté desactivado (zombi)
      if (venta.cliente && !venta.cliente.activo)
        throw new Error(
          `⛔ El cliente "${venta.cliente.nombre}" está desactivado y no puede liquidar deudas.`,
        );

      // 2. Calcular saldo pendiente real
      const creditoOriginal = Number(venta.pagoCredito || 0);
      const deudaBase =
        creditoOriginal > 0
          ? creditoOriginal
          : venta.estadoPago === "PENDIENTE"
            ? Number(venta.total)
            : 0;

      const abonosRealizados = await tx.abono.findMany({
        where: { ventaId: Number(ventaId), anulado: false },
      });
      const totalAbonado = abonosRealizados.reduce(
        (acc, a) => acc + Number(a.monto),
        0,
      );
      const saldoPendiente = Math.max(0, deudaBase - totalAbonado);

      // 3. Si hay saldo pendiente, crear abono de liquidación
      if (saldoPendiente > 0.01) {
        await tx.abono.create({
          data: {
            ventaId: Number(ventaId),
            clienteId: venta.clienteId,
            monto: saldoPendiente,
            pagoEfectivo: saldoPendiente,
            pagoDeposito: 0,
            nota: `Liquidación total de venta #${ventaId}`,
            usuarioId: sesionUsuarioActivo?.id || null,
            anulado: false,
            fecha: new Date(),
          },
        });

        await tx.movimientoCaja.create({
          data: {
            cajaSesionId: cajaAbierta.id,
            tipo: "INGRESO",
            metodoPago: "EFECTIVO",
            monto: saldoPendiente,
            descripcion: `Liquidación venta #${ventaId} - ${venta.cliente?.nombre || "Cliente"}`,
            ventaId: Number(ventaId),
            usuarioId: sesionUsuarioActivo?.id || null,
            fecha: new Date(),
          },
        });

        // ✅ R3 FIX: eliminado el decrement manual de saldoActual
      }

      // 4. Marcar como PAGADA
      const ventaActualizada = await tx.venta.update({
        where: { id: Number(ventaId) },
        data: { estadoPago: "PAGADO" },
      });

      // ✅ R3 FIX: recalcular saldo canónicamente después de marcar PAGADO.
      // La venta ya no figura como PENDIENTE, por lo que recalcularSaldoCliente
      // la excluirá automáticamente sin necesitar decrement manual.
      if (venta.clienteId) {
        await recalcularSaldoCliente(venta.clienteId, tx);
      }

      return ventaActualizada;
    });

    const ventaLimpia = {
      ...resultado,
      total: Number(resultado.total),
      pagoCon: Number(resultado.pagoCon),
      cambio: Number(resultado.cambio),
      createdAt: resultado.createdAt,
    };

    return { success: true, data: ventaLimpia };
  } catch (error: any) {
    console.error("Error al liquidar:", error);
    return { success: false, error: error.message };
  }
});

// --- REALIZAR ABONO (OPTIMIZADO PARA IMPRESIÓN) ---
ipcMain.handle(
  "realizar-abono",
  async (
    _,
    {
      ventaId,
      monto,
      nota,
      usuarioId,
      // 🔥 NUEVOS PARÁMETROS
      pagoEfectivo = 0,
      pagoDeposito = 0,
      referenciaDeposito = null,
      bancoDeposito = null,
    },
  ) => {
    console.log("💰 [REALIZAR-ABONO] Iniciando proceso...");

    try {
      // 🛡️ P2 FIX: Recuperar sesión desde disco si la memoria es null
      if (!sesionUsuarioActivo) await restaurarSesionDesdeArchivo();

      // 🔥 FIX #4: Usar sesión del main process como fuente de verdad
      const idUsuarioReal =
        sesionUsuarioActivo?.id || (usuarioId ? Number(usuarioId) : null);
      if (!idUsuarioReal) {
        throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");
      }

      // Validar caja abierta (pre-check rápido para mensaje amigable al usuario)
      const cajaPreCheck = await prisma.cajaSesion.findFirst({
        where: { estado: "ABIERTA" },
      });

      if (!cajaPreCheck) {
        throw new Error("⛔ No hay Caja Abierta. Abra caja primero.");
      }

      // Validar monto positivo y numérico
      const montoAbono = Number(monto);
      if (isNaN(montoAbono) || montoAbono <= 0) {
        throw new Error("⛔ El monto del abono debe ser un número positivo.");
      }

      // 🔥 VALIDAR QUE LA SUMA COINCIDA
      const sumaPagos =
        Math.max(0, Number(pagoEfectivo) || 0) +
        Math.max(0, Number(pagoDeposito) || 0);

      if (Math.abs(sumaPagos - montoAbono) > 0.01) {
        throw new Error(
          `La suma de pagos (Q${sumaPagos.toFixed(2)}) no coincide con el monto del abono (Q${montoAbono.toFixed(2)})`,
        );
      }

      // 🔥 VALIDAR REFERENCIA SI HAY DEPÓSITO
      if (Number(pagoDeposito) > 0) {
        // Solo validamos si es realmente null o undefined,
        // pero permitiremos que pase si el frontend envía "PENDIENTE"
        if (referenciaDeposito === null || referenciaDeposito === undefined) {
          throw new Error("⛔ Error de comunicación: La referencia es nula.");
        }
      }

      return await prisma.$transaction(async (tx) => {
        // 🔥 FIX #2: Re-leer la caja DENTRO de la tx para evitar race condition.
        // Si alguien cierra la caja entre el pre-check y esta línea, la tx falla
        // de forma segura sin registrar dinero en una caja ya cerrada.
        const cajaAbierta = await tx.cajaSesion.findFirst({
          where: { estado: "ABIERTA" },
        });
        if (!cajaAbierta) {
          throw new Error(
            "⛔ La caja fue cerrada durante la operación. Intente nuevamente.",
          );
        }

        const venta = await tx.venta.findUnique({
          where: { id: Number(ventaId) },
          include: { cliente: true, abonos: true },
        });

        if (!venta) {
          throw new Error("Venta no encontrada");
        }

        // 🛡️ VALIDACIÓN ZOMBIE: No permitir abonos si el cliente está desactivado
        if (venta.cliente && !venta.cliente.activo) {
          throw new Error(
            "⛔ El cliente está desactivado y no puede realizar esta operación",
          );
        }

        // 🔥 FIX: Excluir abonos de saldo a favor
        const pagado = venta.abonos.reduce((sum, a) => {
          const notaMencionaSaldoFavor = (a.nota || "")
            .toLowerCase()
            .includes("saldo a favor");
          const sinMetodosPago =
            Number(a.pagoEfectivo || 0) === 0 &&
            Number(a.pagoDeposito || 0) === 0;
          const esSaldoFavor =
            notaMencionaSaldoFavor || (sinMetodosPago && Number(a.monto) > 0);
          return sum + (a.anulado || esSaldoFavor ? 0 : Number(a.monto));
        }, 0);

        const creditoOriginal = Number(venta.pagoCredito || 0);
        const deudaBase =
          creditoOriginal > 0
            ? creditoOriginal
            : venta.estadoPago === "PENDIENTE"
              ? Number(venta.total)
              : 0;
        const deudaVenta = Math.max(0, deudaBase - pagado);

        // Validación
        if (montoAbono > deudaVenta + 0.01) {
          throw new Error(
            `El abono (Q${montoAbono}) supera la deuda pendiente (Q${deudaVenta.toFixed(2)})`,
          );
        }

        // Crear abono
        const clienteNombre = venta.cliente?.nombre || "Consumidor Final";
        const abonoCreado = await tx.abono.create({
          data: {
            monto: montoAbono,
            pagoEfectivo: Number(pagoEfectivo),
            pagoDeposito: Number(pagoDeposito),
            // ✅ 2. FIX: Si viene vacío, forzar "PENDIENTE", nunca null
            referenciaBancaria:
              referenciaDeposito && referenciaDeposito.trim() !== ""
                ? referenciaDeposito.trim().toUpperCase()
                : "PENDIENTE",
            bancoDeposito:
              bancoDeposito && bancoDeposito.trim() !== ""
                ? bancoDeposito.trim().toUpperCase()
                : "PENDIENTE",
            nota: nota || `Abono Venta #${venta.id}`,
            clienteId: venta.cliente?.id || null,
            ventaId: venta.id,
            usuarioId: idUsuarioReal,
          },
        });

        // Actualizar saldo cliente (solo si tiene cliente asignado)
        if (venta.cliente?.id) {
          await tx.cliente.update({
            where: { id: venta.cliente.id },
            data: { saldoActual: { decrement: montoAbono } },
          });

          // ✅ Recálculo canónico: corrige errores acumulados de sincronía
          await recalcularSaldoCliente(venta.cliente.id, tx);
        }

        // 🔥 REGISTRAR EN CAJA (SEPARADO POR MÉTODO)

        // Movimiento de efectivo
        if (Number(pagoEfectivo) > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "INGRESO",
              metodoPago: "EFECTIVO",
              monto: Number(pagoEfectivo),
              descripcion: `Abono de ${clienteNombre} (#${abonoCreado.id})`,
              ventaId: venta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }

        // Movimiento de depósito
        if (Number(pagoDeposito) > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "INGRESO",
              metodoPago: "DEPOSITO",
              monto: Number(pagoDeposito),
              descripcion: `Abono de ${clienteNombre} (#${abonoCreado.id}) - Depósito`,
              referenciaDeposito:
                referenciaDeposito && referenciaDeposito.trim() !== ""
                  ? referenciaDeposito.trim().toUpperCase()
                  : "PENDIENTE",
              bancoDeposito:
                bancoDeposito && bancoDeposito.trim() !== ""
                  ? bancoDeposito.trim().toUpperCase()
                  : "PENDIENTE",
              ventaId: venta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }

        // Verificar si quedó pagada o parcial
        const nuevoSaldo = deudaVenta - montoAbono;
        const nuevoEstadoPago = nuevoSaldo <= 0.01 ? "PAGADO" : "PARCIAL";
        await tx.venta.update({
          where: { id: venta.id },
          data: { estadoPago: nuevoEstadoPago },
        });

        console.log(`✅ [REALIZAR-ABONO] Abono #${abonoCreado.id} registrado`);

        await registrarAuditoria(
          "ABONO_RECIBIDO",
          "Venta",
          venta.id,
          `Abono #${abonoCreado.id}: Q${montoAbono.toFixed(2)} | Saldo restante: Q${(nuevoSaldo < 0 ? 0 : nuevoSaldo).toFixed(2)}`,
          idUsuarioReal,
          tx,
        );

        return {
          success: true,
          ticket: {
            fecha: new Date().toLocaleString("es-GT"),
            cliente: clienteNombre,
            idVenta: venta.id,
            montoOriginal: Number(venta.total),
            deudaAnterior: deudaVenta,
            montoAbonado: montoAbono,
            nuevoSaldo: nuevoSaldo < 0 ? 0 : nuevoSaldo,
            pagoEfectivo: Number(pagoEfectivo || 0),
            pagoDeposito: Number(pagoDeposito || 0),
            referenciaBancaria: referenciaDeposito || null,
            bancoDeposito: bancoDeposito || null,
          },
        };
      });
    } catch (error: any) {
      console.error("❌ [REALIZAR-ABONO] Error:", error);
      return { success: false, error: error.message };
    }
  },
);

// --- NUEVO: EDITAR VENTA (La operación de cirugía mayor) ---
ipcMain.handle(
  "editar-venta",
  async (_, { ventaId, clienteId, nuevosDetalles, nuevoTotal, usuarioId }) => {
    try {
      const resultado = await prisma.$transaction(async (tx) => {
        // 1. OBTENER LA VENTA ORIGINAL
        const ventaOriginal = await tx.venta.findUnique({
          where: { id: Number(ventaId) },
          include: { detalles: true },
        });

        if (!ventaOriginal) throw new Error("Venta original no encontrada");
        if (ventaOriginal.estadoEntrega !== "POR_ENVIAR")
          throw new Error("El pedido ya salió, no se puede editar.");
        if (ventaOriginal.estadoPago === "PAGADO")
          throw new Error("El pedido ya fue cobrado, anule y cree uno nuevo.");

        if (clienteId) {
          const clienteActivo = await tx.cliente.findUnique({
            where: { id: Number(clienteId) },
            select: { activo: true, nombre: true },
          });
          if (!clienteActivo) throw new Error("Cliente no encontrado.");
          if (!clienteActivo.activo)
            throw new Error(
              `⛔ El cliente "${clienteActivo.nombre}" está desactivado y no puede ser modificado.`,
            );
        }

        // Registrar nota de auditoría en campo notas
        await tx.venta.update({
          where: { id: Number(ventaId) },
          data: {
            notas: [
              ventaOriginal.notas || "",
              `[EDITADO ${new Date().toLocaleString("es-GT")} por Usuario#${usuarioId || "?"}] Total anterior: Q${Number(ventaOriginal.total).toFixed(2)}, Nuevo: Q${Number(nuevoTotal).toFixed(2)}`,
            ]
              .filter(Boolean)
              .join(" | "),
          },
        });

        // =======================================================
        // FASE 1: REVERSA (Borrar lo viejo)
        // =======================================================

        // A. Registrar en historial el reverso (ENTRADA)
        await tx.movimientoInventario.createMany({
          data: ventaOriginal.detalles.map((d) => ({
            productoId: d.productoId,
            tipo: "ENTRADA",
            cantidad: d.cantidad,
            motivo: `Edición Venta #${ventaId} (Reverso)`,
            usuarioId: ventaOriginal.usuarioId,
          })),
        });

        // B. Devolver stock físico original
        for (const detalle of ventaOriginal.detalles) {
          await tx.producto.update({
            where: { id: detalle.productoId },
            data: { stock: { increment: detalle.cantidad } },
          });
        }

        // C. Eliminar detalles viejos
        await tx.detalleVenta.deleteMany({
          where: { ventaId: Number(ventaId) },
        });

        // D. Restar deuda vieja al cliente (solo la parte de crédito)
        const creditoOriginal = Number(ventaOriginal.pagoCredito);
        if (clienteId && creditoOriginal > 0) {
          await tx.cliente.update({
            where: { id: Number(clienteId) },
            data: { saldoActual: { decrement: creditoOriginal } },
          });
        }

        // =======================================================
        // FASE 2: ACTUALIZACIÓN (Escribir lo nuevo)
        // =======================================================

        const movimientosNuevosParaHistorial = [];

        // E. Crear nuevos detalles y descontar stock
        for (const item of nuevosDetalles) {
          const productoActual = await tx.producto.findUnique({
            where: { id: item.id },
          });

          if (!productoActual || productoActual.stock < item.cantidad) {
            throw new Error(`Stock insuficiente para ${item.nombre}.`);
          }

          const precioFinal = Number(item.precio);
          const cantidadFinal = Number(item.cantidad);
          const subtotalCalculado = precioFinal * cantidadFinal;
          const descuentoItem = Number(item.descuento || 0);

          await tx.detalleVenta.create({
            data: {
              ventaId: Number(ventaId),
              productoId: item.id,
              cantidad: cantidadFinal,
              precioUnit: precioFinal,
              descuento: descuentoItem,
              subtotal: subtotalCalculado - descuentoItem,
            },
          });

          await tx.producto.update({
            where: { id: item.id },
            data: { stock: { decrement: cantidadFinal } },
          });

          movimientosNuevosParaHistorial.push({
            productoId: item.id,
            tipo: "SALIDA",
            cantidad: cantidadFinal,
            motivo: `Edición Venta #${ventaId} (Actualización)`,
            usuarioId: ventaOriginal.usuarioId,
          });
        }

        // F. Registrar en historial la nueva salida
        if (movimientosNuevosParaHistorial.length > 0) {
          await tx.movimientoInventario.createMany({
            data: movimientosNuevosParaHistorial,
          });
        }

        // G. Sumar nueva deuda al cliente
        const totalViejo2 = Number(ventaOriginal.total);
        const diferencia2 = Number(nuevoTotal) - totalViejo2;
        const nuevoCreditoParaCliente = Math.max(
          0,
          creditoOriginal + diferencia2,
        );
        if (clienteId && nuevoCreditoParaCliente > 0) {
          await tx.cliente.update({
            where: { id: Number(clienteId) },
            data: { saldoActual: { increment: nuevoCreditoParaCliente } },
          });
        }

        // ✅ R2 FIX: calcular variables y actualizar la venta ANTES de recalcularSaldoCliente
        // para que el recálculo lea el pagoCredito ya actualizado.
        const totalViejo = Number(ventaOriginal.total);
        const totalNuevoNum = Number(nuevoTotal);
        const creditoViejo = Number(ventaOriginal.pagoCredito);
        const diferencia = totalNuevoNum - totalViejo;
        const nuevoPagoCredito = Math.max(0, creditoViejo + diferencia);

        // H. Actualizar total + pagoCredito en la venta
        const ventaActualizada = await tx.venta.update({
          where: { id: Number(ventaId) },
          data: {
            total: totalNuevoNum,
            pagoCredito: nuevoPagoCredito,
          },
        });

        await registrarAuditoria(
          "VENTA_EDITADA",
          "Venta",
          Number(ventaId),
          `Total: Q${totalViejo.toFixed(2)} → Q${totalNuevoNum.toFixed(2)} | Crédito: Q${creditoViejo.toFixed(2)} → Q${nuevoPagoCredito.toFixed(2)}`,
          ventaOriginal.usuarioId,
          tx,
        );

        // ✅ R2 FIX: recalcular DESPUÉS de que la venta ya tiene el pagoCredito actualizado
        if (clienteId) {
          await recalcularSaldoCliente(Number(clienteId), tx);
        }

        return ventaActualizada;
      });

      const ventaLimpia = {
        ...resultado,
        total: Number(resultado.total),
        pagoCon: Number(resultado.pagoCon),
        cambio: Number(resultado.cambio),
        pagoEfectivo: Number(resultado.pagoEfectivo || 0),
        pagoDeposito: Number(resultado.pagoDeposito || 0),
        pagoCredito: Number(resultado.pagoCredito || 0),
      };

      return {
        success: true,
        message: "Pedido actualizado correctamente",
        data: ventaLimpia,
      };
    } catch (error: any) {
      console.error("Error al editar venta:", error);
      return { success: false, error: error.message };
    }
  },
);

// 🔥 FIX: MODIFICAR PEDIDO PAGADO PERO NO ENTREGADO
// Permite agregar productos y genera cobro adicional por la diferencia
ipcMain.handle(
  "modificar-pedido-pagado",
  async (_event, { ventaId, nuevosItems, usuarioId }) => {
    try {
      // 🛡️ P2 FIX: Recuperar sesión desde disco si la memoria es null
      if (!sesionUsuarioActivo) await restaurarSesionDesdeArchivo();

      const idUsuarioReal =
        sesionUsuarioActivo?.id || (usuarioId ? Number(usuarioId) : null);
      if (!idUsuarioReal) throw new Error("⛔ No hay sesión activa.");

      return await prisma.$transaction(async (tx) => {
        const venta = await tx.venta.findUnique({
          where: { id: Number(ventaId) },
          include: { detalles: true, cliente: true },
        });

        if (!venta) throw new Error("Venta no encontrada");
        if (venta.estadoEntrega !== "POR_ENVIAR")
          throw new Error("El pedido ya fue entregado");
        if (venta.estadoPago !== "PAGADO")
          throw new Error("Este flujo solo aplica para pedidos ya pagados");

        let diferencia = 0;

        for (const item of nuevosItems) {
          const producto = await tx.producto.findUnique({
            where: { id: Number(item.productoId) },
          });
          if (!producto)
            throw new Error(`Producto #${item.productoId} no encontrado`);

          const subtotal = Number(producto.precioVenta) * Number(item.cantidad);
          diferencia += subtotal;

          // Crear detalle nuevo
          await tx.detalleVenta.create({
            data: {
              ventaId: venta.id,
              productoId: producto.id,
              cantidad: Number(item.cantidad),
              precioUnit: Number(producto.precioVenta),
              subtotal,
            },
          });

          // Descontar stock
          await tx.producto.update({
            where: { id: producto.id },
            data: { stock: { decrement: Number(item.cantidad) } },
          });

          await tx.movimientoInventario.create({
            data: {
              productoId: producto.id,
              tipo: "SALIDA",
              cantidad: Number(item.cantidad),
              motivo: `Modificación Pedido #${venta.id} (Adición)`,
              usuarioId: idUsuarioReal,
            },
          });
        }

        // Actualizar total y registrar auditoría
        const nuevoTotal = Number(venta.total) + diferencia;
        await tx.venta.update({
          where: { id: venta.id },
          data: {
            total: nuevoTotal,
            estadoPago: "PENDIENTE", // Ahora debe la diferencia
            pagoCredito: diferencia, // La diferencia queda como crédito
            notas: [
              venta.notas || "",
              `[MODIFICADO ${new Date().toLocaleString("es-GT")} por Usuario#${idUsuarioReal}] +Q${diferencia.toFixed(2)} en productos adicionales. Total anterior: Q${Number(venta.total).toFixed(2)}`,
            ]
              .filter(Boolean)
              .join(" | "),
          },
        });

        // Si tiene cliente, incrementar saldo
        if (venta.clienteId) {
          await tx.cliente.update({
            where: { id: venta.clienteId },
            data: { saldoActual: { increment: diferencia } },
          });
        }

        return { success: true, diferencia, nuevoTotal };
      });
    } catch (error: any) {
      console.error("❌ Error modificar-pedido-pagado:", error);
      return { success: false, error: error.message };
    }
  },
);

// 🔥 DESCARGAR PDF: Captura la ventana actual como PDF
ipcMain.handle("guardar-pdf", async () => {
  try {
    const win = BrowserWindow.getFocusedWindow();
    if (!win) return { success: false, error: "No hay ventana activa" };

    const { filePath, canceled } = await dialog.showSaveDialog(win, {
      title: "Guardar como PDF",
      defaultPath: `Documento_${new Date().toISOString().slice(0, 10)}.pdf`,
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });

    if (canceled || !filePath) return { success: false, message: "Cancelado" };

    const pdfData = await win.webContents.printToPDF({
      printBackground: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      pageSize: "Letter",
    });

    fs.writeFileSync(filePath, pdfData);
    return { success: true, message: `PDF guardado en: ${filePath}` };
  } catch (error: any) {
    console.error("❌ Error guardar-pdf:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("abrir-impresion", async (_, ventaId, formato?: string) => {
  try {
    const ventaRaw = await prisma.venta.findUnique({
      where: { id: Number(ventaId) },
      include: {
        detalles: {
          include: { producto: { include: { categoria: true, marca: true } } },
        },
        cliente: true,
      },
    });

    if (!ventaRaw) throw new Error("Venta no encontrada para imprimir");

    let config = await prisma.configuracion.findFirst();
    if (!config) {
      config = await prisma.configuracion.create({
        data: { nombre: "Mi Ferretería", direccion: "Ciudad" },
      });
    }

    // 🔥 LIMPIEZA Y CÁLCULO (Se mantiene intacto) 🔥
    const ventaPrevia = {
      ...ventaRaw,
      total: Number(ventaRaw.total),
      pagoCon: Number(ventaRaw.pagoCon),
      cambio: Number(ventaRaw.cambio),
      // 🔥 FIX: convert Decimal→Number for payment fields
      pagoEfectivo: Number(ventaRaw.pagoEfectivo || 0),
      pagoDeposito: Number(ventaRaw.pagoDeposito || 0),
      pagoCredito: Number(ventaRaw.pagoCredito || 0),
      // Saldo a favor = total - (efectivo + depósito + crédito). Si > 0, fue pagado con anticipo.
      pagoSaldoFavor: Math.max(
        0,
        Number(ventaRaw.total) -
          Number(ventaRaw.pagoEfectivo || 0) -
          Number(ventaRaw.pagoDeposito || 0) -
          Number(ventaRaw.pagoCredito || 0),
      ),
      referenciaBancaria: ventaRaw.referenciaBancaria || null,
      bancoDeposito: ventaRaw.bancoDeposito || null,
      cliente: ventaRaw.cliente
        ? {
            ...ventaRaw.cliente,
            saldoActual: Number(ventaRaw.cliente.saldoActual),
          }
        : null,
      detalles: ventaRaw.detalles.map((d) => {
        const cantidad = Number(d.cantidad);
        const subtotal = Number(d.subtotal);
        const descuentoDetalle = Number(d.descuento || 0);

        // Precio unitario original (sin descuento aplicado)
        let precioUnitario = Number(d.precioUnit);
        if (!precioUnitario && cantidad > 0) {
          precioUnitario = (subtotal + descuentoDetalle) / cantidad;
        }

        return {
          ...d,
          cantidad,
          precioUnitario,
          subtotal,
          descuento: descuentoDetalle,
          producto: {
            ...d.producto,
            categoria: d.producto.categoria || { nombre: "S/C" },
            marca: d.producto.marca || { nombre: "S/M" },
            precio: Number(d.producto.precioVenta),
            costo: Number(d.producto.precioCompra),
            stock: Number(d.producto.stock),
          },
        };
      }),
    };

    // Seleccionar ruta según formato: ticket (80mm) o carta (A4)
    const esTicket = formato?.toUpperCase() === "TICKET";
    const hashRuta = esTicket ? "imprimir-ticket" : "imprimir";
    const winWidth = esTicket ? 420 : 850;
    const winHeight = esTicket ? 700 : 800;
    const winTitle = esTicket ? "Ticket de Venta" : "Imprimir Factura";

    let printWin = new BrowserWindow({
      width: winWidth,
      height: winHeight,
      title: winTitle,
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, "preload.mjs"),
      },
    });

    if (process.env.VITE_DEV_SERVER_URL) {
      printWin.loadURL(`${process.env.VITE_DEV_SERVER_URL}#/${hashRuta}`);
    } else {
      const indexPath = path.join(__dirname, "../dist/index.html");
      printWin.loadURL(`file://${indexPath}#${hashRuta}`);
    }

    const payloadSeguro = JSON.parse(
      JSON.stringify({
        venta: ventaPrevia,
        config: config,
      }),
    );

    printWin.webContents.on("did-finish-load", () => {
      printWin.webContents.send("datos-impresion", payloadSeguro);
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error abriendo ventana de impresión:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("obtener-configuracion", async () => {
  const config = await prisma.configuracion.findFirst();
  // Si no existe, devolvemos un objeto vacío o por defecto
  return config || { nombre: "", direccion: "", mensajeFinal: "" };
});

// 2. Guardar configuración
ipcMain.handle("guardar-configuracion", async (_, datos) => {
  try {
    // Buscamos si ya existe una configuración
    const existente = await prisma.configuracion.findFirst();

    if (existente) {
      // Si existe, actualizamos
      await prisma.configuracion.update({
        where: { id: existente.id },
        data: {
          nombre: datos.nombre,
          direccion: datos.direccion,
          telefono: datos.telefono,
          nit: datos.nit,
          mensajeFinal: datos.mensajeFinal,
        },
      });
    } else {
      // Si no existe, creamos
      await prisma.configuracion.create({
        data: {
          nombre: datos.nombre,
          direccion: datos.direccion,
          telefono: datos.telefono,
          nit: datos.nit,
          mensajeFinal: datos.mensajeFinal,
        },
      });
    }
    return { success: true };
  } catch (error: any) {
    console.error("Error guardando config:", error);
    return { success: false, error: error.message };
  }
});

// ==========================================
// 1. ABRIR CAJA (Perfecto, solo pequeños ajustes de seguridad)
// ==========================================
ipcMain.handle(
  "abrir-caja",
  async (_event, { montoInicial, usuario, usuarioId }) => {
    try {
      // ✅ VALIDAR MONTO INICIAL
      const montoNum = Number(montoInicial);
      if (isNaN(montoNum) || montoNum < 0) {
        return {
          success: false,
          error:
            "Monto inicial inválido. Debe ser un número mayor o igual a cero.",
        };
      }

      const cajaAbierta = await prisma.cajaSesion.findFirst({
        where: { estado: "ABIERTA" },
      });

      if (cajaAbierta) {
        throw new Error(
          "Ya existe una caja abierta. Debes cerrarla antes de abrir una nueva.",
        );
      }

      // 🛡️ P2 FIX: Recuperar sesión desde disco si la memoria es null
      if (!sesionUsuarioActivo) await restaurarSesionDesdeArchivo();

      const idUsuarioApertura =
        sesionUsuarioActivo?.id || (usuarioId ? Number(usuarioId) : null);

      const nuevaSesion = await prisma.cajaSesion.create({
        data: {
          saldoInicial: Number(montoInicial),
          usuario: usuario || "Admin", // Mantenido para compatibilidad de registros existentes
          // 🔥 FIX #9: también guardamos la FK a Usuario para trazabilidad correcta
          usuarioId: idUsuarioApertura,
          estado: "ABIERTA",
          fechaInicio: new Date(),
          movimientos: {
            create: {
              tipo: "APERTURA",
              monto: Number(montoInicial),
              descripcion: "Apertura de Caja (Saldo Inicial)",
              usuarioId: idUsuarioApertura,
            },
          },
        },
        include: { movimientos: true },
      });

      // Limpieza de decimales (igual que antes)
      const sesionLimpia = {
        ...nuevaSesion,
        saldoInicial: Number(nuevaSesion.saldoInicial),
        saldoFinal: nuevaSesion.saldoFinal
          ? Number(nuevaSesion.saldoFinal)
          : null,
        movimientos: nuevaSesion.movimientos.map((m) => ({
          ...m,
          monto: Number(m.monto),
        })),
      };

      return { success: true, data: sesionLimpia };
    } catch (error: any) {
      console.error("Error al abrir caja:", error);
      return { success: false, error: error.message };
    }
  },
);

// ==========================================
// 2. OBTENER MOVIMIENTOS (Corregido: Filtra por SESIÓN, no por fecha)
// ==========================================
ipcMain.handle("obtener-movimientos-caja", async () => {
  try {
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
    });

    if (!cajaAbierta) return [];

    const movimientos = await prisma.movimientoCaja.findMany({
      where: { cajaSesionId: cajaAbierta.id },
      include: {
        usuario: {
          select: { nombre: true },
        },
      },
      orderBy: { fecha: "desc" },
    });

    // 🔥 NUEVO: Enriquecer movimientos con datos de venta (para descripción detallada en pagos mixtos)
    const ventaIds = movimientos
      .filter((m) => m.ventaId)
      .map((m) => m.ventaId as number);

    let ventasMap: Record<number, any> = {};
    if (ventaIds.length > 0) {
      const ventas = await prisma.venta.findMany({
        where: { id: { in: ventaIds } },
        select: {
          id: true,
          total: true,
          pagoEfectivo: true,
          pagoDeposito: true,
          pagoCredito: true,
        },
      });
      ventas.forEach((v) => {
        const total = Number(v.total);
        const ef = Number(v.pagoEfectivo || 0);
        const dep = Number(v.pagoDeposito || 0);
        const cred = Number(v.pagoCredito || 0);
        ventasMap[v.id] = {
          total,
          pagoEfectivo: ef,
          pagoDeposito: dep,
          pagoCredito: cred,
          saldoFavorUsado: Math.max(0, total - ef - dep - cred), // 🔥 Calculado
        };
      });
    }

    return movimientos.map((m) => ({
      ...m,
      monto: Number(m.monto),
      venta: m.ventaId ? ventasMap[m.ventaId] || null : null,
    }));
  } catch (error: any) {
    console.error(error);
    return [];
  }
});

// ==========================================
// 3. REGISTRAR MOVIMIENTO MANUAL (Perfecto, se mantiene tu lógica)
// ==========================================
ipcMain.handle("crear-movimiento-caja", async (_, data) => {
  try {
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
    });

    if (!cajaAbierta) {
      throw new Error(
        "⛔ No hay ninguna caja abierta para registrar movimientos.",
      );
    }

    // Validar que venga el usuario
    if (!data.usuarioId) {
      console.warn("⚠️ Se está creando un movimiento sin usuarioId");
    }

    const nuevo = await prisma.movimientoCaja.create({
      data: {
        cajaSesionId: cajaAbierta.id,
        usuarioId: data.usuarioId, // 🔥 AQUÍ GUARDAMOS QUIÉN LO HIZO
        tipo: data.tipo,
        monto: Number(data.monto),
        descripcion: data.descripcion,
      },
      // Incluimos usuario en el retorno para que la tabla se actualice al instante con el nombre
      include: {
        usuario: { select: { nombre: true } },
      },
    });

    return {
      success: true,
      movimiento: { ...nuevo, monto: Number(nuevo.monto) },
    };
  } catch (error: any) {
    console.error(error);
    return { success: false, error: error.message };
  }
});

// 🔥 NUEVO HANDLER: Reporte de depósitos por banco
ipcMain.handle(
  "obtener-reporte-depositos-banco",
  async (_event, { fechaInicio, fechaFin }) => {
    try {
      const movimientos = await prisma.movimientoCaja.findMany({
        where: {
          metodoPago: "DEPOSITO",
          tipo: "INGRESO",
          fecha: {
            gte: new Date(fechaInicio),
            lte: new Date(fechaFin),
          },
        },
        include: {
          usuario: true,
        },
        orderBy: { fecha: "desc" },
      });

      // Agrupar por banco
      const porBanco: Record<string, any[]> = {};
      let totalGeneral = 0;

      movimientos.forEach((m) => {
        const banco = m.bancoDeposito || "Sin especificar";
        if (!porBanco[banco]) {
          porBanco[banco] = [];
        }
        porBanco[banco].push({
          fecha: m.fecha,
          monto: Number(m.monto),
          referencia: m.referenciaDeposito,
          descripcion: m.descripcion,
          usuario: m.usuario?.nombre || "Sistema",
        });
        totalGeneral += Number(m.monto);
      });

      // Calcular totales por banco
      const resumen = Object.entries(porBanco).map(([banco, movs]) => ({
        banco,
        cantidad: movs.length,
        total: movs.reduce((sum, m) => sum + m.monto, 0),
        movimientos: movs,
      }));

      return {
        success: true,
        resumen,
        totalGeneral,
        periodo: { fechaInicio, fechaFin },
      };
    } catch (error: any) {
      console.error("Error en reporte depósitos:", error);
      return { success: false, error: error.message };
    }
  },
);
// ==========================================
// 4. ESTADO DE CAJA (Calcula el saldo actual en tiempo real)
// ==========================================
ipcMain.handle("obtener-estado-caja", async () => {
  try {
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: true },
    });

    if (!cajaAbierta) {
      return { abierta: false, saldoActual: 0 };
    }

    // Calcular saldo: Saldo Inicial + Ingresos - Egresos
    let saldo = Number(cajaAbierta.saldoInicial);

    cajaAbierta.movimientos.forEach((m) => {
      if (m.tipo === "APERTURA") return;

      if (m.tipo === "INGRESO") saldo += Number(m.monto);
      if (m.tipo === "EGRESO") saldo -= Number(m.monto);
    });

    return {
      abierta: true,
      // 🔥 CORRECCIÓN: Convertimos a JSON y de vuelta a Objeto
      // para que los tipos Decimal de Prisma se vuelvan strings/números legibles por Electron
      datos: JSON.parse(JSON.stringify(cajaAbierta)),
      saldoActual: saldo,
    };
  } catch (error: any) {
    console.error("Error en obtener-estado-caja:", error);
    return { success: false, error: error.message };
  }
});

// ==========================================
// 5. RESUMEN DE CAJA / CORTE (Corregido para evitar doble contabilidad)
// ==========================================
// main.js - Actualizar esta función
ipcMain.handle("obtener-resumen-caja", async () => {
  try {
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: true },
    });

    if (!cajaAbierta) {
      return {
        apertura: 0,
        ventasEfectivo: 0,
        abonosEfectivo: 0,
        ventasDeposito: 0,
        abonosDeposito: 0,
        ventasCredito: 0,
        ingresosExtras: 0,
        egresos: 0,
        egresosAnulaciones: 0,
        saldoEnCaja: 0,
        depositosBancarios: 0,
      };
    }

    // 🔥 PASO 1: Obtener IDs de ventas anuladas en el periodo
    const ventasAnuladas = await prisma.venta.findMany({
      where: {
        createdAt: { gte: cajaAbierta.fechaInicio },
        anulada: true,
      },
      select: { id: true },
    });
    const ventasAnuladasIds = new Set(ventasAnuladas.map((v) => v.id));

    // 🔥 PASO 2: Obtener IDs de abonos anulados (desde movimientos que mencionan abono)
    const movsAbono = cajaAbierta.movimientos.filter(
      (m) =>
        m.tipo === "INGRESO" &&
        (m.descripcion || "").toLowerCase().includes("abono"),
    );
    const abonoIdsFromMovs: number[] = [];
    const movToAbonoMap = new Map<number, number>();
    for (const m of movsAbono) {
      // 🔥 FIX BUG #3b: Ampliar regex para capturar "#5 —" además de "#5)"
      // El formato del seed es "Abono #5 — INGRESO..." sin paréntesis cierre.
      const match = m.descripcion.match(/\(#(\d+)\)/);
      if (match) {
        const aid = parseInt(match[1]);
        abonoIdsFromMovs.push(aid);
        movToAbonoMap.set(m.id, aid);
      }
    }
    const abonosReales =
      abonoIdsFromMovs.length > 0
        ? await prisma.abono.findMany({
            where: { id: { in: abonoIdsFromMovs } },
            select: { id: true, anulado: true },
          })
        : [];
    const abonosAnuladosIds = new Set(
      abonosReales.filter((a) => a.anulado).map((a) => a.id),
    );

    // 🔥 FIX: Obtener anticipos (saldo a favor) anulados para excluirlos de ingresosExtras
    const anticiposAnulados = await prisma.abono.findMany({
      where: {
        ventaId: null,
        anulado: true,
        fecha: { gte: cajaAbierta.fechaInicio },
      },
      select: {
        id: true,
        monto: true,
        pagoEfectivo: true,
        pagoDeposito: true,
        motivoAnulacion: true,
      },
    });
    let anticiposAnuladosEfectivo = 0;
    let anticiposAnuladosDeposito = 0;
    for (const ant of anticiposAnulados) {
      // 🔥 FIX: Solo restar anticipos REVERTIDOS (devueltos al cliente).
      // Los consumidos en una venta ("Consumido en Venta #N") el dinero se quedó
      // en caja — su movimiento de INGRESO nunca fue revertido, no deben restarse.
      const motivo = (ant.motivoAnulacion || "").toLowerCase();
      if (motivo.includes("consumido en venta")) continue;
      anticiposAnuladosEfectivo += Number(ant.pagoEfectivo || 0);
      anticiposAnuladosDeposito += Number(ant.pagoDeposito || 0);
    }

    let ventasEfectivo = 0;
    let abonosEfectivo = 0;
    let ventasDeposito = 0;
    let abonosDeposito = 0;
    let ingresosExtras = 0;
    let egresos = 0;
    let egresosAnulaciones = 0;

    cajaAbierta.movimientos.forEach((m) => {
      const montoNum = Number(m.monto);
      const desc = (m.descripcion || "").toLowerCase();

      if (m.tipo === "INGRESO") {
        // 🔥 FILTRAR: Si el INGRESO es de una venta anulada, ignorar
        if (m.ventaId && ventasAnuladasIds.has(m.ventaId)) return;

        // 🔥 FILTRAR: Si el INGRESO es de un abono anulado, ignorar
        const abonoIdMov = movToAbonoMap.get(m.id);
        if (abonoIdMov && abonosAnuladosIds.has(abonoIdMov)) return;

        const esAbono = desc.includes("abono") || desc.includes("liquidaci"); // liquidación de venta = abono al saldo
        const esVentaOAbono = m.ventaId || desc.includes("venta") || esAbono;

        if (esVentaOAbono) {
          if (m.metodoPago === "EFECTIVO") {
            if (esAbono) {
              abonosEfectivo += montoNum;
            } else {
              ventasEfectivo += montoNum;
            }
          } else if (m.metodoPago === "DEPOSITO") {
            if (esAbono) {
              abonosDeposito += montoNum;
            } else {
              ventasDeposito += montoNum;
            }
          }
        } else {
          // 🔥 FIX BUG #2 BACKEND: Excluir el movimiento de APERTURA de ingresosExtras.
          // Tiene metodoPago EFECTIVO y no tiene ventaId ni dice "venta"/"abono",
          // por lo que antes caía aquí y sumaba Q500 a ingresosExtras incorrectamente.
          const esApertura = desc.includes("apertura") && desc.includes("caja");
          if (esApertura) {
            // No hacer nada — la apertura ya viene en saldoInicial
          } else if (m.metodoPago === "EFECTIVO") {
            ingresosExtras += montoNum;
          } else if (m.metodoPago === "DEPOSITO") {
            // Anticipos/saldo a favor por depósito van a bancario, no a caja física
            abonosDeposito += montoNum;
          }
        }
      } else if (m.tipo === "EGRESO") {
        const esAnulacion =
          desc.includes("anulación") ||
          desc.includes("anulacion") ||
          desc.includes("devolución") ||
          desc.includes("devolucion");
        if (esAnulacion) {
          // 🔥 FIX BUG #1.1: Separar egresos de anulación en su propio contador
          // para enviarlos al frontend como dato informativo.
          // Antes solo se acumulaban los EFECTIVO — ahora incluimos DEPOSITO también.
          if (m.metodoPago === "EFECTIVO") {
            egresosAnulaciones += montoNum;
          } else if (m.metodoPago === "DEPOSITO") {
            egresosAnulaciones += montoNum; // 🔥 FIX BUG #1.1: antes se ignoraban
          }
          // 🔥 NOTA ARQUITECTÓNICA: Los egresos de anulaciones NO se suman a `egresos`
          // porque el frontend (calcularResumenContable) ya los maneja por separado:
          // excluye el INGRESO original de la venta/abono anulado, y NO resta el EGRESO
          // de devolución para evitar doble descuento. El campo `egresosAnulaciones`
          // es solo para mostrar en auditoría.
        } else {
          // 🔥 FIX BUG #1.1: Egresos manuales reales (gastos, retiros).
          // Incluir EFECTIVO y DEPOSITO — antes solo contaba EFECTIVO.
          if (m.metodoPago === "EFECTIVO") {
            egresos += montoNum;
          } else if (m.metodoPago === "DEPOSITO") {
            egresos += montoNum; // retiros bancarios también son egresos reales
          }
        }
      }
    });

    // 🔥 FIX: Descontar anticipos anulados de ingresosExtras
    ingresosExtras = Math.max(0, ingresosExtras - anticiposAnuladosEfectivo);

    // Calcular créditos otorgados en el turno
    const ventasCreditoRaw = await prisma.venta.findMany({
      where: {
        createdAt: { gte: cajaAbierta.fechaInicio },
        pagoCredito: { gt: 0 },
        anulada: false,
      },
      select: { pagoCredito: true },
    });
    const totalCredito = ventasCreditoRaw.reduce(
      (sum, v) => sum + Number(v.pagoCredito),
      0,
    );

    const saldoInicial = Number(cajaAbierta.saldoInicial);
    const saldoEnCaja =
      saldoInicial + ventasEfectivo + abonosEfectivo + ingresosExtras - egresos;

    return {
      apertura: saldoInicial,
      ventasEfectivo,
      abonosEfectivo,
      ventasDeposito,
      abonosDeposito,
      ventasCredito: totalCredito,
      ingresosExtras,
      egresos,
      egresosAnulaciones,
      totalBancario: ventasDeposito + abonosDeposito,
      saldoEnCaja,
      depositosBancarios: ventasDeposito + abonosDeposito,
    };
  } catch (error: any) {
    console.error("Error obteniendo resumen:", error);
    return {
      apertura: 0,
      ventasEfectivo: 0,
      abonosEfectivo: 0,
      ventasDeposito: 0,
      abonosDeposito: 0,
      ventasCredito: 0,
      ingresosExtras: 0,
      egresos: 0,
      egresosAnulaciones: 0,
      saldoEnCaja: 0,
      depositosBancarios: 0,
    };
  }
});

// ... (tu código anterior) ...

ipcMain.handle("imprimir-corte", async (_, formato?: string) => {
  try {
    // 1. INTENTAR BUSCAR CAJA ABIERTA
    let cajaTarget = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: true },
    });

    // 2. SI NO HAY ABIERTA, BUSCAR LA ÚLTIMA CERRADA (FALLBACK)
    if (!cajaTarget) {
      cajaTarget = await prisma.cajaSesion.findFirst({
        orderBy: { fechaInicio: "desc" },
        include: { movimientos: true },
      });
    }

    if (!cajaTarget) {
      throw new Error(
        "No se encontró ningún registro de caja (ni abierta ni cerrada).",
      );
    }

    // 3. RECALCULAR — MISMA LÓGICA QUE obtener-resumen-caja (fuente de verdad = MovimientoCaja)
    const toCents = (v: any) => Math.round(Number(v || 0) * 100);
    const fromCents = (c: number) => Number((c / 100).toFixed(2));

    const apertura = Number(cajaTarget.saldoInicial);

    // --- A. Clasificar movimientos de caja ---
    // 🔥 FIX: Ahora usa la MISMA lógica que obtener-resumen-caja.
    // Antes usaba la tabla Prisma de abonos para cAbonosEfectivo, lo que causaba
    // que abonos FIFO anulados por error (ventaId de otra venta) se excluyeran
    // y el ticket mostrara un efectivo diferente al de la pantalla.
    let cVentasEfectivo = 0;
    let cVentasDeposito = 0;
    let cAbonosEfectivo = 0;
    let cAbonosDeposito = 0;
    let cIngresosExtra = 0;
    let cEgresos = 0;
    let cEgresosAnulaciones = 0;

    // Obtener anticipos (saldo a favor) anulados para excluirlos de ingresosExtra
    const anticiposAnuladosCorte = await prisma.abono.findMany({
      where: {
        ventaId: null,
        anulado: true,
        fecha: { gte: cajaTarget.fechaInicio },
      },
      select: {
        id: true,
        pagoEfectivo: true,
        pagoDeposito: true,
        motivoAnulacion: true,
      },
    });
    let cAnticiposAnuladosEfectivo = 0;
    let cAnticiposAnuladosDeposito = 0;
    for (const ant of anticiposAnuladosCorte) {
      const motivo = (ant.motivoAnulacion || "").toLowerCase();
      if (motivo.includes("consumido en venta")) continue;
      cAnticiposAnuladosEfectivo += toCents(ant.pagoEfectivo);
      cAnticiposAnuladosDeposito += toCents(ant.pagoDeposito);
    }

    // 🔥 Obtener IDs de ventas anuladas del periodo para filtrar sus INGRESOs
    const ventasAnuladasCorte = await prisma.venta.findMany({
      where: {
        createdAt: { gte: cajaTarget.fechaInicio },
        anulada: true,
      },
      select: { id: true },
    });
    const ventasAnuladasIdsCorte = new Set(
      ventasAnuladasCorte.map((v) => v.id),
    );

    // 🔥 Obtener IDs de abonos anulados para filtrar sus INGRESOs
    const movsAbonoCorte = (cajaTarget.movimientos || []).filter(
      (m) =>
        m.tipo === "INGRESO" &&
        (m.descripcion || "").toLowerCase().includes("abono"),
    );
    const abonoIdsCorte: number[] = [];
    const movToAbonoCorte = new Map<number, number>();
    for (const m of movsAbonoCorte) {
      const match = m.descripcion.match(/\(#(\d+)\)/);
      if (match) {
        const aid = parseInt(match[1]);
        abonoIdsCorte.push(aid);
        movToAbonoCorte.set(m.id, aid);
      }
    }
    const abonosRealesCorte =
      abonoIdsCorte.length > 0
        ? await prisma.abono.findMany({
            where: { id: { in: abonoIdsCorte } },
            select: { id: true, anulado: true },
          })
        : [];
    const abonosAnuladosIdsCorte = new Set(
      abonosRealesCorte.filter((a) => a.anulado).map((a) => a.id),
    );

    if (cajaTarget.movimientos) {
      cajaTarget.movimientos.forEach((m) => {
        const val = toCents(m.monto);
        const desc = m.descripcion ? m.descripcion.toLowerCase() : "";

        if (m.tipo === "APERTURA") return;
        const esApertura = desc.includes("apertura") && desc.includes("caja");
        if (esApertura) return;

        if (m.tipo === "INGRESO") {
          // 🔥 Filtrar INGRESOs de ventas anuladas
          if (m.ventaId && ventasAnuladasIdsCorte.has(m.ventaId)) return;
          // 🔥 Filtrar INGRESOs de abonos anulados
          const abonoIdMov = movToAbonoCorte.get(m.id);
          if (abonoIdMov && abonosAnuladosIdsCorte.has(abonoIdMov)) return;

          const esAbono = desc.includes("abono") || desc.includes("liquidaci"); // liquidación de venta = abono al saldo
          const esVentaOAbono = m.ventaId || desc.includes("venta") || esAbono;

          if (esVentaOAbono) {
            if (m.metodoPago === "EFECTIVO") {
              if (esAbono) {
                cAbonosEfectivo += val;
              } else {
                cVentasEfectivo += val;
              }
            } else if (m.metodoPago === "DEPOSITO") {
              if (esAbono) {
                cAbonosDeposito += val;
              } else {
                cVentasDeposito += val;
              }
            }
          } else {
            const esAperturaDesc =
              desc.includes("apertura") && desc.includes("caja");
            if (!esAperturaDesc) {
              if (m.metodoPago === "EFECTIVO") {
                cIngresosExtra += val;
              } else if (m.metodoPago === "DEPOSITO") {
                cVentasDeposito += val; // anticipo depósito activo → bancario
              }
            }
          }
        } else if (m.tipo === "EGRESO") {
          const esAnulacion =
            desc.includes("anulación") ||
            desc.includes("anulacion") ||
            desc.includes("devolución") ||
            desc.includes("devolucion");
          if (esAnulacion) {
            cEgresosAnulaciones += val;
          } else {
            if (m.metodoPago === "EFECTIVO" || m.metodoPago === "DEPOSITO") {
              cEgresos += val;
            }
          }
        }
      });
    }

    // Descontar anticipos anulados de ingresosExtra y cVentasDeposito
    cIngresosExtra = Math.max(0, cIngresosExtra - cAnticiposAnuladosEfectivo);
    cVentasDeposito = Math.max(0, cVentasDeposito - cAnticiposAnuladosDeposito);

    // --- B. Traer ventas del periodo (solo para totales informativos) ---
    const ventasRaw = await prisma.venta.findMany({
      where: {
        createdAt: { gte: cajaTarget.fechaInicio },
      },
      include: { abonos: true },
    });

    let cVentasCredito = 0;
    let cVentasSaldoFavor = 0;
    let cVentasTotal = 0;
    let totalVentasActivas = 0;

    for (const v of ventasRaw) {
      if (v.anulada) continue;
      totalVentasActivas++;
      cVentasTotal += toCents(v.total);
      cVentasCredito += toCents(v.pagoCredito);

      // Detectar saldo a favor consumido
      const abonosSF = (v.abonos || []).filter((a: any) => {
        const nota = (a.nota || "").toLowerCase();
        return (
          nota.includes("saldo a favor") || nota.includes("consumo de saldo")
        );
      });
      for (const a of abonosSF) cVentasSaldoFavor += toCents(a.monto);
    }

    // Fallback: inferir saldo a favor por diferencia aritmética
    if (cVentasSaldoFavor === 0) {
      for (const v of ventasRaw) {
        if (v.anulada) continue;
        const dif =
          toCents(v.total) -
          toCents(v.pagoEfectivo) -
          toCents(v.pagoDeposito) -
          toCents(v.pagoCredito);
        if (dif > 1) cVentasSaldoFavor += dif;
      }
    }

    // --- C. Cálculos finales ---
    const cApertura = toCents(apertura);
    const cEfectivoEsperado =
      cApertura + cVentasEfectivo + cAbonosEfectivo + cIngresosExtra - cEgresos;
    const cTotalBancario = cVentasDeposito + cAbonosDeposito;

    // 4. CONFIG
    const config = await prisma.configuracion.findFirst();

    // 5. CONSTRUIR DATOS — VALORES YA CALCULADOS, el ticket solo renderiza
    const datosCorte = {
      fecha: new Date(),
      config: config || { nombre: "Mi Negocio" },
      usuario: cajaTarget.usuario,
      // Valores precalculados (fuente de verdad)
      apertura: fromCents(cApertura),
      ventasEfectivo: fromCents(cVentasEfectivo),
      ventasDeposito: fromCents(cVentasDeposito),
      ventasCredito: fromCents(cVentasCredito),
      abonosEfectivo: fromCents(cAbonosEfectivo),
      abonosDeposito: fromCents(cAbonosDeposito),
      saldoFavorAplicado: fromCents(cVentasSaldoFavor),
      ingresosExtra: fromCents(cIngresosExtra),
      egresos: fromCents(cEgresos),
      egresosAnulaciones: fromCents(cEgresosAnulaciones),
      efectivoEsperado: fromCents(cEfectivoEsperado),
      totalBancario: fromCents(cTotalBancario),
      ventasBrutas: fromCents(cVentasTotal),
      totalVentasActivas,
    };

    // 6. ABRIR VENTANA DE IMPRESIÓN — formato dual
    const esCarta = formato === "carta";
    const hashCorte = esCarta ? "corte-carta" : "corte";
    const corteWidth = esCarta ? 850 : 400;
    const corteHeight = esCarta ? 800 : 600;

    let corteWin = new BrowserWindow({
      width: corteWidth,
      height: corteHeight,
      title: esCarta ? "Corte de Caja (Carta)" : "Corte de Caja",
      autoHideMenuBar: true,
      icon: path.join(__dirname, "../dist/icon.ico"),
      webPreferences: { preload: path.join(__dirname, "preload.mjs") },
    });

    const urlBase = process.env.VITE_DEV_SERVER_URL
      ? `${process.env.VITE_DEV_SERVER_URL}`
      : `file://${path.join(__dirname, "../dist/index.html")}`;

    corteWin.loadURL(`${urlBase}#${hashCorte}`);

    corteWin.webContents.on("did-finish-load", () => {
      corteWin.webContents.send("datos-corte", datosCorte);
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error generando corte:", error);
    return { success: false, error: error.message };
  }
});

// 🔥 NUEVO HANDLER: REIMPRIMIR CIERRE HISTÓRICO
ipcMain.handle(
  "reimprimir-cierre",
  async (event, datosHistorial, formato?: string) => {
    try {
      // 1. OBTENER CONFIGURACIÓN (Nombre del negocio, etc.)
      const config = await prisma.configuracion.findFirst();

      // 2. PREPARAR DATOS PARA LA PLANTILLA DE IMPRESIÓN
      // El frontend ya envía los valores precalculados por calcularResumenContable.
      // Solo los pasamos directamente al ticket — sin recalcular nada.
      const datosParaTicket = {
        fecha: datosHistorial.fechaFin || new Date(),
        config: config || { nombre: "Mi Negocio" },
        usuario: datosHistorial.usuario || "Admin",
        esReimpresion: true,
        // Valores precalculados (fuente de verdad = calcularResumenContable)
        apertura: Number(datosHistorial.saldoInicial || 0),
        ventasEfectivo: Number(datosHistorial.ventasEfectivo || 0),
        ventasDeposito: Number(datosHistorial.ventasDeposito || 0),
        ventasCredito: Number(datosHistorial.ventasCredito || 0),
        abonosEfectivo: Number(datosHistorial.abonosEfectivo || 0),
        abonosDeposito: Number(datosHistorial.abonosDeposito || 0),
        saldoFavorAplicado: Number(datosHistorial.saldoFavorAplicado || 0),
        ingresosExtra: Number(datosHistorial.ingresosExtras || 0),
        egresos: Number(datosHistorial.egresos || 0),
        efectivoEsperado: Number(datosHistorial.saldoFinal || 0),
        totalBancario: Number(
          datosHistorial.totalBancario || datosHistorial.ventasDeposito || 0,
        ),

        ventasBrutas: Number(datosHistorial.ventasBrutas || 0),
        totalVentasActivas: datosHistorial.totalVentasActivas || 0,
      };

      // 3. ABRIR VENTANA DE IMPRESIÓN — formato dual
      const esCarta = formato === "carta";
      const hashReimpr = esCarta ? "corte-carta" : "corte";

      let corteWin = new BrowserWindow({
        width: esCarta ? 850 : 400,
        height: esCarta ? 800 : 600,
        title: esCarta
          ? "Reimpresión de Corte (Carta)"
          : "Reimpresión de Corte",
        autoHideMenuBar: true,
        webPreferences: { preload: path.join(__dirname, "preload.mjs") },
      });

      if (process.env.VITE_DEV_SERVER_URL) {
        corteWin.loadURL(`${process.env.VITE_DEV_SERVER_URL}#${hashReimpr}`);
      } else {
        const indexPath = path.join(__dirname, "../dist/index.html");
        corteWin.loadURL(`file://${indexPath}#${hashReimpr}`);
      }

      // 4. ENVIAR DATOS AL CARGAR
      corteWin.webContents.on("did-finish-load", () => {
        corteWin.webContents.send("datos-corte", datosParaTicket);
      });

      return { success: true };
    } catch (error: any) {
      console.error("Error reimprimiendo corte:", error);
      return { success: false, error: error.message };
    }
  },
);

ipcMain.handle("guardar-cierre-dia", async (_event, payload) => {
  try {
    // 1. Buscamos la caja abierta primero para tener los datos de apertura
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
      include: { movimientos: true },
    });

    if (!cajaAbierta) throw new Error("No hay caja abierta para cerrar.");

    // 2. Extraemos el usuario de cierre del payload que enviaste desde el frontend
    const { usuarioCierre } = payload || {};
    const nombreApertura = cajaAbierta.usuario || "Admin";
    const nombreCierre = usuarioCierre || "Usuario Desconocido";

    // DEBUG: Para que verifiques en la consola de VS Code
    console.log("--- PROCESANDO CIERRE ---");
    console.log("Apertura original por:", nombreApertura);
    console.log("Cierre solicitado por:", nombreCierre);

    // 3. 🔥 INTEGRIDAD: Calcular saldo REAL de efectivo (excluyendo anulaciones)
    // El saldoFinal debe coincidir con "Debe Haber en Caja" del modal
    let saldoCalculado = Number(cajaAbierta.saldoInicial);
    let totalEfectivo = 0;
    let totalDepositos = 0;
    let totalCreditos = 0;

    // Obtener IDs de ventas anuladas para excluir sus INGRESOs
    const ventasAnuladasCierre = await prisma.venta.findMany({
      where: {
        createdAt: { gte: cajaAbierta.fechaInicio },
        anulada: true,
      },
      select: { id: true },
    });
    const ventasAnuladasIdsCierre = new Set(
      ventasAnuladasCierre.map((v) => v.id),
    );

    // Obtener IDs de abonos anulados
    const movsAbonoCierre = cajaAbierta.movimientos.filter(
      (m) =>
        m.tipo === "INGRESO" &&
        (m.descripcion || "").toLowerCase().includes("abono"),
    );
    const abonoIdsCierre: number[] = [];
    const movToAbonoCierre = new Map<number, number>();
    for (const m of movsAbonoCierre) {
      const match = m.descripcion.match(/\(#(\d+)\)/);
      if (match) {
        const aid = parseInt(match[1]);
        abonoIdsCierre.push(aid);
        movToAbonoCierre.set(m.id, aid);
      }
    }
    const abonosRealesCierre =
      abonoIdsCierre.length > 0
        ? await prisma.abono.findMany({
            where: { id: { in: abonoIdsCierre } },
            select: { id: true, anulado: true },
          })
        : [];
    const abonosAnuladosIdsCierre = new Set(
      abonosRealesCierre.filter((a) => a.anulado).map((a) => a.id),
    );

    cajaAbierta.movimientos.forEach((m) => {
      if (m.tipo === "APERTURA") return;
      const monto = Number(m.monto);
      const desc = (m.descripcion || "").toLowerCase();

      // 🔥 FIX BUG #2: Excluir movimiento de apertura (descripción) antes de clasificar
      const esApertura = desc.includes("apertura") && desc.includes("caja");
      if (esApertura) return;

      if (m.tipo === "INGRESO") {
        if (m.ventaId && ventasAnuladasIdsCierre.has(m.ventaId)) return;
        const abonoIdMov = movToAbonoCierre.get(m.id);
        if (abonoIdMov && abonosAnuladosIdsCierre.has(abonoIdMov)) return;

        // 🔥 FIX: saldoCalculado = solo efectivo físico. Depósitos NO suman a caja.
        if (m.metodoPago === "EFECTIVO") {
          saldoCalculado += monto;
          totalEfectivo += monto;
        } else if (m.metodoPago === "DEPOSITO") {
          totalDepositos += monto; // solo contabiliza, no suma a caja física
        } else {
          totalCreditos += monto;
        }
      }
      if (m.tipo === "EGRESO") {
        // Excluir EGRESOs de anulaciones (ya excluimos los INGRESOs correspondientes)
        const esAnulacion =
          desc.includes("anulación") || desc.includes("anulacion");
        if (esAnulacion) return;

        saldoCalculado -= monto;
        if (m.metodoPago === "EFECTIVO") totalEfectivo -= monto;
        else if (m.metodoPago === "DEPOSITO") totalDepositos -= monto;
      }
    });

    // 4. Creamos el string combinado que espera tu tabla del historial
    // Esto guardará: "COTTI / CARMEN"
    const usuarioFinal = `${nombreApertura} / ${nombreCierre}`;

    // 5. ACTUALIZAR EN BASE DE DATOS
    await prisma.cajaSesion.update({
      where: { id: cajaAbierta.id },
      data: {
        fechaFin: new Date(),
        saldoFinal: saldoCalculado,
        estado: "CERRADA",
        usuario: usuarioFinal, // <--- Aquí se guarda la dupla
      },
    });

    // 🔥 Auditoría de cierre
    await registrarAuditoria(
      "CAJA_CERRADA",
      "CajaSesion",
      cajaAbierta.id,
      `Cierre por ${nombreCierre}. Saldo final: Q${saldoCalculado.toFixed(2)}`,
    );

    return { success: true };
  } catch (error) {
    console.error("Error al cerrar caja:", error);
    return { success: false, error: error.message };
  }
});
// 2. OBTENER EL HISTORIAL (Para que el jefe vea)
// main.js

ipcMain.handle("obtener-historial-cierres", async () => {
  try {
    const historial = await prisma.cajaSesion.findMany({
      where: { estado: "CERRADA" },
      include: { movimientos: true },
      orderBy: { fechaFin: "desc" },
    });

    const resultado = await Promise.all(
      historial.map(async (sesion: any) => {
        const apertura = Number(sesion.saldoInicial);
        const fechaFin = sesion.fechaFin || new Date();

        // ── 1. VENTAS ACTIVAS (Venta usa 'createdAt') ──
        const ventasActivas = await prisma.venta.findMany({
          where: {
            createdAt: { gte: sesion.fechaInicio },
            anulada: false,
          },
          select: { pagoEfectivo: true },
        });

        const ventasEfectivo = ventasActivas.reduce(
          (s: number, v: any) => s + Number(v.pagoEfectivo || 0),
          0,
        );

        // ── 2. ABONOS ACTIVOS (Abono usa 'fecha') ──
        const abonosActivos = await prisma.abono.findMany({
          where: {
            fecha: { gte: sesion.fechaInicio },
            anulado: false,
          },
          select: {
            monto: true,
            nota: true,
            pagoEfectivo: true,
            pagoDeposito: true,
            ventaId: true, // 🔥 FIX: necesario para detectar abonos huérfanos vs consumos de saldo
          },
        });

        let abonosEfectivo = 0;
        let abonosDeposito = 0;
        for (const a of abonosActivos) {
          // 🔥 FIX: Excluir anticipos (ventaId=null) — ya están en ingresosExtras
          // desde los movimientos. Sumarlos aquí produce doble conteo de Q450
          // → EN CAJA historial mostraba Q6,005 en vez de Q5,555.
          if (a.ventaId === null) continue;

          const nota = (a.nota || "").toLowerCase();
          const esConsumoSaldoFavor =
            (nota.includes("saldo a favor") ||
              nota.includes("consumo de saldo")) &&
            a.ventaId != null;
          if (esConsumoSaldoFavor) continue;

          const efvo = Number(a.pagoEfectivo || 0);
          const dep = Number(a.pagoDeposito || 0);

          if (efvo > 0 && dep === 0) {
            abonosEfectivo += efvo;
          } else if (dep > 0 && efvo === 0) {
            abonosDeposito += dep;
          } else if (efvo > 0 && dep > 0) {
            abonosEfectivo += efvo;
            abonosDeposito += dep;
          } else {
            abonosEfectivo += Number(a.monto);
          }
        }

        // ── 3. INGRESOS EXTRAS Y EGRESOS (MovimientoCaja) ──
        let ingresosExtras = 0;
        let egresosReales = 0;

        const anticiposAnuladosHist = await prisma.abono.findMany({
          where: {
            ventaId: null,
            anulado: true,
            fecha: { gte: sesion.fechaInicio },
          },
          select: { pagoEfectivo: true, motivoAnulacion: true },
        });
        let anticiposAnuladosEfvoHist = 0;
        for (const ant of anticiposAnuladosHist) {
          const motivo = (ant.motivoAnulacion || "").toLowerCase();
          if (motivo.includes("consumido en venta")) continue;
          anticiposAnuladosEfvoHist += Number(ant.pagoEfectivo || 0);
        }

        for (const m of sesion.movimientos) {
          const desc = (m.descripcion || "").toLowerCase();
          const monto = Number(m.monto);

          // 🔥 FIX BUG #2: Excluir apertura de ingresosExtras
          const esApertura = desc.includes("apertura") && desc.includes("caja");

          if (m.tipo === "INGRESO" && m.metodoPago === "EFECTIVO") {
            const esVentaOAbono =
              m.ventaId || desc.includes("venta") || desc.includes("abono");
            if (!esVentaOAbono && !esApertura) {
              ingresosExtras += monto;
            }
          } else if (m.tipo === "EGRESO" && m.metodoPago === "EFECTIVO") {
            const esAnulacion =
              desc.includes("anulación") || desc.includes("anulacion");
            if (!esAnulacion) {
              egresosReales += monto;
            }
          }
        }

        // 🔥 FIX: Descontar anticipos anulados de ingresosExtras
        ingresosExtras = Math.max(
          0,
          ingresosExtras - anticiposAnuladosEfvoHist,
        );

        // ── 4. CÁLCULO FINAL DE EFECTIVO REAL ──
        const efectivoEsperado =
          apertura +
          ventasEfectivo +
          abonosEfectivo +
          ingresosExtras -
          egresosReales;

        // ── 5. LIMPIEZA PARA ELECTRON (SOLUCIÓN AL ERROR DE CLONACIÓN) ──
        // No usamos ...sesion directamente porque trae los objetos Decimal de Prisma y el array de movimientos.
        // Mapeamos solo lo necesario a tipos primitivos (Number, String, Date).
        return {
          id: sesion.id,
          fechaInicio: sesion.fechaInicio,
          fechaFin: sesion.fechaFin,
          usuario: sesion.usuario,
          estado: sesion.estado,
          saldoInicial: apertura,
          saldoFinal: efectivoEsperado,
          balance: efectivoEsperado - apertura,
          // Si necesitas enviar los movimientos al frontend, hay que mapearlos también:
          movimientos: sesion.movimientos.map((m: any) => ({
            id: m.id,
            tipo: m.tipo,
            monto: Number(m.monto),
            descripcion: m.descripcion,
            fecha: m.fecha,
            metodoPago: m.metodoPago,
          })),
        };
      }),
    );

    return resultado;
  } catch (error: any) {
    console.error("Error obteniendo historial:", error);
    return [];
  }
});

// OBTENER DETALLE DE VENTAS DE LA SESIÓN ACTUAL (Blindado)
ipcMain.handle("obtener-ventas-sesion-actual", async () => {
  try {
    const cajaAbierta = await prisma.cajaSesion.findFirst({
      where: { estado: "ABIERTA" },
    });

    if (!cajaAbierta) return [];

    const ventasRaw = await prisma.venta.findMany({
      where: { createdAt: { gte: cajaAbierta.fechaInicio } },
      include: {
        cliente: true,
        usuario: true,
        abonos: true,
        detalles: { include: { producto: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return ventasRaw.map((v) => ({
      id: v.id,
      createdAt: v.createdAt,
      total: Number(v.total),
      pagoCon: Number(v.pagoCon),
      cambio: Number(v.cambio),
      tipoPago: v.tipoPago,
      estadoEntrega: v.estadoEntrega,
      estadoPago: v.estadoPago,
      notas: v.notas,
      anulada: v.anulada,
      motivoAnulacion: v.motivoAnulacion,
      // 🔥 FIX: payment fields
      pagoEfectivo: Number(v.pagoEfectivo || 0),
      pagoDeposito: Number(v.pagoDeposito || 0),
      pagoCredito: Number(v.pagoCredito || 0),
      referenciaBancaria: v.referenciaBancaria || null,
      bancoDeposito: v.bancoDeposito || null,
      abonos:
        v.abonos?.map((a) => ({
          id: a.id,
          monto: Number(a.monto),
          fecha: a.fecha,
        })) || [],
      usuario: v.usuario
        ? { nombre: v.usuario.nombre, rol: v.usuario.rol }
        : { nombre: "Sistema", rol: "ADMIN" },
      cliente: v.cliente
        ? {
            id: v.cliente.id,
            nombre: v.cliente.nombre,
            saldoActual: Number(v.cliente.saldoActual || 0),
            limiteCredito: Number(v.cliente.limiteCredito || 0),
          }
        : null,
      items: v.detalles.map((d) => ({
        id: d.id,
        cantidad: Number(d.cantidad),
        precioUnit: Number(d.precioUnit),
        subtotal: Number(d.subtotal),
        nombreProducto: d.producto.nombre,
      })),
    }));
  } catch (error) {
    console.error("Error obteniendo ventas sesión:", error);
    return [];
  }
});
// --- DASHBOARD / ESTADÍSTICAS ---

// main.js - Versión MEJORADA para incluir gráfica

ipcMain.handle("obtener-stats-dashboard", async (event, filtro) => {
  try {
    // 1. DEFINIR RANGO DE FECHAS
    const hoy = new Date();
    let inicio = filtro?.fechaInicio
      ? new Date(filtro.fechaInicio)
      : new Date();
    let fin = filtro?.fechaFin ? new Date(filtro.fechaFin) : new Date();

    inicio.setHours(0, 0, 0, 0);
    fin.setHours(23, 59, 59, 999);

    // 2. BUSCAR VENTAS ACTIVAS (Excluyendo anuladas)
    const ventasRango = await prisma.venta.findMany({
      where: {
        createdAt: {
          gte: inicio,
          lte: fin,
        },
        anulada: false, // <--- CRUCIAL: No contar dinero de ventas canceladas
      },
      include: { detalles: { include: { producto: true } } },
      orderBy: { createdAt: "asc" },
    });

    // 3. CALCULAR TOTALES GENERALES DEL PERIODO
    let totalVendido = 0;
    let totalGanancia = 0;
    let itemsVendidos = 0;
    let ventasCount = ventasRango.length;

    const mapaDias = new Map();

    ventasRango.forEach((v) => {
      const fechaKey = v.createdAt.toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "2-digit",
      });

      let ventaTotal = Number(v.total);
      let gananciaVenta = 0;

      v.detalles.forEach((d) => {
        const cantidad = Number(d.cantidad);
        const precioVenta = Number(d.precioUnit);
        const precioCompra = Number(d.producto.precioCompra || 0);
        const descuentoLinea = Number(d.descuento || 0); // ← NUEVO

        // Ganancia real por item (restando descuento)
        const ingresoNeto = precioVenta * cantidad - descuentoLinea;
        const gananciaItem = ingresoNeto - precioCompra * cantidad;

        gananciaVenta += gananciaItem;
        itemsVendidos += cantidad;
      });

      totalVendido += ventaTotal;
      totalGanancia += gananciaVenta;

      if (!mapaDias.has(fechaKey)) {
        mapaDias.set(fechaKey, { name: fechaKey, venta: 0, ganancia: 0 });
      }
      const dia = mapaDias.get(fechaKey);
      dia.venta += ventaTotal;
      dia.ganancia += gananciaVenta;
    });

    const dataGrafica = Array.from(mapaDias.values());

    // 4. CRÉDITO GLOBAL REAL
    // Sumamos el saldoActual de los clientes (que ya debería estar actualizado por tus triggers/funciones)
    const clientesDeudores = await prisma.cliente.aggregate({
      where: {
        saldoActual: { gt: 0 }, // ← SOLO clientes que DEBEN (saldo positivo)
      },
      _sum: { saldoActual: true },
    });

    // 5. STOCK Y PRODUCTOS BAJOS
    const todosLosProductos = await prisma.producto.findMany({
      where: { activo: true },
      select: { stock: true, stockMinimo: true },
    });

    const productosBajos = todosLosProductos.filter((p) => {
      const stockActual = Number(p.stock);
      const limite = p.stockMinimo ? Number(p.stockMinimo) : 5;
      return stockActual <= limite;
    }).length;

    // 6. TOP DEUDORES ACTUALIZADO
    const topDeudoresRaw = await prisma.cliente.findMany({
      where: {
        saldoActual: { gt: 0 },
      },
      orderBy: { saldoActual: "desc" },
      take: 5,
    });

    const topDeudores = topDeudoresRaw.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      telefono: c.telefono,
      saldoActual: Number(c.saldoActual),
    }));

    // 🔒 Filtrar ganancia si no tiene VER_COSTOS
    const verCostos = await (async () => {
      if (sesionUsuarioActivo) {
        if (sesionUsuarioActivo.rol === "ADMIN") return true;
        try {
          const usr = await prisma.usuario.findUnique({
            where: { id: sesionUsuarioActivo.id },
            select: { permisos: true },
          });
          const permisos: string[] = JSON.parse(usr?.permisos || "[]");
          if (permisos.includes("VER_COSTOS")) return true;
        } catch {}
      }
      if (filtro?.usuarioId) {
        try {
          const usr = await prisma.usuario.findUnique({
            where: { id: Number(filtro.usuarioId) },
            select: { rol: true, permisos: true },
          });
          if (!usr) return false;
          if (usr.rol === "ADMIN") return true;
          const permisos: string[] = JSON.parse(usr.permisos || "[]");
          return permisos.includes("VER_COSTOS");
        } catch {}
      }
      return false;
    })();
    console.log("🔍 [DEBUG DASHBOARD]", {
      sesionActiva: sesionUsuarioActivo,
      filtroUsuarioId: filtro?.usuarioId,
      verCostos,
      totalGanancia,
    });
    return {
      periodo: { inicio, fin },
      totalVendido: Number(totalVendido.toFixed(2)),
      totalGanancia: verCostos ? Number(totalGanancia.toFixed(2)) : 0,
      itemsVendidos,
      ventasCount,
      totalCredito: Number(clientesDeudores._sum.saldoActual || 0),
      productosBajos,
      topDeudores,
      dataGrafica: verCostos
        ? dataGrafica
        : dataGrafica.map((d: any) => ({ ...d, ganancia: 0 })),
    };
  } catch (error: any) {
    console.error("Error en dashboard:", error);
    return null;
  }
});

// main.js - Modificado para incluir LISTA DE VENTAS
// En main.ts
ipcMain.handle("obtener-detalle-historial", async (_event, id) => {
  console.log("🔍 [DETALLE-HISTORIAL] Buscando sesión ID:", id);

  try {
    const sesion = await prisma.cajaSesion.findUnique({
      where: { id: Number(id) },
      include: {
        movimientos: {
          include: { usuario: true },
        },
      },
    });

    if (!sesion) {
      console.log("❌ [DETALLE-HISTORIAL] Sesión no encontrada");
      return { success: false, error: "Sesión no encontrada" };
    }

    console.log("✅ [DETALLE-HISTORIAL] Sesión encontrada, procesando...");

    // Enriquecer movimientos con datos de la venta asociada
    const ventaIdsFromMov = sesion.movimientos
      .filter((m) => m.ventaId)
      .map((m) => m.ventaId as number);

    let ventasMapHist: Record<number, any> = {};
    if (ventaIdsFromMov.length > 0) {
      const ventasParaMov = await prisma.venta.findMany({
        where: { id: { in: ventaIdsFromMov } },
        select: {
          id: true,
          total: true,
          pagoEfectivo: true,
          pagoDeposito: true,
          pagoCredito: true,
        },
      });
      ventasParaMov.forEach((v) => {
        const total = Number(v.total);
        const ef = Number(v.pagoEfectivo || 0);
        const dep = Number(v.pagoDeposito || 0);
        const cred = Number(v.pagoCredito || 0);
        ventasMapHist[v.id] = {
          total,
          pagoEfectivo: ef,
          pagoDeposito: dep,
          pagoCredito: cred,
          saldoFavorUsado: Math.max(0, total - ef - dep - cred),
        };
      });
    }

    // --- A. RECALCULAR TOTALES POR MÉTODO ---
    let ventasEfectivo = 0;
    let abonosEfectivo = 0;
    let ventasDeposito = 0;
    let abonosDeposito = 0;
    let ingresosExtras = 0;
    let egresos = 0;
    let egresosAnulaciones = 0;

    // Obtener anticipos anulados para descontarlos de ingresosExtras
    const fechaFinDetalle = sesion.fechaFin || new Date();
    const anticiposAnuladosDet = await prisma.abono.findMany({
      where: {
        ventaId: null,
        anulado: true,
        fecha: { gte: sesion.fechaInicio },
      },
      select: { pagoEfectivo: true, motivoAnulacion: true },
    });
    let cAntAnuladosEfvoDet = 0;
    for (const ant of anticiposAnuladosDet) {
      const motivo = (ant.motivoAnulacion || "").toLowerCase();
      if (motivo.includes("consumido en venta")) continue;
      cAntAnuladosEfvoDet += Number(ant.pagoEfectivo || 0);
    }

    // 🔥 Obtener IDs de ventas anuladas del periodo para filtrar sus INGRESOs
    const ventasAnuladasDet = await prisma.venta.findMany({
      where: {
        createdAt: { gte: sesion.fechaInicio },
        anulada: true,
      },
      select: { id: true },
    });
    const ventasAnuladasIdsDet = new Set(ventasAnuladasDet.map((v) => v.id));

    // 🔥 Obtener IDs de abonos anulados del periodo
    const movsAbonoDet = sesion.movimientos.filter(
      (m) =>
        m.tipo === "INGRESO" &&
        (m.descripcion || "").toLowerCase().includes("abono"),
    );
    const abonoIdsDet: number[] = [];
    const movToAbonoDet = new Map<number, number>();
    for (const m of movsAbonoDet) {
      const match = m.descripcion.match(/\(#(\d+)\)/);
      if (match) {
        const aid = parseInt(match[1]);
        abonoIdsDet.push(aid);
        movToAbonoDet.set(m.id, aid);
      }
    }
    const abonosRealesDet =
      abonoIdsDet.length > 0
        ? await prisma.abono.findMany({
            where: { id: { in: abonoIdsDet } },
            select: { id: true, anulado: true },
          })
        : [];
    const abonosAnuladosIdsDet = new Set(
      abonosRealesDet.filter((a) => a.anulado).map((a) => a.id),
    );

    let egresosAnulacionesDepositoDet = 0;

    const movimientosLimpios = sesion.movimientos.map((m) => {
      const montoNum = Number(m.monto);
      const desc = (m.descripcion || "").toLowerCase();

      if (m.tipo === "APERTURA") {
        // no hacer nada
      } else if (m.tipo === "INGRESO") {
        const esApertura = desc.includes("apertura") && desc.includes("caja");
        if (esApertura) {
          // no hacer nada — ya viene en saldoInicial
        } else {
          // 🔥 Filtrar INGRESOs de ventas anuladas
          if (m.ventaId && ventasAnuladasIdsDet.has(m.ventaId)) {
            // ignorar
            // 🔥 Filtrar INGRESOs de abonos anulados
          } else if (
            movToAbonoDet.has(m.id) &&
            abonosAnuladosIdsDet.has(movToAbonoDet.get(m.id)!)
          ) {
            // ignorar
          } else if (
            m.ventaId ||
            desc.includes("venta") ||
            desc.includes("abono") ||
            desc.includes("liquidaci") // liquidación de venta = abono al saldo
          ) {
            const esAbono =
              desc.includes("abono") || desc.includes("liquidaci");
            if (m.metodoPago === "DEPOSITO") {
              if (esAbono) {
                abonosDeposito += montoNum;
              } else {
                ventasDeposito += montoNum;
              }
            } else {
              if (esAbono) {
                abonosEfectivo += montoNum;
              } else {
                ventasEfectivo += montoNum;
              }
            }
          } else {
            if (m.metodoPago === "DEPOSITO") {
              ventasDeposito += montoNum; // anticipo depósito activo
            } else {
              ingresosExtras += montoNum;
            }
          }
        }
      } else if (m.tipo === "EGRESO") {
        const esAnulacion =
          desc.includes("anulación") || desc.includes("anulacion");
        if (esAnulacion) {
          egresosAnulaciones += montoNum;
          // 🔥 Netear del bancario solo si es reverso de anticipo (no de abono a venta)
          const esReversoAnticipo = !desc.includes("abono") && !m.ventaId;
          if (m.metodoPago === "DEPOSITO" && esReversoAnticipo) {
            egresosAnulacionesDepositoDet += montoNum;
          }
        } else {
          egresos += montoNum;
        }
      }

      return {
        ...m,
        monto: montoNum,
        venta: m.ventaId ? ventasMapHist[m.ventaId] || null : null,
      };
    });

    // Descontar anticipos anulados de ingresosExtras
    ingresosExtras = Math.max(0, ingresosExtras - cAntAnuladosEfvoDet);
    // Netear anticipos depósito anulados del bancario
    ventasDeposito = Math.max(
      0,
      ventasDeposito - egresosAnulacionesDepositoDet,
    );

    // --- B. TRAER LISTA DE VENTAS ---
    // 🔥 FIX: Sin lte — gte:fechaInicio es suficiente para el turno.
    const listaVentasRaw = await prisma.venta.findMany({
      where: {
        createdAt: { gte: sesion.fechaInicio },
      },
      include: {
        cliente: true,
        usuario: true,
        detalles: { include: { producto: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    let totalCreditoNoAnulado = 0;
    const listaVentas = listaVentasRaw.map((v) => {
      const totalNum = Number(v.total);
      if (!v.anulada && Number(v.pagoCredito || 0) > 0) {
        totalCreditoNoAnulado += Number(v.pagoCredito);
      }

      return {
        id: v.id,
        hora: v.createdAt,
        cliente: v.cliente ? v.cliente.nombre : "Cliente Final",
        tipoPago: v.tipoPago,
        total: totalNum,
        vendedor: v.usuario ? v.usuario.nombre : "Sistema",
        anulada: v.anulada,
        motivoAnulacion: v.motivoAnulacion,
        pagoEfectivo: Number(v.pagoEfectivo || 0),
        pagoDeposito: Number(v.pagoDeposito || 0),
        pagoCredito: Number(v.pagoCredito || 0),
        referenciaBancaria: v.referenciaBancaria || null,
        estadoPago: v.estadoPago,
        items: v.detalles.map((d) => ({
          cantidad: Number(d.cantidad),
          producto: d.producto.nombre,
        })),
      };
    });

    // --- C. FILTRAR ABONOS CON ESTADO DE ANULACIÓN ---
    const movimientosAbonos = movimientosLimpios.filter(
      (m) =>
        m.tipo === "INGRESO" && m.descripcion.toLowerCase().includes("abono"),
    );

    const listaAbonos = await Promise.all(
      movimientosAbonos.map(async (m) => {
        // 🔥 FIX BUG #3: Regex ampliado para capturar ambos formatos:
        //   "#5)"  → producción: "Abono de Cliente (#5)"
        //   "#5 "  → seed/legacy: "Abono #5 — descripción"
        //   "#5—"  → seed/legacy con em-dash
        const match = m.descripcion.match(/\(#(\d+)\)/);
        const abonoId = match ? parseInt(match[1]) : null;

        let anulado = false;
        let motivoAnulacion = null;

        if (abonoId) {
          const abonoReal = await prisma.abono.findUnique({
            where: { id: abonoId },
            select: { anulado: true, motivoAnulacion: true },
          });

          if (abonoReal) {
            anulado = abonoReal.anulado;
            motivoAnulacion = abonoReal.motivoAnulacion;
          }
        }

        // 🔥 FIX: Usar SOLO el monto del movimiento específico (no los campos
        // completos del abono). AB04 mixto genera 2 movimientos — uno de efectivo
        // Q200 y otro de depósito Q300. Si ambos retornan pagoEfectivo=200 y
        // pagoDeposito=300 del abono completo, calcularResumenContable los cuenta
        // dos veces → Q200 extra en efectivo y Q300 extra en depósito.
        // Solución: el movimiento efectivo retorna pagoEfectivo=m.monto, pagoDeposito=0
        // y el movimiento depósito retorna pagoEfectivo=0, pagoDeposito=m.monto.
        let ventaIdAbono: number | null = null;
        if (abonoId) {
          const abonoVentaId = await prisma.abono.findUnique({
            where: { id: abonoId },
            select: { ventaId: true },
          });
          if (abonoVentaId) ventaIdAbono = abonoVentaId.ventaId;
        }

        const montoMov = Number(m.monto);
        const esDeposito = (m.metodoPago || "").toUpperCase() === "DEPOSITO";

        return {
          id: m.id,
          fecha: m.fecha,
          descripcion: m.descripcion,
          metodoPago: m.metodoPago || "EFECTIVO",
          usuario: m.usuario ? m.usuario.nombre : "Sistema",
          monto: montoMov,
          pagoEfectivo: esDeposito ? 0 : montoMov,
          pagoDeposito: esDeposito ? montoMov : 0,
          ventaId: ventaIdAbono,
          anulado,
          motivoAnulacion,
        };
      }),
    );

    // 🔥 FIX: Agregar anticipos anulados a listaAbonos para el contador de auditoría.
    // ANT2 tiene descripción "Carga Saldo a Favor" (sin "abono") → no llega por
    // movimientosAbonos → el detalle mostraba "Abonos anulados (1)" en vez de (2).
    const anticiposAnuladosParaLista = await prisma.abono.findMany({
      where: {
        ventaId: null,
        anulado: true,
        fecha: { gte: sesion.fechaInicio },
        NOT: { motivoAnulacion: { contains: "Consumido en Venta" } },
      },
      select: {
        id: true,
        fecha: true,
        monto: true,
        pagoEfectivo: true,
        pagoDeposito: true,
        motivoAnulacion: true,
        nota: true,
      },
    });
    for (const ant of anticiposAnuladosParaLista) {
      const dep = Number(ant.pagoDeposito || 0);
      listaAbonos.push({
        id: ant.id * -1,
        fecha: ant.fecha,
        descripcion: ant.nota || `Anticipo #${ant.id} — anulado`,
        metodoPago: dep > 0 ? "DEPOSITO" : "EFECTIVO",
        usuario: "Sistema",
        monto: Number(ant.monto),
        pagoEfectivo: Number(ant.pagoEfectivo || 0),
        pagoDeposito: dep,
        ventaId: null,
        anulado: true,
        motivoAnulacion: ant.motivoAnulacion,
      });
    }

    listaAbonos.sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    );

    // El loop de movimientos ya clasificó todo correctamente en ventasEfectivo /
    // ventasDeposito / ingresosExtras. NO consultamos Prisma para abonos porque
    // ventasEfectivo ya los incluye (FIFO + directos), y sumarlos de nuevo
    // producía doble conteo (origen del Q6130 incorrecto).

    // Calcular campos informativos desde listaVentas
    let ventasBrutasDet = 0;
    let totalVentasActivasDet = 0;
    for (const v of listaVentas) {
      if (!v.anulada) {
        totalVentasActivasDet++;
        ventasBrutasDet += Number(v.total || 0);
      }
    }

    const efectivoEsperadoDet =
      Number(sesion.saldoInicial) +
      ventasEfectivo +
      abonosEfectivo +
      ingresosExtras -
      egresos;

    const resultado = {
      success: true,
      datos: {
        ...sesion,
        saldoInicial: Number(sesion.saldoInicial),
        saldoFinal: efectivoEsperadoDet,
        movimientos: movimientosLimpios,
        ventasEfectivo,
        abonosEfectivo,
        abonosDeposito,
        ventasDeposito,
        ingresosExtras,
        egresos,
        egresosAnulaciones,
        ventasCredito: totalCreditoNoAnulado,
        totalBancario: ventasDeposito + abonosDeposito,
        ventasBrutas: ventasBrutasDet,
        totalVentasActivas: totalVentasActivasDet,
        saldoFavorAplicado: 0,
        totalVendido: ventasEfectivo + ventasDeposito + totalCreditoNoAnulado,
        listaVentas,
        listaAbonos,
      },
    };

    console.log("✅ [DETALLE-HISTORIAL] Retornando resultado exitoso");
    return resultado;
  } catch (error) {
    console.error("❌ [DETALLE-HISTORIAL] Error:", error);
    return {
      success: false,
      error: error.message || "Error desconocido en detalle historial",
    };
  }
});

// --- BANCOS (normalización de nombres) ---
function fechaGT(dateStr: string, inicio: boolean): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (inicio) {
    // Medianoche Guatemala = 06:00 UTC
    return new Date(Date.UTC(y, m - 1, d, 6, 0, 0, 0));
  } else {
    // Fin de día Guatemala (23:59:59) = 05:59:59 UTC del día siguiente
    return new Date(Date.UTC(y, m - 1, d + 1, 5, 59, 59, 999));
  }
}

// 🔥 FIX #6: Exportar reporte de ventas a Excel
ipcMain.handle(
  "exportar-ventas-excel",
  async (_event, { fechaInicio, fechaFin }) => {
    try {
      const XLSX = require("xlsx");

      // ✅ FIX: usar offset Guatemala en vez de new Date() directo
      const gte = fechaGT(fechaInicio, true);
      const lte = fechaGT(fechaFin, false);

      const ventas = await prisma.venta.findMany({
        where: {
          createdAt: { gte, lte },
          anulada: false,
        },
        include: {
          cliente: true,
          usuario: true,
          detalles: { include: { producto: true } },
        },
        orderBy: { createdAt: "asc" },
      });

      // Hoja 1: Resumen de ventas
      const resumenData = ventas.map((v) => ({
        ID: v.id,
        Fecha: new Date(v.createdAt).toLocaleString("es-GT"),
        Cliente: v.cliente?.nombre || "Consumidor Final",
        Vendedor: v.usuario?.nombre || "Sistema",
        Total: Number(v.total),
        Efectivo: Number(v.pagoEfectivo || 0),
        Depósito: Number(v.pagoDeposito || 0),
        Crédito: Number(v.pagoCredito || 0),
        "Estado Pago": v.estadoPago,
        Referencia: v.referenciaBancaria || "",
        Banco: v.bancoDeposito || "",
      }));

      // Hoja 2: Detalle de productos + ganancias
      const detalleData: any[] = [];
      ventas.forEach((v) => {
        v.detalles.forEach((d) => {
          const cant = Number(d.cantidad);
          const precioVenta = Number(d.precioUnit);
          const precioCompra = Number(d.producto.precioCompra);
          const subtotal = Number(d.subtotal);
          const costoTotal = precioCompra * cant;
          detalleData.push({
            "Venta #": v.id,
            Fecha: new Date(v.createdAt).toLocaleDateString("es-GT"),
            Producto: d.producto.nombre,
            Código: d.producto.codigoBarras || "",
            Cantidad: cant,
            "P. Venta": precioVenta,
            "P. Compra": precioCompra,
            Subtotal: subtotal,
            Costo: costoTotal,
            Ganancia: subtotal - costoTotal,
            "% Margen":
              costoTotal > 0
                ? (((subtotal - costoTotal) / costoTotal) * 100).toFixed(1) +
                  "%"
                : "N/A",
          });
        });
      });

      const wb = XLSX.utils.book_new();
      const ws1 = XLSX.utils.json_to_sheet(resumenData);
      const ws2 = XLSX.utils.json_to_sheet(detalleData);

      ws1["!cols"] = [
        { wch: 8 }, // ID
        { wch: 22 }, // Fecha
        { wch: 25 }, // Cliente
        { wch: 20 }, // Vendedor
        { wch: 12 }, // Total
        { wch: 12 }, // Efectivo
        { wch: 12 }, // Depósito
        { wch: 12 }, // Crédito
        { wch: 14 }, // Estado Pago
        { wch: 18 }, // Referencia
        { wch: 18 }, // Banco
      ];
      ws2["!cols"] = [
        { wch: 10 }, // Venta #
        { wch: 16 }, // Fecha
        { wch: 30 }, // Producto
        { wch: 16 }, // Código
        { wch: 10 }, // Cantidad
        { wch: 12 }, // P. Venta
        { wch: 12 }, // P. Compra
        { wch: 12 }, // Subtotal
        { wch: 12 }, // Costo
        { wch: 12 }, // Ganancia
        { wch: 12 }, // % Margen
      ];

      XLSX.utils.book_append_sheet(wb, ws1, "Ventas");
      XLSX.utils.book_append_sheet(wb, ws2, "Detalle y Ganancias");

      const { filePath, canceled } = await dialog.showSaveDialog({
        title: "Guardar Reporte de Ventas",
        defaultPath: `Reporte_Ventas_${fechaInicio}_al_${fechaFin}.xlsx`,
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
      });

      if (canceled || !filePath) return { success: false, error: "Cancelado" };

      XLSX.writeFile(wb, filePath);
      return { success: true, filePath };
    } catch (error: any) {
      console.error("Error exportando Excel ventas:", error);
      return { success: false, error: error.message };
    }
  },
);

ipcMain.handle("obtener-bancos", async () => {
  try {
    const bancos = await prisma.banco.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
    });
    return { success: true, data: bancos };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("crear-banco", async (_event, nombre: string) => {
  try {
    const banco = await prisma.banco.create({
      data: { nombre: nombre.trim().toUpperCase() },
    });
    return { success: true, data: banco };
  } catch (error: any) {
    if (error.code === "P2002")
      return { success: false, error: "Este banco ya existe" };
    return { success: false, error: error.message };
  }
});

ipcMain.handle("obtener-unidades", async () => {
  return await prisma.unidadMedida.findMany();
});

// Crear nueva unidad
ipcMain.handle("crear-unidad", async (event, data) => {
  try {
    return await prisma.unidadMedida.create({
      data: {
        nombre: data.nombre.toUpperCase(), // Guardamos siempre en mayúsculas
        codigo: data.codigo ? data.codigo.toUpperCase() : null,
      },
    });
  } catch (error: any) {
    console.error("Error creando unidad:", error);
    throw error;
  }
});

ipcMain.handle("crear-respaldo", async () => {
  try {
    // 🔥 CHECKPOINT: Forzar que SQLite escriba todo al archivo antes del backup
    try {
      await prisma.$executeRawUnsafe("PRAGMA wal_checkpoint(TRUNCATE)");
    } catch (e) {
      console.log("⚠️ WAL checkpoint no disponible (no crítico)");
    }

    const userDataPath = app.getPath("userData");
    let dbPath = "";

    if (app.isPackaged) {
      dbPath = path.join(userDataPath, "ferreteria.db");
    } else {
      dbPath = path.join(process.cwd(), "prisma", "dev.db");
    }

    console.log("📍 Buscando Base de Datos para backup en:", dbPath);

    if (!fs.existsSync(dbPath)) {
      if (!app.isPackaged) {
        const alternativePath = path.join(process.cwd(), "prisma", "dev.db");
        if (fs.existsSync(alternativePath)) {
          dbPath = alternativePath;
        } else {
          return {
            success: false,
            error: "No se encuentra la base de datos dev.db",
          };
        }
      } else {
        return {
          success: false,
          error: `No se encuentra la base de datos en: ${dbPath}`,
        };
      }
    }

    // Verificar que el archivo no esté corrupto (mínimo 100 bytes)
    const stats = fs.statSync(dbPath);
    if (stats.size < 100) {
      return {
        success: false,
        error: "La base de datos parece estar corrupta (archivo muy pequeño)",
      };
    }

    const { filePath, canceled } = await dialog.showSaveDialog({
      title: "Guardar Copia de Seguridad",
      defaultPath: `Respaldo_Ferreteria_${new Date().toISOString().slice(0, 10)}.zip`,
      filters: [{ name: "Archivos ZIP", extensions: ["zip"] }],
    });

    if (canceled || !filePath) return { success: false, message: "Cancelado" };

    const zip = new AdmZip();
    zip.addLocalFile(dbPath);

    // También respaldar WAL y SHM si existen (consistencia)
    const walPath = dbPath + "-wal";
    const shmPath = dbPath + "-shm";
    if (fs.existsSync(walPath)) zip.addLocalFile(walPath);
    if (fs.existsSync(shmPath)) zip.addLocalFile(shmPath);

    const imagesPath = path.join(userDataPath, "imagenes-productos");
    if (fs.existsSync(imagesPath)) {
      zip.addLocalFolder(imagesPath, "imagenes-productos");
    }

    zip.writeZip(filePath);

    // 🔥 Auditoría
    await registrarAuditoria(
      "RESPALDO_CREADO",
      "Sistema",
      null,
      `Respaldo guardado en: ${filePath}`,
    );

    return {
      success: true,
      message: `Respaldo creado exitosamente (${(stats.size / 1024 / 1024).toFixed(1)} MB)`,
    };
  } catch (error: any) {
    console.error("❌ Error respaldo:", error);
    return {
      success: false,
      error: error.message || "Error desconocido al crear respaldo",
    };
  }
});

ipcMain.handle("anular-venta", async (_event, payload) => {
  console.log("🚫 [ANULAR-VENTA] Iniciando anulación...");

  try {
    const { ventaId, motivo, usuarioId } = payload;

    // 🛡️ P2 FIX: Recuperar sesión desde disco si la memoria es null
    if (!sesionUsuarioActivo) await restaurarSesionDesdeArchivo();

    // 🔥 FIX #4: Usar sesión del main process como fuente de verdad
    const idUsuarioReal =
      sesionUsuarioActivo?.id || (usuarioId ? Number(usuarioId) : null);
    if (!idUsuarioReal)
      throw new Error("⛔ No hay sesión activa. Inicia sesión primero.");

    return await prisma.$transaction(async (tx) => {
      // 🔥 FIX #5: Require open caja for anulaciones (audit trail)
      const cajaAbierta = await tx.cajaSesion.findFirst({
        where: { estado: "ABIERTA" },
      });
      if (!cajaAbierta) {
        throw new Error(
          "No se puede anular sin una caja abierta. Abre la caja primero.",
        );
      }

      // 1. Obtener venta completa
      const venta = await tx.venta.findUnique({
        where: { id: Number(ventaId) },
        include: {
          detalles: { include: { producto: true } },
          cliente: true,
        },
      });

      if (!venta) throw new Error("Venta no encontrada");
      if (venta.anulada) throw new Error("Esta venta ya fue anulada");

      // 2. Marcar como anulada
      await tx.venta.update({
        where: { id: venta.id },
        data: {
          anulada: true,
          motivoAnulacion: motivo,
          anuladaPorId: idUsuarioReal,
          fechaAnulacion: new Date(),
        },
      });

      // 3. Devolver stock
      for (const detalle of venta.detalles) {
        await tx.producto.update({
          where: { id: detalle.productoId },
          data: { stock: { increment: detalle.cantidad } },
        });

        await tx.movimientoInventario.create({
          data: {
            productoId: detalle.productoId,
            tipo: "ENTRADA",
            cantidad: detalle.cantidad,
            motivo: `Anulación Venta #${venta.id}: ${motivo}`,
            usuarioId: idUsuarioReal,
          },
        });
      }

      // 4. 🔥 REVERSIÓN DE MOVIMIENTOS DE CAJA (Separado por método)
      if (cajaAbierta) {
        // Reversar efectivo
        if (Number(venta.pagoEfectivo) > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "EGRESO",
              metodoPago: "EFECTIVO",
              monto: Number(venta.pagoEfectivo),
              descripcion: `ANULACIÓN Venta #${venta.id} - Efectivo: ${motivo}`,
              ventaId: venta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }

        if (Number(venta.pagoDeposito) > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "EGRESO",
              metodoPago: "DEPOSITO",
              monto: Number(venta.pagoDeposito),
              descripcion: `ANULACIÓN Venta #${venta.id} - Depósito: ${motivo}`,
              // 🔥 NUEVO: Marcar referencia como anulada
              referenciaDeposito: venta.referenciaBancaria
                ? `ANULADA-${venta.referenciaBancaria}`
                : null,
              ventaId: venta.id,
              usuarioId: idUsuarioReal,
            },
          });

          // 🔥 NUEVO: Log de auditoría
          console.log(
            `⚠️ Referencia bancaria anulada: ${venta.referenciaBancaria}`,
          );
          console.log(`   Usuario: ${usuarioId}`);
          console.log(`   Motivo: ${motivo}`);
        }
      }

      // 5. Reversar crédito del cliente
      // 5. Reversar crédito del cliente
      if (Number(venta.pagoCredito) > 0 && venta.clienteId) {
        await tx.cliente.update({
          where: { id: venta.clienteId },
          data: {
            saldoActual: { decrement: Number(venta.pagoCredito) },
          },
        });
      }

      // 6. Reversar saldo a favor consumido (si lo hubo)
      // 🔥 FIX ROJO #1: se usaba 'saldoPendiente' (indefinido). Ahora usa 'saldoFavorUsado'.
      const saldoFavorUsado = Math.max(
        0,
        Number(venta.total) -
          Number(venta.pagoEfectivo) -
          Number(venta.pagoDeposito) -
          Number(venta.pagoCredito),
      );
      if (saldoFavorUsado > 0.01 && venta.clienteId) {
        await tx.cliente.update({
          where: { id: venta.clienteId },
          data: {
            saldoActual: { decrement: saldoFavorUsado }, // ✅ variable correcta
          },
        });
        await recalcularSaldoCliente(venta.clienteId, tx);
      }

      // 7. 🔥 FIX ROJO #2: Reversar movimientos de CAJA de los abonos ANTES de anularlos.
      // Antes, se hacía updateMany silencioso sin crear los EGRESO correspondientes,
      // dejando la caja descuadrada. Ahora se crea un EGRESO por cada abono activo.
      const abonosActivosDeVenta = await tx.abono.findMany({
        where: { ventaId: venta.id, anulado: false },
        select: {
          id: true,
          monto: true,
          pagoEfectivo: true,
          pagoDeposito: true,
          referenciaBancaria: true,
          bancoDeposito: true,
        },
      });

      for (const abo of abonosActivosDeVenta) {
        const efectivoAbo = Number(abo.pagoEfectivo || 0);
        const depositoAbo = Number(abo.pagoDeposito || 0);
        const montoTotal = Number(abo.monto);

        if (efectivoAbo > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "EGRESO",
              metodoPago: "EFECTIVO",
              monto: efectivoAbo,
              descripcion: `ANULACIÓN VENTA #${venta.id} — Reverso Abono #${abo.id}`,
              ventaId: venta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }

        if (depositoAbo > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "EGRESO",
              metodoPago: "DEPOSITO",
              monto: depositoAbo,
              descripcion: `ANULACIÓN VENTA #${venta.id} — Reverso Abono #${abo.id}`,
              referenciaDeposito: abo.referenciaBancaria
                ? `ANULADA-${abo.referenciaBancaria}`
                : null,
              bancoDeposito: abo.bancoDeposito || null,
              ventaId: venta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }

        // Fallback: abonos legacy sin desglose de métodos de pago
        if (efectivoAbo === 0 && depositoAbo === 0 && montoTotal > 0) {
          await tx.movimientoCaja.create({
            data: {
              cajaSesionId: cajaAbierta.id,
              tipo: "EGRESO",
              metodoPago: "EFECTIVO",
              monto: montoTotal,
              descripcion: `ANULACIÓN VENTA #${venta.id} — Reverso Abono #${abo.id} (legacy)`,
              ventaId: venta.id,
              usuarioId: idUsuarioReal,
            },
          });
        }
      }

      // Marcar todos los abonos activos como anulados
      await tx.abono.updateMany({
        where: { ventaId: venta.id, anulado: false },
        data: {
          anulado: true,
          motivoAnulacion: `Anulación automática por Venta #${venta.id} anulada`,
          anuladoPorId: idUsuarioReal,
          fechaAnulacion: new Date(),
        },
      });

      // 8. Recálculo canónico: corrige cualquier desincronía acumulada
      if (venta.clienteId) {
        await recalcularSaldoCliente(venta.clienteId, tx);
      }
      // 🔥 Auditoría
      await registrarAuditoria(
        "VENTA_ANULADA",
        "Venta",
        venta.id,
        `Anulada por ${sesionUsuarioActivo?.nombre || "?"}: ${motivo}`,
        idUsuarioReal,
        tx,
      );

      console.log(`✅ [ANULAR-VENTA] Venta #${venta.id} anulada exitosamente`);
      console.log(
        `   💵 Efectivo revertido: Q${Number(venta.pagoEfectivo).toFixed(2)}`,
      );
      console.log(
        `   🏦 Depósito revertido: Q${Number(venta.pagoDeposito).toFixed(2)}`,
      );
      console.log(
        `   📝 Crédito revertido: Q${Number(venta.pagoCredito).toFixed(2)}`,
      );

      return { success: true };
    });
  } catch (error: any) {
    console.error("❌ [ANULAR-VENTA] Error:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "obtener-reporte-depositos",
  async (_event, { fechaInicio, fechaFin }) => {
    try {
      const movimientos = await prisma.movimientoCaja.findMany({
        where: {
          metodoPago: "DEPOSITO",
          fecha: {
            gte: new Date(fechaInicio),
            lte: new Date(fechaFin),
          },
        },
        include: {
          cajaSesion: true,
          usuario: true,
        },
        orderBy: { fecha: "desc" },
      });

      // Enriquecer con datos de venta/abono/cliente
      const depositos = await Promise.all(
        movimientos.map(async (m) => {
          let ventaId: number | undefined;
          let clienteNombre: string | undefined;
          let clienteId: number | undefined;
          let origen: "VENTA" | "ABONO" | "EGRESO" =
            m.tipo === "EGRESO" ? "EGRESO" : "VENTA";

          if (m.ventaId) {
            const venta = await prisma.venta.findUnique({
              where: { id: m.ventaId },
              include: { cliente: true },
            });
            if (venta) {
              ventaId = venta.id;
              clienteNombre = venta.cliente?.nombre;
              clienteId = venta.cliente?.id;
            }
            if (m.descripcion?.includes("Abono")) {
              origen = m.tipo === "EGRESO" ? "EGRESO" : "ABONO";
            }
          }

          // ✅ FIX: Para Saldo a Favor (ventaId = null), el nombre del cliente
          // viene embebido en la descripción: "Carga Saldo a Favor - Lieth Taracena"
          if (!clienteNombre && m.descripcion) {
            const matchSaldoFavor = m.descripcion.match(
              /^(?:Carga Saldo a Favor|Abono FIFO venta #\d+)\s*[-–]\s*(.+)$/i,
            );
            if (matchSaldoFavor) {
              clienteNombre = matchSaldoFavor[1].trim();
            }
          }

          if (!clienteNombre) {
            // Extraer el ID del abono desde la descripción, ej: "ANULACIÓN ABONO #7 - ..."
            const matchAbono = m.descripcion?.match(/ABONO\s*#(\d+)/i);
            if (matchAbono) {
              const abonoRef = await prisma.abono.findUnique({
                where: { id: Number(matchAbono[1]) },
                include: { cliente: true },
              });
              if (abonoRef?.cliente) {
                clienteNombre = abonoRef.cliente.nombre;
                clienteId = abonoRef.cliente.id;
              }
            }
          }

          return {
            id: m.id,
            fecha: m.fecha,
            tipo: m.tipo,
            monto: Number(m.monto),
            referencia: m.referenciaDeposito,
            banco: m.bancoDeposito,
            descripcion: m.descripcion,
            usuario: m.usuario?.nombre || "Sistema",
            turno: m.cajaSesion?.id,
            ventaId,
            clienteNombre,
            clienteId,
            origen,
          };
        }),
      );

      const totalIngresos = depositos
        .filter((d) => d.tipo === "INGRESO")
        .reduce((sum, d) => sum + d.monto, 0);

      const totalEgresos = depositos
        .filter((d) => d.tipo === "EGRESO")
        .reduce((sum, d) => sum + d.monto, 0);

      return {
        success: true,
        depositos,
        totalIngresos,
        totalEgresos,
        neto: totalIngresos - totalEgresos,
      };
    } catch (error: any) {
      console.error("Error en reporte depósitos:", error);
      return { success: false, error: error.message };
    }
  },
);

// --- 1. OBTENER HISTORIAL CLIENTE (CORREGIDO) ---
ipcMain.handle("obtener-historial-cliente", async (_, clienteId) => {
  try {
    const abonos = await prisma.abono.findMany({
      where: { clienteId: Number(clienteId) },
      orderBy: { fecha: "desc" },
      include: {
        usuario: true, // Quién lo creó
        anuladoPor: true, // Quién lo anuló
      },
    });

    const ventasCredito = await prisma.venta.findMany({
      where: { clienteId: Number(clienteId) },
      orderBy: { createdAt: "desc" },
      include: { abonos: true }, // 🔥 FIX: include abonos for debt calculation
    });

    const abonosLimpios = abonos.map((a) => ({
      id: a.id,
      ventaId: a.ventaId ?? null, // ← fix: incluir el campo real de BD
      monto: Number(a.monto),
      fecha: a.fecha,
      tipo: a.ventaId ? "ABONO" : "ANTICIPO",
      nota: a.nota,
      anulado: a.anulado,
      motivoAnulacion: a.motivoAnulacion,
      usuario: a.usuario?.nombre || "SISTEMA",
      anuladoPor: a.anuladoPor?.nombre || "ADMIN",
      pagoEfectivo: Number(a.pagoEfectivo || 0),
      pagoDeposito: Number(a.pagoDeposito || 0),
      referenciaBancaria: a.referenciaBancaria || null,
      bancoDeposito: a.bancoDeposito || null,
    }));

    const ventasLimpias = ventasCredito.map((v) => ({
      id: v.id,
      total: Number(v.total),
      estadoPago: v.estadoPago,
      createdAt: v.createdAt,
      // 🔥 FIX: payment fields for display
      pagoEfectivo: Number(v.pagoEfectivo || 0),
      pagoDeposito: Number(v.pagoDeposito || 0),
      pagoCredito: Number(v.pagoCredito || 0),
      referenciaBancaria: v.referenciaBancaria || null,
      tipoPago: v.tipoPago,
      anulada: v.anulada,
      // 🔥 FIX: include abonos for debt calculation in UI
      abonos: v.abonos.map((a) => ({
        id: a.id,
        monto: Number(a.monto),
        anulado: a.anulado,
        // 🔥 NUEVO: Agregar campos necesarios para identificar abono de saldo a favor
        nota: a.nota || null,
        pagoEfectivo: Number(a.pagoEfectivo || 0),
        pagoDeposito: Number(a.pagoDeposito || 0),
      })),
    }));

    return {
      success: true,
      data: { abonos: abonosLimpios, ventas: ventasLimpias },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// --- 2. OBTENER HISTORIAL VENTA (CORREGIDO) ---
ipcMain.handle("obtener-historial-venta", async (_event, ventaId) => {
  try {
    const abonos = await prisma.abono.findMany({
      where: { ventaId: Number(ventaId) },
      include: {
        usuario: true,
        anuladoPor: true,
      },
      orderBy: { fecha: "asc" }, // 'asc' es mejor para estados de cuenta (cronológico)
    });

    const data = abonos.map((a) => ({
      id: a.id,
      monto: Number(a.monto),
      fecha: a.fecha,
      nota: a.nota || "Abono a cuenta",
      anulado: a.anulado,
      motivoAnulacion: a.motivoAnulacion,
      usuario: a.usuario?.nombre || "Sistema",
      anuladoPor: a.anuladoPor?.nombre || "Admin",
      // 🔥 FIX: payment method fields
      pagoEfectivo: Number(a.pagoEfectivo || 0),
      pagoDeposito: Number(a.pagoDeposito || 0),
      referenciaBancaria: a.referenciaBancaria || null,
      bancoDeposito: a.bancoDeposito || null,
    }));

    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// --- 2. OBTENER HISTORIAL VENTA (CORREGIDO) ---

// --- HANDLER: RESTAURAR RESPALDO (INTELIGENTE) ---
ipcMain.handle("restaurar-respaldo", async () => {
  try {
    const { response } = await dialog.showMessageBox({
      type: "warning",
      buttons: ["Cancelar", "SÍ, RESTAURAR"],
      defaultId: 0,
      title: "PELIGRO - Restaurar Datos",
      message: "⚠️ ADVERTENCIA CRÍTICA ⚠️",
      detail:
        "Se borrarán TODOS los datos actuales y se reemplazarán con la copia.\n\nLa aplicación se reiniciará automáticamente.\n¿Estás seguro?",
    });

    if (response === 0) return { success: false, message: "Cancelado" };

    const { filePaths, canceled } = await dialog.showOpenDialog({
      title: "Seleccionar archivo de Respaldo",
      filters: [{ name: "Archivos ZIP", extensions: ["zip"] }],
      properties: ["openFile"],
    });

    if (canceled || filePaths.length === 0)
      return { success: false, message: "Cancelado" };

    const zipPath = filePaths[0];

    // 🔥 Validar que el ZIP no esté corrupto
    let zip: AdmZip;
    try {
      zip = new AdmZip(zipPath);
      const entries = zip.getEntries();
      if (!entries || entries.length === 0) {
        return {
          success: false,
          error: "El archivo ZIP está vacío o corrupto",
        };
      }
    } catch (zipError: any) {
      return {
        success: false,
        error: `El archivo ZIP es inválido: ${zipError.message}`,
      };
    }

    const userDataPath = app.getPath("userData");

    let targetDbPath = "";
    if (app.isPackaged) {
      targetDbPath = path.join(userDataPath, "ferreteria.db");
    } else {
      targetDbPath = path.join(process.cwd(), "prisma", "dev.db");
    }

    console.log("♻️ Restaurando hacia:", targetDbPath);

    // 🔥 DESCONECTAR PRISMA antes de tocar el archivo DB (evita lock en Windows)
    try {
      await prisma.$disconnect();
      console.log("🔌 Prisma desconectado");
    } catch (e) {
      console.log("⚠️ Error desconectando Prisma (no crítico)");
    }

    const zipEntries = zip.getEntries();
    let dbRestaurada = false;

    zipEntries.forEach((entry) => {
      if (
        !entry.isDirectory &&
        (entry.entryName.endsWith(".db") ||
          entry.entryName.endsWith(".sqlite") ||
          entry.entryName.endsWith(".sqlite3"))
      ) {
        console.log("📄 Base de datos encontrada en ZIP:", entry.entryName);

        const tempPath = path.join(userDataPath, "temp_restore");
        try {
          fs.mkdirSync(tempPath, { recursive: true });
        } catch {}
        zip.extractEntryTo(entry, tempPath, false, true);

        const extractedFilePath = path.join(tempPath, entry.name);

        // Verificar que el archivo extraído tiene contenido
        if (
          fs.existsSync(extractedFilePath) &&
          fs.statSync(extractedFilePath).size > 100
        ) {
          try {
            // Eliminar WAL y SHM si existen (para consistencia)
            try {
              fs.unlinkSync(targetDbPath + "-wal");
            } catch {}
            try {
              fs.unlinkSync(targetDbPath + "-shm");
            } catch {}

            fs.copyFileSync(extractedFilePath, targetDbPath);
            dbRestaurada = true;

            // También restaurar WAL si viene en el ZIP
            const walEntry = zipEntries.find((e) =>
              e.entryName.endsWith("-wal"),
            );
            if (walEntry) {
              zip.extractEntryTo(walEntry, tempPath, false, true);
              const walFile = path.join(tempPath, walEntry.name);
              if (fs.existsSync(walFile))
                fs.copyFileSync(walFile, targetDbPath + "-wal");
            }
          } catch (copyError: any) {
            console.error("Error copiando DB:", copyError);
          }
        }

        try {
          fs.rmSync(tempPath, { recursive: true, force: true });
        } catch {}
      }
    });

    if (!dbRestaurada) {
      // Reconectar Prisma si falló
      await prisma.$connect();
      return {
        success: false,
        error:
          "El archivo ZIP no contiene una base de datos válida (.db o .sqlite)",
      };
    }

    // Extraer imágenes
    try {
      const imagesEntries = zipEntries.filter((e) =>
        e.entryName.startsWith("imagenes-productos/"),
      );
      if (imagesEntries.length > 0) {
        zip.extractEntryTo("imagenes-productos/", userDataPath, false, true);
        console.log(`📸 ${imagesEntries.length} imágenes restauradas`);
      }
    } catch (e) {
      console.log("No se encontraron imágenes (no crítico)");
    }

    console.log("✅ Restauración completada con éxito.");

    // Reinicio
    if (app.isPackaged) {
      app.relaunch();
      app.exit(0);
    } else {
      console.log("⚠️ MODO DEV: Reinicio.");
      app.exit(0);
    }

    return { success: true };
  } catch (error: any) {
    console.error("❌ Error restaurando:", error);
    // Intentar reconectar Prisma si algo falló
    try {
      await prisma.$connect();
    } catch {}
    return {
      success: false,
      error: error.message || "Error desconocido al restaurar",
    };
  }
});

// ═══════════════════════════════════════════════════════════════════
//  REPORTE DE RENTABILIDAD — Handler IPC
//  Calcula la Utilidad Neta Real (PrecioVenta - PrecioCompra) × Qty
//  por ítem, con agrupación diaria y por producto en el rango dado.
// ═══════════════════════════════════════════════════════════════════
ipcMain.handle("obtener-reporte-rentabilidad", async (_event, filtro) => {
  try {
    // ── 1. RANGO DE FECHAS ────────────────────────────────────────
    let inicio = filtro?.fechaInicio
      ? new Date(filtro.fechaInicio)
      : new Date();
    let fin = filtro?.fechaFin ? new Date(filtro.fechaFin) : new Date();
    inicio.setHours(0, 0, 0, 0);
    fin.setHours(23, 59, 59, 999);

    const skuFiltro: string | undefined = filtro?.sku?.trim() || undefined;

    // ── NUEVO: Resolver permisos de forma robusta ──────────────────
    // Intentar con sesionUsuarioActivo, si no existe, usar el ID del filtro
    const verCostos = await (async () => {
      // 1) Intentar con la sesión global (funciona si no hubo hot-reload)
      if (sesionUsuarioActivo) {
        if (sesionUsuarioActivo.rol === "ADMIN") return true;
        try {
          const usr = await prisma.usuario.findUnique({
            where: { id: sesionUsuarioActivo.id },
            select: { permisos: true },
          });
          const permisos: string[] = JSON.parse(usr?.permisos || "[]");
          if (permisos.includes("VER_COSTOS")) return true;
        } catch {}
      }
      // 2) Fallback: usar el usuarioId que envía el frontend
      if (filtro?.usuarioId) {
        try {
          const usr = await prisma.usuario.findUnique({
            where: { id: Number(filtro.usuarioId) },
            select: { rol: true, permisos: true },
          });
          if (!usr) return false;
          if (usr.rol === "ADMIN") return true;
          const permisos: string[] = JSON.parse(usr.permisos || "[]");
          return permisos.includes("VER_COSTOS");
        } catch {}
      }
      return false;
    })();

    // ── 2. CONSULTA PRINCIPAL ─────────────────────────────────────
    // Traemos solo ventas NO anuladas, con sus detalles y el costo
    // actual del producto en ese momento.
    const ventas = await prisma.venta.findMany({
      where: {
        createdAt: { gte: inicio, lte: fin },
        anulada: false,
        ...(skuFiltro && {
          detalles: {
            some: {
              producto: {
                OR: [
                  { nombre: { contains: skuFiltro } },
                  { codigoBarras: { contains: skuFiltro } },
                ],
              },
            },
          },
        }),
      },
      include: {
        cliente: { select: { nombre: true } },
        usuario: { select: { nombre: true } },
        detalles: {
          include: {
            producto: {
              select: {
                id: true,
                nombre: true,
                codigoBarras: true,
                precioCompra: true,
                precioVenta: true,
              },
            },
          },
          ...(skuFiltro && {
            where: {
              producto: {
                OR: [
                  { nombre: { contains: skuFiltro } },
                  { codigoBarras: { contains: skuFiltro } },
                ],
              },
            },
          }),
        },
      },
      orderBy: { createdAt: "asc" },
    });

    // ── 3. AGREGACIONES ───────────────────────────────────────────
    let totalVentas = 0;
    let totalCosto = 0;
    let totalUtilidad = 0;
    let totalItems = 0;

    // Mapa día → { venta, costo, utilidad }
    const mapaDias = new Map<
      string,
      { name: string; venta: number; costo: number; utilidad: number }
    >();
    // Mapa productoId → estadísticas
    const mapaProds = new Map<
      number,
      {
        id: number;
        nombre: string;
        sku: string;
        cantidadVendida: number;
        ingresos: number;
        costoTotal: number;
        utilidad: number;
      }
    >();

    // Tabla de trazabilidad: cada ítem de cada venta
    const filasTrazabilidad: Array<{
      ventaId: number;
      fecha: string;
      cliente: string;
      vendedor: string;
      productoId: number;
      producto: string;
      sku: string;
      cantidad: number;
      precioVenta: number;
      precioCompra: number;
      subtotalVenta: number;
      subtotalCosto: number;
      utilidad: number;
      margen: number;
    }> = [];

    for (const v of ventas) {
      const fechaKey = v.createdAt.toLocaleDateString("es-GT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      if (!mapaDias.has(fechaKey)) {
        mapaDias.set(fechaKey, {
          name: fechaKey,
          venta: 0,
          costo: 0,
          utilidad: 0,
        });
      }
      const diaAcum = mapaDias.get(fechaKey)!;

      for (const d of v.detalles) {
        const qty = Number(d.cantidad);
        const pvUnit = Number(d.precioUnit); // precio al que se vendió
        const pcUnit = Number(d.producto.precioCompra || 0);
        const descuentoLinea = Number(d.descuento || 0); // ← NUEVO: descuento en Q de esta línea

        const subtVenta = pvUnit * qty - descuentoLinea; // ← CORREGIDO: Ingreso neto real
        const subtCosto = pcUnit * qty;
        const utilItem = subtVenta - subtCosto;
        const margenItem = subtVenta > 0 ? (utilItem / subtVenta) * 100 : 0;

        // Totales globales
        totalVentas += subtVenta;
        totalCosto += subtCosto;
        totalUtilidad += utilItem;
        totalItems += qty;

        // Agrupación por día
        diaAcum.venta += subtVenta;
        diaAcum.costo += subtCosto;
        diaAcum.utilidad += utilItem;

        // Agrupación por producto
        const pId = d.producto.id;
        if (!mapaProds.has(pId)) {
          mapaProds.set(pId, {
            id: pId,
            nombre: d.producto.nombre,
            sku: d.producto.codigoBarras || `ID-${pId}`,
            cantidadVendida: 0,
            ingresos: 0,
            costoTotal: 0,
            utilidad: 0,
          });
        }
        const pr = mapaProds.get(pId)!;
        pr.cantidadVendida += qty;
        pr.ingresos += subtVenta;
        pr.costoTotal += subtCosto;
        pr.utilidad += utilItem;

        // Fila de trazabilidad
        filasTrazabilidad.push({
          ventaId: v.id,
          fecha: v.createdAt.toLocaleString("es-GT"),
          cliente: v.cliente?.nombre || "Consumidor Final",
          vendedor: v.usuario?.nombre || "Sistema",
          productoId: pId,
          producto: d.producto.nombre,
          sku: d.producto.codigoBarras || `ID-${pId}`,
          cantidad: qty,
          precioVenta: pvUnit,
          precioCompra: pcUnit,
          subtotalVenta: Number(subtVenta.toFixed(2)),
          subtotalCosto: Number(subtCosto.toFixed(2)),
          utilidad: Number(utilItem.toFixed(2)),
          margen: Number(margenItem.toFixed(2)),
        });
      }
    }

    // Convertir mapas a arrays ordenados
    const dataGrafica = Array.from(mapaDias.values()).map((d) => ({
      ...d,
      venta: Number(d.venta.toFixed(2)),
      costo: Number(d.costo.toFixed(2)),
      utilidad: Number(d.utilidad.toFixed(2)),
    }));

    // Pareto: productos ordenados de mayor a menor utilidad
    const productosRentabilidad = Array.from(mapaProds.values())
      .map((p) => ({
        ...p,
        margen:
          p.ingresos > 0
            ? Number(((p.utilidad / p.ingresos) * 100).toFixed(1))
            : 0,
        ingresos: Number(p.ingresos.toFixed(2)),
        costoTotal: Number(p.costoTotal.toFixed(2)),
        utilidad: Number(p.utilidad.toFixed(2)),
      }))
      .sort((a, b) => b.utilidad - a.utilidad);

    // 🔒 Filtrado backend: ocultar datos de costo si no tiene VER_COSTOS
    //const verCostos = await usuarioPuedeVerCostos();

    return {
      success: true,
      periodo: { inicio, fin },
      resumen: {
        totalVentas: Number(totalVentas.toFixed(2)),
        totalCosto: verCostos ? Number(totalCosto.toFixed(2)) : 0,
        totalUtilidad: verCostos ? Number(totalUtilidad.toFixed(2)) : 0,
        margenGlobal: verCostos
          ? totalVentas > 0
            ? Number(((totalUtilidad / totalVentas) * 100).toFixed(1))
            : 0
          : 0,
        totalItems,
        totalTransacciones: ventas.length,
      },
      dataGrafica: verCostos
        ? dataGrafica
        : dataGrafica.map((d) => ({ ...d, costo: 0, utilidad: 0 })),
      productosRentabilidad: verCostos
        ? productosRentabilidad
        : productosRentabilidad.map((p) => ({
            ...p,
            costoTotal: 0,
            utilidad: 0,
            margen: 0,
          })),
      trazabilidad: verCostos
        ? filasTrazabilidad
        : filasTrazabilidad.map((r) => ({
            ...r,
            precioCompra: 0,
            subtotalCosto: 0,
            utilidad: 0,
            margen: 0,
          })),
    };
  } catch (error: any) {
    console.error("❌ Error en reporte rentabilidad:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "exportar-inventario-excel",
  async (_event, { desde, hasta }: { desde: string; hasta: string }) => {
    try {
      const XLSX = require("xlsx");

      // ✅ FIX: mismo ajuste de timezone Guatemala
      const gte = fechaGT(desde, true);
      const lte = fechaGT(hasta, false);

      // 1. Todos los productos con sus relaciones
      const productos = await prisma.producto.findMany({
        include: {
          categoria: { select: { nombre: true } },
          marca: { select: { nombre: true } },
          unidadMedida: { select: { nombre: true, codigo: true } },
        },
        orderBy: { nombre: "asc" },
      });

      // 2. Movimientos manuales de inventario en el rango
      //    Modelo real en schema: MovimientoInventario (tipo "ENTRADA" | "SALIDA")
      const movimientos = await prisma.movimientoInventario.findMany({
        where: { createdAt: { gte, lte } },
        select: { productoId: true, tipo: true, cantidad: true },
      });

      // 3. Salidas por ventas (no anuladas) en el rango
      const detallesVenta = await prisma.detalleVenta.findMany({
        where: {
          venta: {
            createdAt: { gte, lte },
            anulada: false,
          },
        },
        select: { productoId: true, cantidad: true },
      });

      // 4. Sumar entradas y salidas por producto
      const mapaEntradas: Record<number, number> = {};
      const mapaSalidas: Record<number, number> = {};

      for (const m of movimientos) {
        const qty = Number(m.cantidad);
        if (m.tipo === "ENTRADA") {
          mapaEntradas[m.productoId] = (mapaEntradas[m.productoId] || 0) + qty;
        } else if (m.tipo === "SALIDA") {
          mapaSalidas[m.productoId] = (mapaSalidas[m.productoId] || 0) + qty;
        }
      }
      // Ventas = salidas de inventario
      for (const d of detallesVenta) {
        mapaSalidas[d.productoId] =
          (mapaSalidas[d.productoId] || 0) + Number(d.cantidad);
      }

      // 5. Construir filas
      const inventarioData = productos.map((p) => {
        const entradas = mapaEntradas[p.id] || 0;
        const salidas = mapaSalidas[p.id] || 0;
        const stockFinal = Number(p.stock);
        // Stock al inicio del período = stockActual - entradasDelPeriodo + salidasDelPeriodo
        const stockInicial = stockFinal - entradas + salidas;

        return {
          Código: p.codigoBarras || `ID-${p.id}`,
          Nombre: p.nombre,
          Categoría: p.categoria?.nombre || "N/A",
          Marca: p.marca?.nombre || "N/A",
          Unidad: p.unidadMedida?.codigo || "UND",
          "Stock Inicial": stockInicial,
          Entradas: entradas,
          Salidas: salidas,
          "Stock Final": stockFinal,
          "Stock Mínimo": Number(p.stockMinimo),
          "P. Compra (Q)": Number(p.precioCompra),
          "P. Venta (Q)": Number(p.precioVenta),
          Estado: p.activo === true ? "Activo" : "Inactivo",
        };
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(inventarioData);

      ws["!cols"] = [
        { wch: 18 }, // Código
        { wch: 35 }, // Nombre
        { wch: 20 }, // Categoría
        { wch: 18 }, // Marca
        { wch: 8 }, // Unidad
        { wch: 14 }, // Stock Inicial
        { wch: 12 }, // Entradas
        { wch: 12 }, // Salidas
        { wch: 12 }, // Stock Final
        { wch: 14 }, // Stock Mínimo
        { wch: 15 }, // P. Compra
        { wch: 15 }, // P. Venta
        { wch: 10 }, // Estado
      ];

      XLSX.utils.book_append_sheet(wb, ws, "Inventario");

      const { filePath, canceled } = await dialog.showSaveDialog({
        title: "Guardar Inventario Excel",
        defaultPath: `Inventario_${desde}_al_${hasta}.xlsx`,
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
      });

      if (canceled || !filePath) return { success: false, error: "Cancelado" };

      XLSX.writeFile(wb, filePath);
      return { success: true, filePath };
    } catch (error: any) {
      console.error("❌ Error exportando inventario:", error);
      return { success: false, error: error.message };
    }
  },
);

// --- 5. CICLO DE VIDA DE LA VENTANA ---
function createWindow() {
  console.log("🪟 Creando ventana de la aplicación...");

  win = new BrowserWindow({
    width: 1200,
    height: 900,
    icon: path.join(PUBLIC, "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
      webSecurity: true,
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.webContents.on("did-finish-load", () => {
    console.log("✅ Página cargada exitosamente");
  });

  // Cargar la URL
  if (VITE_DEV_SERVER_URL) {
    console.log(`🌐 Cargando desde DEV SERVER: ${VITE_DEV_SERVER_URL}`);
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    const indexPath = path.join(RENDERER_DIST, "index.html");
    console.log(`📁 Cargando desde archivo: ${indexPath}`);
    win.loadFile(indexPath);
  }
}

app.on("window-all-closed", () => {
  console.log("🚪 Todas las ventanas cerradas");
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});

app.on("activate", () => {
  console.log("🔄 App activada");
  if (BrowserWindow.getAllWindows().length === 0) {
    // Si se reactiva (macOS), volvemos a lanzar la ventana,
    // pero no necesitamos re-ejecutar migraciones.
    createWindow();
  }
});

// 🔥 INICIALIZACIÓN CON MEJOR MANEJO DE ERRORES

// 🔥 CAPTURAR ERRORES NO MANEJADOS
process.on("uncaughtException", (error) => {
  console.error("💥 UNCAUGHT EXCEPTION:", error);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("💥 UNHANDLED REJECTION:", reason);
});

// FUNCIÓN PARA COPIAR LA DB EN LA PRIMERA INSTALACIÓN
async function garantizarBaseDeDatos() {
  const userDataPath = app.getPath("userData");
  const dbName = "ferreteria.db"; // Nombre final en Prod
  const finalDbPath = path.join(userDataPath, dbName);

  // Si la DB ya existe en AppData, no hacemos nada (ya la está usando)
  if (fs.existsSync(finalDbPath)) {
    console.log("✅ Base de datos existente detectada.");
    return;
  }

  console.log("🆕 Primera ejecución detectada. Inicializando base de datos...");

  // Ruta de origen (Donde está el archivo 'dev.db' empaquetado)
  let sourceDbPath = "";

  if (app.isPackaged) {
    // En producción: resources/prisma/dev.db
    sourceDbPath = path.join(process.resourcesPath, "prisma", "dev.db");
  } else {
    // En desarrollo: carpeta del proyecto
    sourceDbPath = path.join(process.cwd(), "prisma", "dev.db");
  }

  // Copiamos el archivo
  if (fs.existsSync(sourceDbPath)) {
    try {
      await fs.promises.copyFile(sourceDbPath, finalDbPath);
      console.log(
        "✅ Base de datos inicializada correctamente en:",
        finalDbPath,
      );
    } catch (error: any) {
      console.error("❌ Error copiando base de datos inicial:", error);
    }
  } else {
    console.error(
      "⚠️ No se encontró la base de datos origen en:",
      sourceDbPath,
    );
  }
}
