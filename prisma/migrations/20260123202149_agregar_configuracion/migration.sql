-- CreateTable
CREATE TABLE "Configuracion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL DEFAULT 'Mi Ferretería',
    "direccion" TEXT NOT NULL DEFAULT 'Ciudad',
    "telefono" TEXT,
    "nit" TEXT,
    "mensajeFinal" TEXT DEFAULT '¡Gracias por su compra!'
);
