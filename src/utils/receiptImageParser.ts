import { createWorker } from 'tesseract.js';
import { CategoryMap, PaymentMethod } from '../types';
import { getLearnedPreferences } from './learnedPreferences';
import { parseReceiptFromOcrText } from './argentineReceiptOcrParser';

export interface ParsedReceiptImageData {
  concepto: string;
  descripcion: string;
  monto: number;
  moneda: 'ARS' | 'USD';
  tipoOperacion: 'gasto' | 'ingreso';
  categoria: string;
  subcategoria: string;
  fecha: string;
  hora?: string;
  metodoPago: PaymentMethod;
  tarjetaNombre?: string;
  esCuotas: boolean;
  cuotasTotal: number;
  cuotaActual: number;
  montoCuota?: number;
  numeroOperacion?: string;
  cashbackInfo?: string;
  textoDetectado?: string;
}

export interface CompressedReceiptImages {
  analysisDataUrl: string;
  analysisMimeType: string;
  thumbnailDataUrl: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo de imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });
}

function resizeDataUrl(
  rawDataUrl: string,
  maxDimension: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width || 1;
      let height = img.height || 1;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.max(1, Math.round((height * maxDimension) / width));
          width = maxDimension;
        } else {
          width = Math.max(1, Math.round((width * maxDimension) / height));
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('El formato de imagen no es compatible. Probá con JPG, PNG o WEBP.'));
    img.src = rawDataUrl;
  });
}

export async function compressImageForAnalysis(file: File): Promise<CompressedReceiptImages> {
  if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic|heif|gif)$/i.test(file.name)) {
    throw new Error('Seleccioná un archivo de imagen válido (JPG, PNG o WEBP).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  try {
    const [analysisDataUrl, thumbnailDataUrl] = await Promise.all([
      resizeDataUrl(rawDataUrl, 1500, 0.88),
      resizeDataUrl(rawDataUrl, 720, 0.72),
    ]);
    return {
      analysisDataUrl,
      analysisMimeType: 'image/jpeg',
      thumbnailDataUrl,
    };
  } catch (err) {
    if (file.size <= 4 * 1024 * 1024 && rawDataUrl.startsWith('data:image/')) {
      return {
        analysisDataUrl: rawDataUrl,
        analysisMimeType: file.type || 'image/jpeg',
        thumbnailDataUrl: rawDataUrl,
      };
    }
    throw err;
  }
}

let browserOcrWorkerPromise: Promise<any> | null = null;

async function resetBrowserOcrWorker() {
  const current = browserOcrWorkerPromise;
  browserOcrWorkerPromise = null;
  if (current) {
    try {
      const worker = await current;
      await worker?.terminate?.();
    } catch {}
  }
}

async function getBrowserOcrWorker() {
  if (!browserOcrWorkerPromise) {
    const localLangPath = `${window.location.origin}/tessdata`;
    browserOcrWorkerPromise = createWorker('spa', 1, {
      langPath: localLangPath,
      errorHandler: (err) => {
        console.warn('[Browser OCR Error]', err);
      },
    }).catch(async () => {
      // Fallback to default jsdelivr langPath if local /tessdata fails
      return createWorker('spa', 1, {
        errorHandler: (err) => {
          console.warn('[Browser OCR Fallback Error]', err);
        },
      });
    }).catch((err) => {
      browserOcrWorkerPromise = null;
      throw err;
    });
  }
  return browserOcrWorkerPromise;
}

async function runBrowserReceiptOcr(params: {
  imageDataUrl: string;
  categoryMap: CategoryMap;
}): Promise<ParsedReceiptImageData> {
  const { imageDataUrl, categoryMap } = params;
  const availableCategories = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');
  const learnedPreferences = getLearnedPreferences();

  let worker: any;
  try {
    worker = await getBrowserOcrWorker();
    await worker.setParameters({ tessedit_pageseg_mode: '3' });
    const resPrimary: any = await worker.recognize(imageDataUrl);
    const primaryText = resPrimary?.data?.text || '';

    const hasMonthToken = /\b\d{1,2}\s*\/\s*(?:ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic|\d{1,2})\b/i.test(primaryText);
    const hasAmountToken = /\$\s*\d|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+,\d{2}/.test(primaryText);
    let secondaryText = '';
    if (!hasMonthToken || !hasAmountToken) {
      await worker.setParameters({ tessedit_pageseg_mode: '6' });
      const resSecondary: any = await worker.recognize(imageDataUrl);
      secondaryText = resSecondary?.data?.text || '';
    }

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const parsed = parseReceiptFromOcrText({
      primaryText,
      secondaryText,
      catKeys: availableCategories,
      safeCatMap: categoryMap,
      learnedPreferences: Array.isArray(learnedPreferences) ? learnedPreferences : [],
      todayStr,
      currentYear: now.getFullYear(),
    });

    if (parsed.monto <= 0) {
      throw new Error('No pudimos detectar el importe en la imagen. Probá recortando más cerca el comprobante o completalo manualmente.');
    }

    return parsed;
  } catch (err) {
    await resetBrowserOcrWorker();
    throw err;
  }
}

export async function analyzeReceiptImage(params: {
  imageDataUrl: string;
  mimeType: string;
  categoryMap: CategoryMap;
}): Promise<ParsedReceiptImageData> {
  const { imageDataUrl, mimeType, categoryMap } = params;
  const availableCategories = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');
  const learnedPreferences = getLearnedPreferences();

  let serverErrorMessage: string | null = null;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 22000);
    try {
      const response = await fetch('/api/gemini/parse-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageDataUrl,
          mimeType,
          availableCategories,
          categoryMap,
          learnedPreferences,
        }),
      });

      const rawBody = await response.text().catch(() => '');
      let json: any = null;
      try {
        json = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        json = null;
      }

      if (response.ok && json?.success && json?.data && Number(json.data.monto) > 0) {
        return json.data as ParsedReceiptImageData;
      }

      serverErrorMessage =
        json?.error ||
        (response.status === 413
          ? 'La imagen es demasiado pesada para enviarla. Probá con una captura más liviana.'
          : `No pudimos leer los datos de la imagen (HTTP ${response.status || 'red'}).`);
    } finally {
      window.clearTimeout(timer);
    }
  } catch (networkOrAbortErr: any) {
    serverErrorMessage = networkOrAbortErr?.message || 'Error de conexión con el servidor.';
  }

  // Automatic local browser OCR fallback so server 500/timeouts never block the user
  try {
    return await runBrowserReceiptOcr({ imageDataUrl, categoryMap });
  } catch (browserOcrErr: any) {
    throw new Error(
      browserOcrErr?.message ||
        serverErrorMessage ||
        'No pudimos leer los datos de la imagen. Probá con una captura más nítida o completalo manualmente.'
    );
  }
}
