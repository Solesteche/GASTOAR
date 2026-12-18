import { CategoryColors, CategoryMap, CoupleProfile, Transaction, Budgets } from '../types';

export const DEFAULT_COUPLE_PROFILE: CoupleProfile = {
  accountCode: 'COMPARTIDA-2026',
  user1Name: 'Sol',
  user2Name: 'Martín',
  currentUser: 'user1',
  currency: 'ARS',
  defaultSplit: '50_50',
};

export const CATEGORY_CATALOG_VERSION = 2;

export const makeSubFavKey = (category: string, subcategory: string): string =>
  `${category}::${subcategory}`;

export const parseSubFavKey = (key: string): { category: string; subcategory: string } | null => {
  const idx = key.indexOf('::');
  if (idx <= 0) return null;
  const category = key.slice(0, idx);
  const subcategory = key.slice(idx + 2);
  if (!category || !subcategory) return null;
  return { category, subcategory };
};

export const DEFAULT_CATEGORY_MAP: CategoryMap = {
  "Alimentación": [
    "Supermercado",
    "Verdulería y Carnicería",
    "Delivery",
    "Salidas y Café",
    "Kiosco y Panadería"
  ],
  "Vivienda": [
    "Alquiler",
    "Expensas",
    "Cochera",
    "Mantenimiento y Limpieza"
  ],
  "Servicios": [
    "Luz",
    "Gas",
    "Agua",
    "Internet",
    "Celular",
    "Streaming y Apps"
  ],
  "Transporte": [
    "SUBE",
    "Combustible",
    "Uber / Taxi",
    "Auto (Seguro, Patente, Service)"
  ],
  "Salud y Bienestar": [
    "Prepaga",
    "Farmacia",
    "Médicos",
    "Gimnasio",
    "Peluquería y Estética"
  ],
  "Ocio": [
    "Salidas y Cine",
    "Viajes y Escapadas",
    "Videojuegos"
  ],
  "Compras": [
    "Ropa y Calzado",
    "Tecnología",
    "Hogar y Bazar"
  ],
  "Otros": [
    "Regalos",
    "Varios"
  ]
};

export const LEGACY_CATEGORY_TO_NEW: Record<string, string> = {
  "Alimentación & Bebidas": "Alimentación",
  "Alquiler": "Vivienda",
  "Expensas": "Vivienda",
  "Servicios": "Servicios",
  "Suscripciones & Plataformas": "Servicios",
  "Suscripciones y Plataformas": "Servicios",
  "Suscripciones": "Servicios",
  "Transporte & Movilidad": "Transporte",
  "Salud": "Salud y Bienestar",
  "Cuidado Personal": "Salud y Bienestar",
  "Salud & Cuidado Personal": "Salud y Bienestar",
  "Entretenimiento": "Ocio",
  "Entretenimiento & Ocio": "Ocio",
  "Entretenimiento, Ocio & Salidas": "Ocio",
  "Entretenimiento, Ocio & Suscripciones": "Ocio",
  "Indumentaria & Calzado": "Compras",
  "Tecnología, Electrónica & Bazar": "Compras",
  "Tecnología, Electro & Bazar": "Compras",
  "Educación & Formación": "Otros",
  "Mascotas": "Otros",
};

/**
 * Migrates a legacy 13-category map to the simplified 8-category base catalog
 * while preserving any user-created custom categories and summing merged budgets.
 */
export function migrateLegacyCategoryData(
  currentMap: CategoryMap,
  currentBudgets?: Budgets
): { categoryMap: CategoryMap; budgets?: Budgets; didMigrate: boolean } {
  const keys = Object.keys(currentMap || {});
  const legacyKeys = Object.keys(LEGACY_CATEGORY_TO_NEW);
  const hasLegacy = keys.some((k) => k in LEGACY_CATEGORY_TO_NEW && k !== LEGACY_CATEGORY_TO_NEW[k]);

  if (!hasLegacy && keys.length <= 8) {
    return { categoryMap: currentMap, budgets: currentBudgets, didMigrate: false };
  }

  const nextMap: CategoryMap = {};
  (Object.entries(DEFAULT_CATEGORY_MAP) as [string, string[]][]).forEach(([cat, subs]) => {
    nextMap[cat] = [...subs];
  });

  // Preserve custom user categories that are not part of the legacy defaults
  keys.forEach((k) => {
    if (!legacyKeys.includes(k) && !(k in nextMap)) {
      nextMap[k] = Array.isArray(currentMap[k]) && currentMap[k].length > 0 ? [...currentMap[k]] : ['General'];
    }
  });

  let nextBudgets = currentBudgets;
  if (currentBudgets) {
    const nextCatBudgets: Record<string, number> = {};
    (Object.entries(currentBudgets.categories || {}) as [string, number][]).forEach(([cat, val]) => {
      const amount = Number(val) || 0;
      if (amount <= 0) return;
      const targetCat = LEGACY_CATEGORY_TO_NEW[cat] || cat;
      nextCatBudgets[targetCat] = (nextCatBudgets[targetCat] || 0) + amount;
    });
    nextBudgets = {
      ...currentBudgets,
      categories: nextCatBudgets,
      updatedAt: Date.now(),
    };
  }

  return { categoryMap: nextMap, budgets: nextBudgets, didMigrate: true };
}

export const DEFAULT_CATEGORY_COLORS: CategoryColors = {
  "Alimentación": "#2563EB",
  "Vivienda": "#7C3AED",
  "Servicios": "#F95420",
  "Transporte": "#10B981",
  "Salud y Bienestar": "#EF4444",
  "Ocio": "#D946EF",
  "Compras": "#6366F1",
  "Otros": "#64748B",
  // Legacy aliases kept so older transactions keep consistent colors
  "Alimentación & Bebidas": "#2563EB",
  "Alquiler": "#7C3AED",
  "Expensas": "#7E22CE",
  "Transporte & Movilidad": "#10B981",
  "Salud": "#EF4444",
  "Cuidado Personal": "#EC4899",
  "Salud & Cuidado Personal": "#EF4444",
  "Educación & Formación": "#3B82F6",
  "Entretenimiento": "#D946EF",
  "Entretenimiento & Ocio": "#D946EF",
  "Entretenimiento, Ocio & Salidas": "#D946EF",
  "Entretenimiento, Ocio & Suscripciones": "#D946EF",
  "Indumentaria & Calzado": "#06B6D4",
  "Mascotas": "#F59E0B",
  "Tecnología, Electrónica & Bazar": "#6366F1",
  "Tecnología, Electro & Bazar": "#6366F1",
  "Suscripciones & Plataformas": "#A855F7",
  "Suscripciones y Plataformas": "#A855F7",
  "Suscripciones": "#A855F7",
};

export const DEFAULT_CATEGORY_BG_COLORS: Record<string, string> = {
  "Alimentación": "#EFF6FF",
  "Vivienda": "#F5F3FF",
  "Servicios": "#FFF4EF",
  "Transporte": "#ECFDF5",
  "Salud y Bienestar": "#FEF2F2",
  "Ocio": "#FDF4FF",
  "Compras": "#EEF2FF",
  "Otros": "#F1F5F9",
  // Legacy aliases
  "Alimentación & Bebidas": "#EFF6FF",
  "Alquiler": "#FAF5FF",
  "Expensas": "#F5F3FF",
  "Transporte & Movilidad": "#ECFDF5",
  "Salud": "#FEF2F2",
  "Cuidado Personal": "#FDF2F8",
  "Educación & Formación": "#EFF6FF",
  "Entretenimiento": "#FDF4FF",
  "Entretenimiento & Ocio": "#FDF4FF",
  "Entretenimiento, Ocio & Salidas": "#FDF4FF",
  "Entretenimiento, Ocio & Suscripciones": "#FDF4FF",
  "Indumentaria & Calzado": "#ECFEFF",
  "Mascotas": "#FFFBEB",
  "Tecnología, Electrónica & Bazar": "#EEF2FF",
  "Tecnología, Electro & Bazar": "#EEF2FF",
  "Suscripciones & Plataformas": "#FAF5FF",
  "Suscripciones y Plataformas": "#FAF5FF",
  "Suscripciones": "#FAF5FF",
  "Salud & Cuidado Personal": "#FEF2F2",
};

export const DEFAULT_BUDGETS: Budgets = {
  categories: {
    "Alimentación": 380000,
    "Vivienda": 535000,
    "Servicios": 140000,
    "Transporte": 85000,
    "Salud y Bienestar": 100000,
    "Ocio": 55000,
    "Compras": 100000,
    "Otros": 40000
  },
  subcategories: {
    "Supermercado": 230000,
    "Verdulería y Carnicería": 110000,
    "Alquiler": 450000,
    "Expensas": 85000,
    "Luz": 28000,
    "Gas": 16000,
    "Internet": 32000,
    "Streaming y Apps": 35000,
    "SUBE": 28000,
    "Combustible": 50000,
    "Farmacia": 50000,
    "Prepaga": 85000
  }
};

const today = new Date();
const formatDate = (offsetDays = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() - offsetDays);
  return d.toISOString().split('T')[0];
};

export const DEFAULT_TRANSACTIONS: Transaction[] = [
  { 
    id: "1", 
    concepto: "Supermercado Carrefour", 
    descripcion: "Compras del mes y provisiones", 
    monto: 117717.00, 
    moneda: "ARS", 
    categoria: "Alimentación", 
    subcategoria: "Supermercado",
    fecha: formatDate(1),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Débito"
  },
  { 
    id: "2", 
    concepto: "Panadería & Facturas", 
    descripcion: "Pan, medialunas y chipá", 
    monto: 7220.00, 
    moneda: "ARS", 
    categoria: "Alimentación", 
    subcategoria: "Kiosco y Panadería",
    fecha: formatDate(2),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Mercado Pago"
  },
  { 
    id: "3", 
    concepto: "Almacén de barrio", 
    descripcion: "Reposición despensa y lácteos", 
    monto: 15520.00, 
    moneda: "ARS", 
    categoria: "Alimentación", 
    subcategoria: "Kiosco y Panadería",
    fecha: formatDate(3),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Débito"
  },
  { 
    id: "4", 
    concepto: "Kiosco Open 25", 
    descripcion: "Golosinas, chicles y café al paso", 
    monto: 5000.00, 
    moneda: "ARS", 
    categoria: "Alimentación", 
    subcategoria: "Kiosco y Panadería",
    fecha: formatDate(4),
    tipo: "individual",
    pagadoPor: "user1",
    metodoPago: "Efectivo"
  },
  { 
    id: "5", 
    concepto: "Delivery PedidosYa", 
    descripcion: "Empanadas de carne y queso", 
    monto: 18260.00, 
    moneda: "ARS", 
    categoria: "Alimentación", 
    subcategoria: "Delivery",
    fecha: formatDate(5),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Mercado Pago"
  },
  { 
    id: "6", 
    concepto: "Estacionamiento", 
    descripcion: "Cochera turno médico Sanatorio", 
    monto: 7600.00, 
    moneda: "ARS", 
    categoria: "Transporte", 
    subcategoria: "Auto (Seguro, Patente, Service)",
    fecha: formatDate(6),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Efectivo"
  },
  { 
    id: "7", 
    concepto: "Carga de Nafta YPF", 
    descripcion: "Nafta Súper tanque lleno", 
    monto: 36936.00, 
    moneda: "ARS", 
    categoria: "Transporte", 
    subcategoria: "Combustible",
    fecha: formatDate(7),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Mercado Pago"
  },
  { 
    id: "8", 
    concepto: "Corte de pelo & Peinado", 
    descripcion: "Peluquería y barbería mensual", 
    monto: 16000.00, 
    moneda: "ARS", 
    categoria: "Salud y Bienestar", 
    subcategoria: "Peluquería y Estética",
    fecha: formatDate(8),
    tipo: "individual",
    pagadoPor: "user1",
    metodoPago: "Crédito"
  },
  { 
    id: "9", 
    concepto: "Carnicería Res", 
    descripcion: "Asado fin semana, vacío y chorizos", 
    monto: 45580.00, 
    moneda: "ARS", 
    categoria: "Alimentación", 
    subcategoria: "Verdulería y Carnicería",
    fecha: formatDate(9),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Transferencia"
  },
  { 
    id: "10", 
    concepto: "Farmacia Farmaplus", 
    descripcion: "Antibióticos y analgésicos recetados", 
    monto: 37214.00, 
    moneda: "ARS", 
    categoria: "Salud y Bienestar", 
    subcategoria: "Farmacia",
    fecha: formatDate(10),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Débito"
  },
  { 
    id: "11", 
    concepto: "Prepaga OSDE 210", 
    descripcion: "Cuota mensual salud", 
    monto: 85385.00, 
    moneda: "ARS", 
    categoria: "Salud y Bienestar", 
    subcategoria: "Prepaga",
    fecha: formatDate(11),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Débito"
  },
  { 
    id: "12", 
    concepto: "Carga Tarjeta SUBE", 
    descripcion: "Saldo viajes colectivo y tren", 
    monto: 8000.00, 
    moneda: "ARS", 
    categoria: "Transporte", 
    subcategoria: "SUBE",
    fecha: formatDate(12),
    tipo: "individual",
    pagadoPor: "user1",
    metodoPago: "Mercado Pago"
  },
  { 
    id: "13", 
    concepto: "Alquiler Departamento", 
    descripcion: "Pago mensual alquiler vivienda", 
    monto: 450000.00, 
    moneda: "ARS", 
    categoria: "Vivienda", 
    subcategoria: "Alquiler",
    fecha: formatDate(5),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Transferencia"
  },
  { 
    id: "14", 
    concepto: "Expensas Edificio", 
    descripcion: "Expensas ordinarias del mes", 
    monto: 78500.00, 
    moneda: "ARS", 
    categoria: "Vivienda", 
    subcategoria: "Expensas",
    fecha: formatDate(10),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Transferencia"
  },
  { 
    id: "15", 
    concepto: "Factura de Luz Edenor", 
    descripcion: "Consumo bimestre electricidad", 
    monto: 24600.00, 
    moneda: "ARS", 
    categoria: "Servicios", 
    subcategoria: "Luz",
    fecha: formatDate(14),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Débito"
  },
  { 
    id: "16", 
    concepto: "Verdulería central", 
    descripcion: "Papas, cebollas, tomates, palta y lechuga", 
    monto: 19560.00, 
    moneda: "ARS", 
    categoria: "Alimentación", 
    subcategoria: "Verdulería y Carnicería",
    fecha: formatDate(16),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Mercado Pago"
  },
  {
    id: "17",
    concepto: "Smart TV 55' 4K",
    descripcion: "Televisor para el living en cuotas sin interés",
    monto: 540000.00,
    moneda: "ARS",
    categoria: "Compras",
    subcategoria: "Tecnología",
    fecha: formatDate(45),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Crédito",
    esCuotas: true,
    cuotasTotal: 6,
    cuotaActual: 2,
    montoCuota: 90000.00,
    tarjetaNombre: "Visa Santander",
    primerMesCuota: "2026-07"
  },
  {
    id: "18",
    concepto: "Heladera No Frost Inverter",
    descripcion: "Equipamiento para la cocina en 12 cuotas",
    monto: 720000.00,
    moneda: "ARS",
    categoria: "Compras",
    subcategoria: "Hogar y Bazar",
    fecha: formatDate(100),
    tipo: "pareja",
    pagadoPor: "user2",
    splitType: "50_50",
    metodoPago: "Crédito",
    esCuotas: true,
    cuotasTotal: 12,
    cuotaActual: 4,
    montoCuota: 60000.00,
    tarjetaNombre: "Mastercard BBVA",
    primerMesCuota: "2026-05"
  },
  {
    id: "19",
    concepto: "Zapatillas Running Nike",
    descripcion: "Calzado deportivo en 3 cuotas fijas",
    monto: 120000.00,
    moneda: "ARS",
    categoria: "Compras",
    subcategoria: "Ropa y Calzado",
    fecha: formatDate(10),
    tipo: "individual",
    pagadoPor: "user1",
    metodoPago: "Crédito",
    esCuotas: true,
    cuotasTotal: 3,
    cuotaActual: 1,
    montoCuota: 40000.00,
    tarjetaNombre: "Visa Santander",
    primerMesCuota: "2026-08"
  },
  {
    id: "20",
    concepto: "Monitor Curvo 27' Dell",
    descripcion: "Upgrade para home office",
    monto: 240000.00,
    moneda: "ARS",
    categoria: "Compras",
    subcategoria: "Tecnología",
    fecha: formatDate(60),
    tipo: "individual",
    pagadoPor: "user2",
    metodoPago: "Crédito",
    esCuotas: true,
    cuotasTotal: 6,
    cuotaActual: 3,
    montoCuota: 40000.00,
    tarjetaNombre: "Amex Galicia",
    primerMesCuota: "2026-06"
  },
  {
    id: "21",
    concepto: "Cafetera Nespresso Vertuo",
    descripcion: "Cafetera y cápsulas en 3 cuotas fijas (¡Última cuota este mes!)",
    monto: 105000.00,
    moneda: "ARS",
    categoria: "Compras",
    subcategoria: "Hogar y Bazar",
    fecha: formatDate(65),
    tipo: "pareja",
    pagadoPor: "user1",
    splitType: "50_50",
    metodoPago: "Crédito",
    esCuotas: true,
    cuotasTotal: 3,
    cuotaActual: 3,
    montoCuota: 35000.00,
    tarjetaNombre: "Visa Santander",
    primerMesCuota: (() => {
      const d = new Date();
      const start = new Date(d.getFullYear(), d.getMonth() - 2, 10);
      return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
    })()
  },
  {
    id: "22",
    concepto: "Campera Térmica Columbia",
    descripcion: "Indumentaria en 6 cuotas (¡Finaliza este mes!)",
    monto: 180000.00,
    moneda: "ARS",
    categoria: "Compras",
    subcategoria: "Ropa y Calzado",
    fecha: formatDate(150),
    tipo: "individual",
    pagadoPor: "user2",
    metodoPago: "Crédito",
    esCuotas: true,
    cuotasTotal: 6,
    cuotaActual: 6,
    montoCuota: 30000.00,
    tarjetaNombre: "Mastercard BBVA",
    primerMesCuota: (() => {
      const d = new Date();
      const start = new Date(d.getFullYear(), d.getMonth() - 5, 10);
      return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
    })()
  }
];

export const DEFAULT_GOALS = [
  {
    id: "goal-1",
    nombre: "Viaje a Brasil (Florianópolis)",
    categoria: "viaje" as const,
    montoObjetivo: 1200000,
    montoActual: 680000,
    fechaObjetivo: "2027-01-20",
    color: "#0070f3",
    emoji: "✈️",
    descripcion: "Ahorro para pasajes de avión, hotel frente al mar y comidas",
    historial: [
      { id: "h1", monto: 350000, fecha: "2026-06-15", nota: "Aporte inicial vacaciones", tipo: "aporte" as const },
      { id: "h2", monto: 330000, fecha: "2026-07-20", nota: "Ahorro de medio aguinaldo", tipo: "aporte" as const }
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 60,
    completada: false
  },
  {
    id: "goal-2",
    nombre: "Saldar Tarjeta Visa Santander",
    categoria: "deuda" as const,
    montoObjetivo: 450000,
    montoActual: 300000,
    fechaObjetivo: "2026-11-30",
    color: "#f43f5e",
    emoji: "💳",
    descripcion: "Saldar el total acumulado en compras anteriores para dejar límite libre",
    historial: [
      { id: "h3", monto: 150000, fecha: "2026-07-05", nota: "Pago extraordinario cuota 1", tipo: "aporte" as const },
      { id: "h4", monto: 150000, fecha: "2026-08-05", nota: "Pago cuota 2", tipo: "aporte" as const }
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 45,
    completada: false
  },
  {
    id: "goal-3",
    nombre: "Fondo de Emergencia (3 Meses)",
    categoria: "emergencia" as const,
    montoObjetivo: 900000,
    montoActual: 540000,
    color: "#10b981",
    emoji: "🛡️",
    descripcion: "Respaldo intocable ante imprevistos médicos o laborales",
    historial: [
      { id: "h5", monto: 270000, fecha: "2026-05-10", nota: "Base del fondo", tipo: "aporte" as const },
      { id: "h6", monto: 270000, fecha: "2026-07-10", nota: "Segundo aporte mensual", tipo: "aporte" as const }
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 90,
    completada: false
  }
];

