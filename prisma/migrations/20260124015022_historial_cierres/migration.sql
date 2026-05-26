-- CreateTable
CREATE TABLE "CierreCaja" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "apertura" DECIMAL NOT NULL,
    "ventasEfectivo" DECIMAL NOT NULL,
    "ingresos" DECIMAL NOT NULL,
    "egresos" DECIMAL NOT NULL,
    "saldoFinal" DECIMAL NOT NULL,
    "usuario" TEXT DEFAULT 'Admin',
    "notas" TEXT
);
