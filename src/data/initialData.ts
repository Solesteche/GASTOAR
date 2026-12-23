import { CategoryColors, CategoryMap, CoupleProfile, Transaction, Budgets } from '../types';

export const DEFAULT_COUPLE_PROFILE: CoupleProfile = {
  accountCode: 'COMPARTIDA-2026',
  user1Name: 'Sol',
  user2Name: 'Martín',
  currentUser: 'user1',
  currency: 'ARS',
  defaultSplit: '50_50',
};

export const CATEGORY_CATALOG_VERSION = 4;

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
    "Verdulería",
    "Carnicería",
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

export const DEFAULT_CATEGORY_ORDER: string[] = Object.keys(DEFAULT_CATEGORY_MAP);

/**
 * Returns category names in a deterministic, fixed order:
 * canonical base categories in DEFAULT_CATEGORY_MAP order first,
 * followed by custom categories sorted alphabetically (Spanish).
 * Prevents categories from jumping when Firestore returns map keys in arbitrary order.
 */
export function sortCategoryNames(names: string[]): string[] {
  const orderMap = new Map<string, number>();
  DEFAULT_CATEGORY_ORDER.forEach((name, idx) => orderMap.set(name, idx));
  return Array.from(new Set(names)).sort((a, b) => {
    const ai = orderMap.has(a) ? orderMap.get(a)! : 1000;
    const bi = orderMap.has(b) ? orderMap.get(b)! : 1000;
    if (ai !== bi) return ai - bi;
    return a.localeCompare(b, 'es', { sensitivity: 'base' });
  });
}

export const LEGACY_CATEGORY_TO_NEW: Record<string, string> = {
  "Alimentación & Bebidas": "Alimentación",
  "Alimentación y Bebidas": "Alimentación",
  "Alquiler": "Vivienda",
  "Expensas": "Vivienda",
  "Servicios": "Servicios",
  "Suscripciones & Plataformas": "Servicios",
  "Suscripciones y Plataformas": "Servicios",
  "Suscripciones": "Servicios",
  "Transporte & Movilidad": "Transporte",
  "Transporte y Movilidad": "Transporte",
  "Salud": "Salud y Bienestar",
  "Cuidado Personal": "Salud y Bienestar",
  "Salud & Cuidado Personal": "Salud y Bienestar",
  "Salud y Cuidado Personal": "Salud y Bienestar",
  "Entretenimiento": "Ocio",
  "Entretenimiento & Ocio": "Ocio",
  "Entretenimiento y Ocio": "Ocio",
  "Entretenimiento, Ocio & Salidas": "Ocio",
  "Entretenimiento, Ocio y Salidas": "Ocio",
  "Entretenimiento, Ocio & Suscripciones": "Ocio",
  "Entretenimiento, Ocio y Suscripciones": "Ocio",
  "Indumentaria & Calzado": "Compras",
  "Indumentaria y Calzado": "Compras",
  "Tecnología, Electrónica & Bazar": "Compras",
  "Tecnología, Electrónica y Bazar": "Compras",
  "Tecnología, Electro & Bazar": "Compras",
  "Tecnología, Electro y Bazar": "Compras",
  "Educación & Formación": "Otros",
  "Educación y Formación": "Otros",
  "Mascotas": "Otros",
};

export const LEGACY_SUBCATEGORY_TO_NEW: Record<string, string> = {
  // Alimentación
  "Supermercado & Hipermercado": "Supermercado",
  "Supermercado y Hipermercado": "Supermercado",
  "Supermercado e Hipermercado": "Supermercado",
  "Carnicería & Granja": "Carnicería",
  "Carnicería y Granja": "Carnicería",
  "Verdulería & Frutería": "Verdulería",
  "Verdulería y Frutería": "Verdulería",
  "Panadería & Facturas": "Kiosco y Panadería",
  "Panadería y Facturas": "Kiosco y Panadería",
  "Kiosco & Almacén de barrio": "Kiosco y Panadería",
  "Kiosco y Almacén de barrio": "Kiosco y Panadería",
  "Kiosco & Almacén": "Kiosco y Panadería",
  "Kiosco y Almacén": "Kiosco y Panadería",
  "Almacén": "Kiosco y Panadería",
  "Kiosco": "Kiosco y Panadería",
  "Panadería": "Kiosco y Panadería",
  "Delivery (PedidosYa / Rappi)": "Delivery",
  "PedidosYa / Rappi": "Delivery",
  "Restaurantes, Bares & Cafeterías": "Salidas y Café",
  "Restaurantes, Bares y Cafeterías": "Salidas y Café",
  "Restaurantes y Café": "Salidas y Café",
  "Heladerías & Postres": "Salidas y Café",
  "Heladerías y Postres": "Salidas y Café",
  // Vivienda
  "Alquiler Mensual": "Alquiler",
  "Ajuste ICL / IPC": "Alquiler",
  "Depósito / Renovación de Contrato": "Alquiler",
  "Cochera Alquiler": "Cochera",
  "Expensas Cochera": "Cochera",
  "Expensas Ordinarias": "Expensas",
  "Expensas Extraordinarias": "Expensas",
  "Artículos de Limpieza del Hogar": "Mantenimiento y Limpieza",
  "Mantenimiento, Ferretería & Reparaciones": "Mantenimiento y Limpieza",
  "Mantenimiento, Ferretería y Reparaciones": "Mantenimiento y Limpieza",
  "Seguridad, Alarma & Monitoreo": "Mantenimiento y Limpieza",
  "Seguridad, Alarma y Monitoreo": "Mantenimiento y Limpieza",
  // Servicios
  "Luz / Electricidad (Edenor, Edesur, Provincial)": "Luz",
  "Luz (Edenor / Edesur / Provincial)": "Luz",
  "Luz / Electricidad": "Luz",
  "Gas Natural / Garrafa (Metrogas, Naturgy)": "Gas",
  "Gas Natural (Metrogas / Naturgy)": "Gas",
  "Gas Natural": "Gas",
  "Agua & Cloacas (AySA, Provincial)": "Agua",
  "Agua y Cloacas (AySA, Provincial)": "Agua",
  "Agua & Cloacas": "Agua",
  "Internet Fibra Óptica & Wi-Fi": "Internet",
  "Internet Fibra Óptica y Wi-Fi": "Internet",
  "Internet Wi-Fi, Fibra & Cable": "Internet",
  "Internet Wi-Fi, Fibra y Cable": "Internet",
  "Internet Fibra & TV": "Internet",
  "Telefonía Celular & Planes Móviles (Personal, Claro, Movistar)": "Celular",
  "Telefonía Celular y Planes Móviles (Personal, Claro, Movistar)": "Celular",
  "Telefonía Celular": "Celular",
  "Streaming & TV por Cable": "Streaming y Apps",
  "Streaming y TV por Cable": "Streaming y Apps",
  "Streaming": "Streaming y Apps",
  "Netflix": "Streaming y Apps",
  "Spotify": "Streaming y Apps",
  "YouTube Premium": "Streaming y Apps",
  "Disney+ / Star+": "Streaming y Apps",
  "Amazon Prime Video": "Streaming y Apps",
  "Max (HBO Max)": "Streaming y Apps",
  "Apple TV+ / iCloud": "Streaming y Apps",
  "ChatGPT Plus / OpenAI": "Streaming y Apps",
  "Paramount+": "Streaming y Apps",
  "Crunchyroll": "Streaming y Apps",
  "Mercado Libre (Meli+)": "Streaming y Apps",
  "PlayStation Plus / Xbox Game Pass": "Streaming y Apps",
  "Google One / Drive": "Streaming y Apps",
  "Otras plataformas digitales": "Streaming y Apps",
  // Transporte
  "Carga Tarjeta SUBE (Colectivo, Tren, Subte)": "SUBE",
  "Carga SUBE": "SUBE",
  "Combustible (Nafta / GNC)": "Combustible",
  "Taxi / Uber / Cabify / Didi": "Uber / Taxi",
  "Seguro del Auto / Moto": "Auto (Seguro, Patente, Service)",
  "Patente & VTV": "Auto (Seguro, Patente, Service)",
  "Patente y VTV": "Auto (Seguro, Patente, Service)",
  "Mecánico, Repuestos, Gomera & Lavadero": "Auto (Seguro, Patente, Service)",
  "Mecánico, Repuestos, Gomera y Lavadero": "Auto (Seguro, Patente, Service)",
  "Peajes & TelePase": "Auto (Seguro, Patente, Service)",
  "Peajes y TelePase": "Auto (Seguro, Patente, Service)",
  // Salud y Bienestar
  "Prepaga / Obra Social (OSDE, Swiss Medical, Galeno)": "Prepaga",
  "Prepaga / Obra Social": "Prepaga",
  "Farmacia & Medicamentos": "Farmacia",
  "Farmacia y Medicamentos": "Farmacia",
  "Peluquería, Barbería & Estética": "Peluquería y Estética",
  "Peluquería, Barbería y Estética": "Peluquería y Estética",
  "Peluquería & Estética": "Peluquería y Estética",
  "Gimnasio, Club, Pádel & Deportes": "Gimnasio",
  "Gimnasio, Club, Pádel y Deportes": "Gimnasio",
  // Ocio
  "Salidas, Cine & Teatro": "Salidas y Cine",
  "Salidas, Cine y Teatro": "Salidas y Cine",
  "Recitales, Boliches & Fiestas": "Salidas y Cine",
  "Recitales, Boliches y Fiestas": "Salidas y Cine",
  "Videojuegos & Entretenimiento Digital": "Videojuegos",
  "Videojuegos y Entretenimiento Digital": "Videojuegos",
  // Compras
  "Ropa Urbana & Casual": "Ropa y Calzado",
  "Ropa Urbana y Casual": "Ropa y Calzado",
  "Calzado, Zapatillas & Borcegos": "Ropa y Calzado",
  "Calzado, Zapatillas y Borcegos": "Ropa y Calzado",
  "Ropa Deportiva": "Ropa y Calzado",
  "Ropa Formal & de Trabajo": "Ropa y Calzado",
  "Ropa Formal y de Trabajo": "Ropa y Calzado",
  "Accesorios, Carteras & Mochilas": "Ropa y Calzado",
  "Accesorios, Carteras y Mochilas": "Ropa y Calzado",
  "Celulares, Computación & Accesorios": "Tecnología",
  "Celulares, Computación y Accesorios": "Tecnología",
  "Electrodomésticos para el Hogar": "Hogar y Bazar",
  "Muebles & Decoración": "Hogar y Bazar",
  "Muebles y Decoración": "Hogar y Bazar",
  "Bazar, Vajilla & Cocina": "Hogar y Bazar",
  "Bazar, Vajilla y Cocina": "Hogar y Bazar",
  // Otros (legacy Educación y Mascotas unified cleanly)
  "Cuotas Colegio / Jardín": "Educación",
  "Universidad & Terciario": "Educación",
  "Universidad y Terciario": "Educación",
  "Cursos, Talleres & Idiomas": "Educación",
  "Cursos, Talleres y Idiomas": "Educación",
  "Libros, Manuales & Fotocopias": "Educación",
  "Libros, Manuales y Fotocopias": "Educación",
  "Útiles Escolares & Librería": "Educación",
  "Útiles Escolares y Librería": "Educación",
  "Alimento Balanceado": "Mascotas",
  "Veterinario, Vacunas & Pipetas": "Mascotas",
  "Veterinario, Vacunas y Pipetas": "Mascotas",
  "Veterinaria & Medicamentos": "Mascotas",
  "Veterinaria y Medicamentos": "Mascotas",
  "Medicación & Estudios Mascota": "Mascotas",
  "Medicación y Estudios Mascota": "Mascotas",
  "Pet Shop, Juguetes & Accesorios": "Mascotas",
  "Pet Shop, Juguetes y Accesorios": "Mascotas",
  "Peluquería Canina & Paseador": "Mascotas",
  "Peluquería Canina y Paseador": "Mascotas",
};

const normalizeCategoryKey = (value: string): string =>
  (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' y ')
    .replace(/\s+/g, ' ')
    .trim();

const NORMALIZED_LEGACY_TO_NEW: Record<string, string> = Object.entries(
  LEGACY_CATEGORY_TO_NEW
).reduce<Record<string, string>>((acc, [legacy, target]) => {
  acc[normalizeCategoryKey(legacy)] = target;
  return acc;
}, {});

/**
 * Resolves a category name to its canonical current name if it matches a legacy
 * alias (case-, accent-, and "&"/"y"-insensitive) or a canonical key in categoryMap.
 */
export function resolveCanonicalCategory(
  category: string,
  categoryMap?: CategoryMap
): string {
  const raw = (category || '').trim();
  if (!raw) return 'Otros';
  if (raw === 'Ingresos') return raw;

  const norm = normalizeCategoryKey(raw);
  const mapped = NORMALIZED_LEGACY_TO_NEW[norm];

  // Always map known legacy aliases when they differ from their canonical target
  // and either no map context exists or the target exists / is a legacy duplicate.
  if (mapped && normalizeCategoryKey(mapped) !== norm) {
    if (!categoryMap || mapped in categoryMap || isLegacyCategoryAlias(raw, categoryMap)) {
      return mapped;
    }
  }

  if (categoryMap && raw in categoryMap) return raw;

  if (categoryMap) {
    const matchedKey = Object.keys(categoryMap).find(
      (k) => normalizeCategoryKey(k) === norm
    );
    if (matchedKey) return matchedKey;
  }

  if (mapped) return mapped;

  return raw;
}

const NORMALIZED_LEGACY_SUB_TO_NEW: Record<string, string> = Object.entries(
  LEGACY_SUBCATEGORY_TO_NEW
).reduce<Record<string, string>>((acc, [legacy, target]) => {
  acc[normalizeCategoryKey(legacy)] = target;
  return acc;
}, {});

const isCombinedVerduleriaCarniceria = (subName: string): boolean => {
  const norm = normalizeCategoryKey(subName);
  return norm === 'verduleria y carniceria' || norm === 'carniceria y verduleria';
};

/**
 * Resolves a subcategory name to its canonical current name (case-, accent-, and
 * "&"/"y"-insensitive). Splits combined "Verdulería y Carnicería" when txHint is clear,
 * maps known legacy v1/v2 default subcategories to canonical names, and leaves
 * genuinely custom user subcategories untouched.
 */
export function resolveCanonicalSubcategory(
  subcategory: string,
  category?: string,
  categoryMap?: CategoryMap,
  txHint?: string
): string {
  const raw = (subcategory || '').trim();
  if (!raw) return '';

  const norm = normalizeCategoryKey(raw);

  // Split combined Verdulería y Carnicería when a hint makes the merchant clear
  if (isCombinedVerduleriaCarniceria(raw) && txHint) {
    const hint = txHint
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (/\b(carnic|carne|asado|pollo|granja|vacio|bife|milanesa|chorizo|cerdo|achura|peceto|nalga|entrana|matambre)/.test(hint)) {
      return 'Carnicería';
    }
    if (/\b(verdul|frut|verdura|papa|tomate|cebolla|lechuga|palta|banana|manzana|naranja|limon|zanahoria)/.test(hint)) {
      return 'Verdulería';
    }
  }

  // Contextual mapping for Estacionamiento & Cocheras
  const canonicalCat = category ? resolveCanonicalCategory(category, categoryMap) : '';
  if (norm === 'estacionamiento y cocheras' || norm === 'estacionamiento y cochera' || norm === 'estacionamiento') {
    if (canonicalCat === 'Vivienda') return 'Cochera';
    return 'Auto (Seguro, Patente, Service)';
  }

  // Direct legacy alias lookup
  const mapped = NORMALIZED_LEGACY_SUB_TO_NEW[norm];
  if (mapped) return mapped;

  // Match exact normalized spelling inside target categoryMap bucket if available
  if (categoryMap && canonicalCat && Array.isArray(categoryMap[canonicalCat])) {
    const match = categoryMap[canonicalCat].find(
      (s) => typeof s === 'string' && normalizeCategoryKey(s) === norm
    );
    if (match) return match;
  }

  // Match exact normalized spelling across DEFAULT_CATEGORY_MAP canonical names
  for (const subs of Object.values(DEFAULT_CATEGORY_MAP)) {
    const match = subs.find((s) => normalizeCategoryKey(s) === norm);
    if (match) return match;
  }

  return raw;
}

export const isLegacyCategoryAlias = (
  category: string,
  categoryMap?: CategoryMap,
  extraPresentKeys?: Iterable<string>
): boolean => {
  const norm = normalizeCategoryKey(category);
  const mapped = NORMALIZED_LEGACY_TO_NEW[norm];
  if (!mapped) return false;
  const mappedNorm = normalizeCategoryKey(mapped);
  if (mappedNorm === norm) return false;

  // If no map context was provided, any known legacy alias counts as legacy.
  if (!categoryMap && !extraPresentKeys) return true;

  // If the legacy key is not in categoryMap, it is definitely a stale alias.
  if (!categoryMap || !(category in categoryMap)) return true;

  // Even when a dirty categoryMap still contains the legacy key, treat it as a
  // duplicate alias whenever its canonical target also exists in categoryMap
  // or in the budget keys being checked (e.g. "Alimentación & Bebidas" + "Alimentación").
  const hasCanonicalInMap = Object.keys(categoryMap).some(
    (k) => normalizeCategoryKey(k) === mappedNorm
  );
  if (hasCanonicalInMap) return true;

  if (extraPresentKeys) {
    for (const k of extraPresentKeys) {
      if (normalizeCategoryKey(k) === mappedNorm) return true;
    }
  }

  // Compound legacy names (with "&" / "y" / ",") are always v1 defaults.
  return /[&,]|\s+y\s+/i.test(category);
};

/**
 * Normalizes and deduplicates budget category keys against LEGACY_CATEGORY_TO_NEW.
 * When a legacy alias (e.g. "Alimentación & Bebidas" / "Alimentación y Bebidas")
 * coexists with its canonical category ("Alimentación"), the stale legacy key is
 * dropped instead of being summed on top of the canonical budget.
 */
export function sanitizeBudgetCategories(
  rawCategories?: Record<string, number>,
  rawSubcategories?: Record<string, number>,
  categoryMap?: CategoryMap
): { categories: Record<string, number>; didClean: boolean } {
  const input = rawCategories || {};
  const subsMap = rawSubcategories || {};
  const inputKeys = Object.keys(input);
  const clean: Record<string, number> = {};
  let didClean = false;

  const hasSubBudget = (cat: string): boolean => {
    const subs = categoryMap?.[cat] || [];
    return subs.some((s) => (Number(subsMap[s]) || 0) > 0);
  };

  // Pass 1: Keep canonical and non-legacy custom category keys.
  const normToCanonical = new Map<string, string>();
  Object.keys(categoryMap || {}).forEach((cat) => {
    if (!isLegacyCategoryAlias(cat, categoryMap, inputKeys)) {
      normToCanonical.set(normalizeCategoryKey(cat), cat);
    }
  });

  Object.entries(input).forEach(([cat, val]) => {
    if (cat === 'Ingresos') {
      didClean = true;
      return;
    }
    if (isLegacyCategoryAlias(cat, categoryMap, inputKeys)) {
      didClean = true;
      return;
    }
    const norm = normalizeCategoryKey(cat);
    const canonical = normToCanonical.get(norm) || cat;
    const num = Number(val) || 0;
    if (canonical !== cat) {
      didClean = true;
      // Avoid double-counting case/accent duplicates; prefer the positive/larger value.
      if (!(canonical in clean) || num > (Number(clean[canonical]) || 0)) {
        clean[canonical] = num;
      }
      return;
    }
    clean[cat] = num;
  });

  // Pass 2: Track canonical targets that already have a configured budget.
  const targetsWithCanonicalBudget = new Set<string>();
  Object.entries(clean).forEach(([cat, val]) => {
    if ((Number(val) || 0) > 0 || hasSubBudget(cat)) {
      targetsWithCanonicalBudget.add(cat);
    }
  });
  Object.keys(categoryMap || {}).forEach((cat) => {
    if (hasSubBudget(cat)) {
      targetsWithCanonicalBudget.add(cat);
    }
  });

  // Migrate legacy alias keys ONLY when their canonical target has no budget yet.
  // First deduplicate same-normalized aliases (e.g. "&" vs "y") using max,
  // then sum genuinely distinct legacy categories (e.g. Alquiler + Expensas -> Vivienda).
  const legacyByNorm: Record<string, { targetCat: string; amount: number }> = {};
  Object.entries(input).forEach(([cat, val]) => {
    if (!isLegacyCategoryAlias(cat, categoryMap)) return;
    const num = Number(val) || 0;
    if (num <= 0) return;

    const norm = normalizeCategoryKey(cat);
    const targetCat = NORMALIZED_LEGACY_TO_NEW[norm];
    if (!targetCat || targetsWithCanonicalBudget.has(targetCat)) {
      return;
    }
    if (!legacyByNorm[norm] || num > legacyByNorm[norm].amount) {
      legacyByNorm[norm] = { targetCat, amount: num };
    }
  });

  const legacyAccum: Record<string, number> = {};
  Object.values(legacyByNorm).forEach(({ targetCat, amount }) => {
    legacyAccum[targetCat] = (legacyAccum[targetCat] || 0) + amount;
  });

  Object.entries(legacyAccum).forEach(([targetCat, sum]) => {
    clean[targetCat] = sum;
  });

  return { categories: clean, didClean };
}

/**
 * Single source of truth for effective category budgets:
 * - Deduplicates legacy alias keys so budgets are never double-counted
 * - Applies max(category limit, sum of subcategory limits) per category
 * - Excludes "Ingresos"
 */
export function computeEffectiveCategoryBudgets(
  budgets?: Budgets,
  categoryMap?: CategoryMap
): Record<string, number> {
  const { categories: cleanCats } = sanitizeBudgetCategories(
    budgets?.categories,
    budgets?.subcategories,
    categoryMap
  );
  const rawSubs = budgets?.subcategories || {};
  const result: Record<string, number> = {};

  const allCats = new Set<string>([
    ...Object.keys(categoryMap || {}),
    ...Object.keys(cleanCats),
  ]);

  allCats.forEach((cat) => {
    if (cat === 'Ingresos') return;
    const subs = categoryMap?.[cat] || [];
    const subSum = subs.reduce((acc, s) => acc + (Number(rawSubs[s]) || 0), 0);
    const rawCatLimit = Number(cleanCats[cat]) || 0;
    const effective = Math.max(rawCatLimit, subSum);
    if (effective > 0) {
      result[cat] = effective;
    }
  });

  return result;
}

/**
 * Migrates a legacy 13-category map to the simplified 8-category base catalog,
 * unifies legacy subcategory names, splits combined "Verdulería y Carnicería",
 * preserves any user-created custom categories & subcategories, deduplicates budgets,
 * and normalizes key order deterministically.
 */
export function migrateLegacyCategoryData(
  currentMap: CategoryMap,
  currentBudgets?: Budgets
): { categoryMap: CategoryMap; budgets?: Budgets; didMigrate: boolean } {
  const keys = Object.keys(currentMap || {});
  const hasLegacyMap = keys.some((k) => isLegacyCategoryAlias(k));

  let didUnifySub = false;
  const workingMap: CategoryMap = {};

  if (hasLegacyMap) {
    (Object.entries(DEFAULT_CATEGORY_MAP) as [string, string[]][]).forEach(([cat, subs]) => {
      const existingSubs = Array.isArray(currentMap[cat]) ? currentMap[cat] : [];
      workingMap[cat] = existingSubs.length > 0 ? Array.from(new Set([...subs, ...existingSubs])) : [...subs];
    });

    // Preserve custom user categories that are not part of the legacy defaults
    keys.forEach((k) => {
      if (!(k in LEGACY_CATEGORY_TO_NEW) && !isLegacyCategoryAlias(k) && !(k in workingMap)) {
        workingMap[k] = Array.isArray(currentMap[k]) && currentMap[k].length > 0 ? [...currentMap[k]] : ['General'];
      }
    });
  } else {
    keys.forEach((k) => {
      workingMap[k] = Array.isArray(currentMap[k]) ? [...currentMap[k]] : ['General'];
    });
  }

  // Split "Verdulería y Carnicería", unify legacy subcategory aliases, and deduplicate
  // while keeping canonical DEFAULT_CATEGORY_MAP order first.
  Object.keys(workingMap).forEach((cat) => {
    const subs = workingMap[cat];
    if (!Array.isArray(subs)) return;

    const expanded: string[] = [];
    const seenNorm = new Set<string>();
    const addUnique = (name: string) => {
      const trimmed = (name || '').trim();
      if (!trimmed) return;
      const n = normalizeCategoryKey(trimmed);
      if (seenNorm.has(n)) {
        didUnifySub = true;
        return;
      }
      seenNorm.add(n);
      expanded.push(trimmed);
    };

    subs.forEach((sub) => {
      if (typeof sub !== 'string') return;
      if (isCombinedVerduleriaCarniceria(sub)) {
        didUnifySub = true;
        addUnique('Verdulería');
        addUnique('Carnicería');
        return;
      }
      const canonicalSub = resolveCanonicalSubcategory(sub, cat);
      if (canonicalSub !== sub) {
        didUnifySub = true;
      }
      addUnique(canonicalSub);
    });

    const canonicalOrder = DEFAULT_CATEGORY_MAP[cat];
    if (canonicalOrder) {
      const orderIdx = new Map<string, number>();
      canonicalOrder.forEach((name, idx) => orderIdx.set(normalizeCategoryKey(name), idx));
      expanded.sort((a, b) => {
        const na = normalizeCategoryKey(a);
        const nb = normalizeCategoryKey(b);
        const ia = orderIdx.has(na) ? orderIdx.get(na)! : 1000;
        const ib = orderIdx.has(nb) ? orderIdx.get(nb)! : 1000;
        if (ia !== ib) return ia - ib;
        return 0;
      });
    }

    if (expanded.length !== subs.length || expanded.some((s, i) => s !== subs[i])) {
      didUnifySub = true;
    }
    workingMap[cat] = expanded;
  });

  // Always return map keys in deterministic order so lists don't jump after sync
  const nextMap: CategoryMap = {};
  sortCategoryNames(Object.keys(workingMap)).forEach((k) => {
    nextMap[k] = workingMap[k];
  });

  let nextBudgets = currentBudgets;
  let didCleanBudgets = false;
  let didUnifySubBudget = false;
  if (currentBudgets) {
    const rawSubs: Record<string, number> = { ...(currentBudgets.subcategories || {}) };
    const nextSubs: Record<string, number> = {};

    Object.entries(rawSubs).forEach(([subKey, rawVal]) => {
      const val = Number(rawVal) || 0;
      if (isCombinedVerduleriaCarniceria(subKey)) {
        if (val > 0) {
          const half = Math.round(val / 2);
          if (!(Number(nextSubs['Verdulería']) > 0)) nextSubs['Verdulería'] = half;
          if (!(Number(nextSubs['Carnicería']) > 0)) nextSubs['Carnicería'] = val - half;
        }
        didUnifySubBudget = true;
        return;
      }

      const canonicalSub = resolveCanonicalSubcategory(subKey, undefined, nextMap);
      if (canonicalSub !== subKey) {
        didUnifySubBudget = true;
      }
      if (!(canonicalSub in nextSubs) || val > (Number(nextSubs[canonicalSub]) || 0)) {
        nextSubs[canonicalSub] = val;
      }
    });

    const sanitized = sanitizeBudgetCategories(
      currentBudgets.categories,
      nextSubs,
      nextMap
    );
    didCleanBudgets = sanitized.didClean;
    if (didCleanBudgets || hasLegacyMap || didUnifySubBudget) {
      nextBudgets = {
        ...currentBudgets,
        categories: sanitized.categories,
        subcategories: nextSubs,
        updatedAt: Date.now(),
      };
    }
  }

  const didMigrate = hasLegacyMap || didUnifySub || didCleanBudgets || didUnifySubBudget;
  return { categoryMap: nextMap, budgets: nextBudgets, didMigrate };
}

/**
 * Unifies legacy category names on user transactions (e.g. "Salud" -> "Salud y Bienestar",
 * "Alimentación & Bebidas" -> "Alimentación", "Alquiler"/"Expensas" -> "Vivienda", etc.)
 * while preserving original intent in subcategoria where appropriate and splitting
 * combined "Verdulería y Carnicería" subcategories when the concept/description is clear.
 */
export function migrateTransactionsCategories(
  transactions: Transaction[],
  categoryMap?: CategoryMap
): { transactions: Transaction[]; didMigrate: boolean } {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return { transactions: [], didMigrate: false };
  }

  let didMigrate = false;
  const nextTransactions = transactions.map((tx) => {
    if (!tx) return tx;
    if (tx.tipoTransaccion === 'ingreso' || tx.categoria === 'Ingresos') return tx;

    const rawCat = (tx.categoria || '').trim();
    const normCat = normalizeCategoryKey(rawCat);
    const canonicalCat = rawCat ? resolveCanonicalCategory(rawCat, categoryMap) : 'Otros';

    let nextSub = tx.subcategoria;
    const rawSubTrim = (tx.subcategoria || '').trim();
    const isEmptyOrGeneral = !rawSubTrim || rawSubTrim.toLowerCase() === 'general';

    if (canonicalCat !== rawCat) {
      if (isEmptyOrGeneral) {
        if (normCat === 'alquiler') nextSub = 'Alquiler';
        else if (normCat === 'expensas') nextSub = 'Expensas';
        else if (normCat === 'mascotas') nextSub = 'Mascotas';
        else if (normCat === 'suscripciones' || normCat === 'suscripciones y plataformas') {
          nextSub = 'Streaming y Apps';
        }
      }
    }

    if (rawSubTrim) {
      const hint = `${tx.concepto || ''} ${tx.descripcion || ''}`;
      const unifiedSub = resolveCanonicalSubcategory(nextSub || rawSubTrim, canonicalCat, categoryMap, hint);
      if (unifiedSub && unifiedSub !== nextSub) {
        nextSub = unifiedSub;
      }
    }

    if (canonicalCat !== tx.categoria || nextSub !== tx.subcategoria) {
      didMigrate = true;
      return {
        ...tx,
        categoria: canonicalCat,
        ...(nextSub !== undefined ? { subcategoria: nextSub } : {}),
      };
    }
    return tx;
  });

  return { transactions: nextTransactions, didMigrate };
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
    "Verdulería": 55000,
    "Carnicería": 55000,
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
    subcategoria: "Carnicería",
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
    subcategoria: "Verdulería",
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

