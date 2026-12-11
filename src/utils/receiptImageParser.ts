import { CategoryMap, PaymentMethod } from '../types';
import { getLearnedPreferences } from './learnedPreferences';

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
      resizeDataUrl(rawDataUrl, 1150, 0.85),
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

export async function analyzeReceiptImage(params: {
  imageDataUrl: string;
  mimeType: string;
  categoryMap: CategoryMap;
}): Promise<ParsedReceiptImageData> {
  const { imageDataUrl, mimeType, categoryMap } = params;
  const availableCategories = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');
  const learnedPreferences = getLearnedPreferences();

  const response = await fetch('/api/gemini/parse-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

  if (!response.ok || !json?.success || !json?.data) {
    throw new Error(
      json?.error ||
        (response.status === 413
          ? 'La imagen es demasiado pesada para enviarla. Probá con una captura más liviana.'
          : `No pudimos leer los datos de la imagen (HTTP ${response.status || 'red'}). Probá con una captura más nítida.`)
    );
  }

  return json.data as ParsedReceiptImageData;
}
