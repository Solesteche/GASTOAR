import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  CreditCard,
  Gift,
  ImagePlus,
  Loader2,
  Mic,
  RefreshCw,
  Sparkles,
  Upload,
  User,
  Users,
  Wallet,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  CategoryMap,
  CoupleProfile,
  ExpenseMode,
  PaymentMethod,
  SplitType,
  Transaction,
  WalletAccount,
} from '../types';
import { analyzeReceiptImage, compressImageForAnalysis, ParsedReceiptImageData } from '../utils/receiptImageParser';
import { recordLearnedPreference } from '../utils/learnedPreferences';
import { BankCardSelect } from './BankCardSelect';

interface ReceiptImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaction: (tx: Partial<Transaction>) => void;
  categoryMap: CategoryMap;
  profile: CoupleProfile;
  wallets?: WalletAccount[];
  activeMode?: ExpenseMode;
  onShowToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  onOpenVoiceModal?: () => void;
}

interface ReceiptDraft {
  id: string;
  fileName: string;
  previewUrl: string;
  thumbnailUrl: string;
  analysisDataUrl: string;
  analysisMimeType: string;
  status: 'analyzing' | 'ready' | 'error' | 'saved';
  errorMsg?: string;
  // Editable fields
  tipoTransaccion: 'gasto' | 'ingreso';
  tipo: 'individual' | 'pareja';
  pagadoPor: 'user1' | 'user2';
  splitType: SplitType;
  user1Percent: number;
  user2Percent: number;
  concepto: string;
  descripcion: string;
  monto: string;
  moneda: 'ARS' | 'USD';
  categoria: string;
  subcategoria: string;
  fecha: string;
  hora: string;
  metodoPago: PaymentMethod;
  tarjetaNombre: string;
  esCuotas: boolean;
  cuotasTotal: number;
  cuotaActual: number;
  walletId: string;
  cashbackInfo?: string;
  numeroOperacion?: string;
  textoDetectado?: string;
}

const COMMON_INSTALLMENTS = [2, 3, 6, 9, 12, 18, 24];

export const ReceiptImageModal: React.FC<ReceiptImageModalProps> = ({
  isOpen,
  onClose,
  onAddTransaction,
  categoryMap,
  profile,
  wallets = [],
  activeMode = 'individual',
  onShowToast,
  onOpenVoiceModal,
}) => {
  const defaultScope: 'individual' | 'pareja' = activeMode === 'pareja' ? 'pareja' : 'individual';
  const defaultPayer: 'user1' | 'user2' = profile.currentUser || 'user1';
  const defaultExpenseCat = Object.keys(categoryMap).find((c) => c !== 'Ingresos') || 'Alimentación & Bebidas';

  const [drafts, setDrafts] = useState<ReceiptDraft[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const user1DisplayName = (profile.user1Name || 'Titular 1').trim() || 'Titular 1';
  const rawUser2Name = (profile.user2Name || 'Pareja').trim() || 'Pareja';
  const isPlaceholderPartner =
    rawUser2Name.toLowerCase() === user1DisplayName.toLowerCase() ||
    ['fondo ahorro', 'cuenta compartida', 'titular 2', 'usuario 2'].includes(rawUser2Name.toLowerCase());
  const user2DisplayName = isPlaceholderPartner ? 'Pareja' : rawUser2Name;

  useEffect(() => {
    if (!isOpen) {
      setDrafts([]);
      setSelectedId(null);
      setIsDragging(false);
      setIsZoomOpen(false);
    }
  }, [isOpen]);

  const applyParsedToDraft = (
    draftId: string,
    parsed: ParsedReceiptImageData
  ) => {
    const isIncome = parsed.tipoOperacion === 'ingreso';
    const validCat = isIncome
      ? 'Ingresos'
      : (parsed.categoria && parsed.categoria !== 'Ingresos' && categoryMap[parsed.categoria]
          ? parsed.categoria
          : defaultExpenseCat);
    const validSub = isIncome
      ? (parsed.subcategoria || 'Varios')
      : (categoryMap[validCat]?.includes(parsed.subcategoria)
          ? parsed.subcategoria
          : (categoryMap[validCat]?.[0] || 'General'));

    const hasInstallments = !isIncome && Boolean(parsed.esCuotas) && (parsed.cuotasTotal || 1) > 1;
    const method: PaymentMethod = hasInstallments
      ? 'Crédito'
      : (parsed.metodoPago || (isIncome ? 'Transferencia' : 'Débito'));

    setDrafts((prev) =>
      prev.map((d) =>
        d.id === draftId
          ? {
              ...d,
              status: 'ready',
              errorMsg: undefined,
              tipoTransaccion: isIncome ? 'ingreso' : 'gasto',
              concepto: parsed.concepto || d.concepto || 'Comprobante',
              descripcion: parsed.descripcion || '',
              monto: parsed.monto ? String(parsed.monto) : '',
              moneda: parsed.moneda === 'USD' ? 'USD' : 'ARS',
              categoria: validCat,
              subcategoria: validSub,
              fecha: parsed.fecha || new Date().toISOString().split('T')[0],
              hora: parsed.hora || '',
              metodoPago: method,
              tarjetaNombre: parsed.tarjetaNombre || (method === 'Crédito' ? 'Visa' : ''),
              esCuotas: hasInstallments,
              cuotasTotal: hasInstallments ? Math.max(2, parsed.cuotasTotal || 2) : 3,
              cuotaActual: hasInstallments ? Math.max(1, parsed.cuotaActual || 1) : 1,
              cashbackInfo: parsed.cashbackInfo,
              numeroOperacion: parsed.numeroOperacion,
              textoDetectado: parsed.textoDetectado,
            }
          : d
      )
    );
  };

  const processFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name)
    );
    if (list.length === 0) {
      onShowToast('Seleccioná una imagen válida (JPG, PNG o WEBP).', 'error');
      return;
    }

    const newItems: ReceiptDraft[] = [];

    for (const file of list.slice(0, 6)) {
      const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      try {
        const compressed = await compressImageForAnalysis(file);
        newItems.push({
          id,
          fileName: file.name || 'comprobante.jpg',
          previewUrl: compressed.analysisDataUrl,
          thumbnailUrl: compressed.thumbnailDataUrl,
          analysisDataUrl: compressed.analysisDataUrl,
          analysisMimeType: compressed.analysisMimeType,
          status: 'analyzing',
          tipoTransaccion: 'gasto',
          tipo: defaultScope,
          pagadoPor: defaultPayer,
          splitType: profile.defaultSplit || '50_50',
          user1Percent: 50,
          user2Percent: 50,
          concepto: '',
          descripcion: '',
          monto: '',
          moneda: profile.currency === 'USD' ? 'USD' : 'ARS',
          categoria: defaultExpenseCat,
          subcategoria: categoryMap[defaultExpenseCat]?.[0] || 'General',
          fecha: new Date().toISOString().split('T')[0],
          hora: '',
          metodoPago: 'Débito',
          tarjetaNombre: '',
          esCuotas: false,
          cuotasTotal: 3,
          cuotaActual: 1,
          walletId: '',
        });
      } catch (err: any) {
        onShowToast(err?.message || `No pudimos abrir ${file.name}`, 'error');
      }
    }

    if (newItems.length === 0) return;

    setDrafts((prev) => [...prev, ...newItems]);
    setSelectedId((prev) => prev || newItems[0].id);

    for (const item of newItems) {
      try {
        const parsed = await analyzeReceiptImage({
          imageDataUrl: item.analysisDataUrl,
          mimeType: item.analysisMimeType,
          categoryMap,
        });
        applyParsedToDraft(item.id, parsed);
      } catch (err: any) {
        setDrafts((prev) =>
          prev.map((d) =>
            d.id === item.id
              ? {
                  ...d,
                  status: 'error',
                  errorMsg: err?.message || 'No se pudo analizar la imagen.',
                }
              : d
          )
        );
      }
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedImages: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) pastedImages.push(f);
        }
      }
      if (pastedImages.length > 0) {
        e.preventDefault();
        processFiles(pastedImages);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  if (!isOpen) return null;

  const activeDraft = drafts.find((d) => d.id === selectedId) || drafts[0] || null;
  const pendingReadyDrafts = drafts.filter((d) => d.status === 'ready');

  const updateActiveDraft = (patch: Partial<ReceiptDraft>) => {
    if (!activeDraft) return;
    setDrafts((prev) => prev.map((d) => (d.id === activeDraft.id ? { ...d, ...patch } : d)));
  };

  const handleRetryDraft = async (draft: ReceiptDraft) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === draft.id ? { ...d, status: 'analyzing', errorMsg: undefined } : d))
    );
    try {
      const parsed = await analyzeReceiptImage({
        imageDataUrl: draft.analysisDataUrl,
        mimeType: draft.analysisMimeType,
        categoryMap,
      });
      applyParsedToDraft(draft.id, parsed);
    } catch (err: any) {
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === draft.id
            ? { ...d, status: 'error', errorMsg: err?.message || 'Error al reintentar lectura.' }
            : d
        )
      );
    }
  };

  const handleRemoveDraft = (draftId: string) => {
    setDrafts((prev) => {
      const remaining = prev.filter((d) => d.id !== draftId);
      if (selectedId === draftId) {
        setSelectedId(remaining[0]?.id || null);
      }
      return remaining;
    });
  };

  const buildTransactionFromDraft = (draft: ReceiptDraft): Partial<Transaction> | null => {
    const numericAmount = parseFloat(draft.monto);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      onShowToast('Ingresá un monto válido mayor a $0 antes de guardar.', 'error');
      return null;
    }
    const cleanConcept = draft.concepto.trim();
    if (!cleanConcept) {
      onShowToast('Ingresá el comercio o concepto del comprobante.', 'error');
      return null;
    }

    const isIncome = draft.tipoTransaccion === 'ingreso';
    const safeCategory = isIncome
      ? 'Ingresos'
      : (draft.categoria && draft.categoria !== 'Ingresos' && categoryMap[draft.categoria]
          ? draft.categoria
          : defaultExpenseCat);
    const safeSubcategory = isIncome
      ? (draft.subcategoria || 'Varios')
      : (categoryMap[safeCategory]?.includes(draft.subcategoria)
          ? draft.subcategoria
          : (categoryMap[safeCategory]?.[0] || 'General'));

    const isInstallmentActive = !isIncome && draft.esCuotas && draft.cuotasTotal > 1;
    const finalMethod: PaymentMethod = isInstallmentActive ? 'Crédito' : draft.metodoPago;
    const isShared = draft.tipo === 'pareja';

    if (!isIncome) {
      recordLearnedPreference(
        cleanConcept,
        safeCategory,
        safeSubcategory,
        finalMethod,
        'auto_learned'
      );
    }

    const nextMonthPay = new Date(draft.fecha || new Date().toISOString().split('T')[0]);
    nextMonthPay.setMonth(nextMonthPay.getMonth() + 1);
    nextMonthPay.setDate(10);
    const firstPayStr = nextMonthPay.toISOString().split('T')[0];

    return {
      concepto: cleanConcept,
      descripcion: draft.descripcion.trim(),
      monto: numericAmount,
      moneda: draft.moneda || profile.currency || 'ARS',
      categoria: safeCategory,
      subcategoria: safeSubcategory,
      fecha: draft.fecha || new Date().toISOString().split('T')[0],
      hora: draft.hora || undefined,
      tipo: draft.tipo,
      tipoTransaccion: isIncome ? 'ingreso' : 'gasto',
      pagadoPor: draft.pagadoPor,
      splitType: !isIncome && isShared ? draft.splitType : undefined,
      user1Percent: !isIncome && isShared && draft.splitType === 'custom_percent' ? draft.user1Percent : undefined,
      user2Percent: !isIncome && isShared && draft.splitType === 'custom_percent' ? draft.user2Percent : undefined,
      metodoPago: finalMethod,
      tarjetaNombre: finalMethod === 'Crédito' ? (draft.tarjetaNombre.trim() || 'Visa') : undefined,
      esCuotas: isInstallmentActive,
      cuotasTotal: isInstallmentActive ? draft.cuotasTotal : undefined,
      cuotaActual: isInstallmentActive ? draft.cuotaActual : undefined,
      montoCuota: isInstallmentActive ? Number((numericAmount / draft.cuotasTotal).toFixed(2)) : undefined,
      primerMesCuota: isInstallmentActive ? firstPayStr.substring(0, 7) : undefined,
      fechaPrimerPago: isInstallmentActive ? firstPayStr : undefined,
      walletId: finalMethod === 'Crédito' ? undefined : (draft.walletId || undefined),
      comprobanteUrl: draft.thumbnailUrl || undefined,
      inputMethod: 'image',
    };
  };

  const handleSaveCurrent = () => {
    if (!activeDraft) return;
    const txPayload = buildTransactionFromDraft(activeDraft);
    if (!txPayload) return;

    onAddTransaction(txPayload);

    const remainingReady = drafts.filter(
      (d) => d.id !== activeDraft.id && d.status !== 'saved'
    );

    if (remainingReady.length === 0) {
      onClose();
    } else {
      setDrafts((prev) =>
        prev.map((d) => (d.id === activeDraft.id ? { ...d, status: 'saved' } : d))
      );
      setSelectedId(remainingReady[0].id);
    }
  };

  const handleSaveAllReady = () => {
    let savedCount = 0;
    for (const draft of pendingReadyDrafts) {
      const txPayload = buildTransactionFromDraft(draft);
      if (txPayload) {
        onAddTransaction(txPayload);
        savedCount++;
      }
    }
    if (savedCount > 0) {
      onShowToast(
        savedCount === 1
          ? 'Comprobante registrado con éxito'
          : `Se registraron ${savedCount} comprobantes con éxito`,
        'success'
      );
      onClose();
    }
  };

  const expenseCategories = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col my-auto max-h-[93vh] animate-in fade-in zoom-in-95 duration-200 border border-purple-100">

        {/* Hidden Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            if (e.target.files?.length) processFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            if (e.target.files?.length) processFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#2E0854] via-[#4A0E78] to-[#7928CA] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base tracking-tight truncate">
                  Registrar Gasto por Imagen
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                  IA
                </span>
              </div>
              <p className="text-[11px] text-purple-100 truncate">
                Tickets, capturas de Mercado Pago, MODO, Galicia, VEP y homebanking
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar lector de imágenes"
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">

          {/* Empty / Upload Dropzone */}
          {drafts.length === 0 ? (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    processFiles(e.dataTransfer.files);
                  }
                }}
                className={`rounded-3xl border-2 border-dashed p-6 sm:p-8 text-center transition-all ${
                  isDragging
                    ? 'border-[#6936F5] bg-purple-50/80'
                    : 'border-purple-200 bg-slate-50/70 hover:bg-purple-50/40'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-purple-100 text-[#6936F5] flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <ImagePlus className="w-7 h-7" />
                </div>
                <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Subí o sacá una foto al comprobante
                </h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Detectamos automáticamente el importe, comercio, tarjeta, cuotas, fecha y promo de reintegro sin confundir números de operación ni CUIT.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5 max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#6936F5] hover:bg-[#5828d8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.98]"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Elegir imagen / captura</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-purple-50 text-[#2E0854] border border-purple-200 font-bold text-xs flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
                  >
                    <Camera className="w-4 h-4 text-[#6936F5] shrink-0" />
                    <span>Sacar foto con cámara</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 mt-3">
                  Podés subir hasta 6 imágenes juntas o pegar una captura con Ctrl+V
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-left">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs font-bold text-slate-800">Mercado Pago / MODO</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Lee comercios, tarjetas y separa el total real de promos como reintegros.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs font-bold text-slate-800">VEP / Facturas / AFIP</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Extrae el total pagado y la obligación (Monotributo, servicios) sin tomar el CUIT.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <p className="text-xs font-bold text-slate-800">Tickets de compra</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Guarda la foto comprimida en el movimiento para futuras consultas.
                  </p>
                </div>
              </div>

              {onOpenVoiceModal && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVoiceModal();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-900 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>¿Preferís dictarlo por voz? Abrir registro por audio</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">

              {/* Multi-receipt selector strip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {drafts.map((draft, idx) => {
                  const isSelected = activeDraft?.id === draft.id;
                  return (
                    <div
                      key={draft.id}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-purple-50 border-[#6936F5] text-[#2E0854] font-bold shadow-2xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                      onClick={() => setSelectedId(draft.id)}
                    >
                      <img
                        src={draft.thumbnailUrl}
                        alt={draft.fileName}
                        className="w-6 h-6 rounded-md object-cover border border-slate-200 shrink-0"
                      />
                      <span className="max-w-[110px] truncate">
                        {draft.status === 'analyzing'
                          ? `Leyendo #${idx + 1}...`
                          : draft.status === 'saved'
                          ? `✓ ${draft.concepto || `#${idx + 1}`}`
                          : draft.concepto || `Comprobante #${idx + 1}`}
                      </span>
                      {draft.status === 'analyzing' && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6936F5]" />
                      )}
                      {draft.status === 'error' && (
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                      )}
                      {draft.status === 'saved' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveDraft(draft.id);
                        }}
                        aria-label="Quitar imagen"
                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}

                {drafts.length < 6 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl border border-dashed border-purple-300 text-xs font-bold text-[#6936F5] hover:bg-purple-50 flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Agregar otra</span>
                  </button>
                )}
              </div>

              {/* Active Draft View */}
              {activeDraft && (
                <>
                  {activeDraft.status === 'analyzing' ? (
                    <div className="p-6 rounded-2xl bg-purple-50/60 border border-purple-200 flex flex-col sm:flex-row items-center gap-4">
                      <img
                        src={activeDraft.previewUrl}
                        alt="Analizando comprobante"
                        className="w-24 h-24 rounded-2xl object-cover border border-purple-200 shrink-0 shadow-xs"
                      />
                      <div className="text-center sm:text-left space-y-1.5">
                        <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#2E0854]">
                          <Loader2 className="w-4 h-4 animate-spin text-[#6936F5]" />
                          <span>Leyendo comprobante con IA...</span>
                        </div>
                        <p className="text-xs text-slate-600">
                          Extrayendo importe total, comercio, medio de pago, cuotas y fecha de {activeDraft.fileName}.
                        </p>
                      </div>
                    </div>
                  ) : activeDraft.status === 'error' ? (
                    <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-rose-900">
                            No se pudo completar la lectura automática
                          </p>
                          <p className="text-xs text-rose-700 mt-0.5">
                            {activeDraft.errorMsg}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleRetryDraft(activeDraft)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Reintentar lectura</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateActiveDraft({ status: 'ready' })}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-rose-800 text-xs font-bold cursor-pointer"
                        >
                          Completar manualmente con esta foto
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">

                      {/* Top Preview + Status Bar */}
                      <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/90">
                        <button
                          type="button"
                          onClick={() => setIsZoomOpen(true)}
                          className="relative group shrink-0 cursor-pointer rounded-xl overflow-hidden border border-slate-200"
                          title="Tocar para ampliar imagen"
                        >
                          <img
                            src={activeDraft.previewUrl}
                            alt="Comprobante escaneado"
                            className="w-16 h-16 sm:w-20 sm:h-20 object-cover"
                          />
                          <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <ZoomIn className="w-4 h-4" />
                          </span>
                        </button>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>Lectura lista para confirmar</span>
                          </div>
                          {activeDraft.textoDetectado && (
                            <p className="text-[11px] text-slate-600 line-clamp-2">
                              {activeDraft.textoDetectado}
                            </p>
                          )}
                          <div className="flex items-center gap-3 pt-0.5">
                            <button
                              type="button"
                              onClick={() => setIsZoomOpen(true)}
                              className="text-[11px] font-bold text-[#6936F5] hover:underline cursor-pointer"
                            >
                              Ver comprobante completo
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRetryDraft(activeDraft)}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-1"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Releer</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Cashback note if detected */}
                      {activeDraft.cashbackInfo && (
                        <div className="px-3.5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-950">
                          <Gift className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold">Reintegro / promo detectada: </span>
                            <span>{activeDraft.cashbackInfo}. </span>
                            <span className="text-amber-800">
                              Se cargó el importe total abonado y se guardó la promo en el detalle.
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Switcher Gasto vs Ingreso & Ámbito */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Tipo de movimiento
                          </label>
                          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveDraft({
                                  tipoTransaccion: 'gasto',
                                  categoria:
                                    activeDraft.categoria !== 'Ingresos' && categoryMap[activeDraft.categoria]
                                      ? activeDraft.categoria
                                      : defaultExpenseCat,
                                  subcategoria:
                                    categoryMap[
                                      activeDraft.categoria !== 'Ingresos' && categoryMap[activeDraft.categoria]
                                        ? activeDraft.categoria
                                        : defaultExpenseCat
                                    ]?.[0] || 'General',
                                })
                              }
                              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                activeDraft.tipoTransaccion === 'gasto'
                                  ? 'bg-[#0070f3] text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              <span>Gasto</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveDraft({
                                  tipoTransaccion: 'ingreso',
                                  categoria: 'Ingresos',
                                  subcategoria: 'Varios',
                                  esCuotas: false,
                                })
                              }
                              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                activeDraft.tipoTransaccion === 'ingreso'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                              <span>Ingreso</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Ámbito
                          </label>
                          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() => updateActiveDraft({ tipo: 'individual' })}
                              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                activeDraft.tipo === 'individual'
                                  ? 'bg-purple-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <User className="w-3.5 h-3.5" />
                              <span>Personal</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => updateActiveDraft({ tipo: 'pareja' })}
                              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                activeDraft.tipo === 'pareja'
                                  ? 'bg-[#F95420] text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Compartido</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Concepto & Monto */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-7">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Comercio / Concepto *
                          </label>
                          <input
                            type="text"
                            value={activeDraft.concepto}
                            onChange={(e) => updateActiveDraft({ concepto: e.target.value })}
                            placeholder="Ej: Supermercado Día, Tuenti, VEP Monotributo..."
                            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#6936F5] focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Monto Total ({activeDraft.moneda}) *
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              value={activeDraft.monto}
                              onChange={(e) => updateActiveDraft({ monto: e.target.value })}
                              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-black text-slate-900 tabular-nums focus:bg-white focus:ring-2 focus:ring-[#6936F5] focus:outline-none"
                            />
                            <select
                              value={activeDraft.moneda}
                              onChange={(e) =>
                                updateActiveDraft({ moneda: e.target.value === 'USD' ? 'USD' : 'ARS' })
                              }
                              className="px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700"
                            >
                              <option value="ARS">ARS</option>
                              <option value="USD">USD</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Category & Subcategory (for gasto) */}
                      {activeDraft.tipoTransaccion === 'gasto' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Categoría *
                            </label>
                            <select
                              value={activeDraft.categoria}
                              onChange={(e) => {
                                const cat = e.target.value;
                                updateActiveDraft({
                                  categoria: cat,
                                  subcategoria: categoryMap[cat]?.[0] || 'General',
                                });
                              }}
                              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#6936F5] focus:outline-none"
                            >
                              {expenseCategories.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Subcategoría
                            </label>
                            <select
                              value={activeDraft.subcategoria}
                              onChange={(e) => updateActiveDraft({ subcategoria: e.target.value })}
                              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#6936F5] focus:outline-none"
                            >
                              {(categoryMap[activeDraft.categoria] || ['General']).map((sub) => (
                                <option key={sub} value={sub}>
                                  {sub}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}

                      {/* Payment Method, Date & Installments */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Método de pago
                            </label>
                            <select
                              value={activeDraft.metodoPago}
                              onChange={(e) => {
                                const method = e.target.value as PaymentMethod;
                                updateActiveDraft({
                                  metodoPago: method,
                                  esCuotas: method === 'Crédito' ? activeDraft.esCuotas : false,
                                });
                              }}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                            >
                              <option value="Crédito">Tarjeta de Crédito</option>
                              <option value="Débito">Tarjeta de Débito</option>
                              <option value="Mercado Pago">Mercado Pago</option>
                              <option value="Transferencia">Transferencia</option>
                              <option value="Efectivo">Efectivo</option>
                              <option value="Otro">Otro</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Fecha
                            </label>
                            <input
                              type="date"
                              value={activeDraft.fecha}
                              onChange={(e) => updateActiveDraft({ fecha: e.target.value })}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Hora (opcional)
                            </label>
                            <input
                              type="text"
                              value={activeDraft.hora}
                              onChange={(e) => updateActiveDraft({ hora: e.target.value })}
                              placeholder="Ej: 11:21"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                            />
                          </div>
                        </div>

                        {activeDraft.tipoTransaccion === 'gasto' && activeDraft.metodoPago === 'Crédito' && (
                          <div className="pt-2 border-t border-slate-200 space-y-3">
                            <BankCardSelect
                              value={activeDraft.tarjetaNombre}
                              onChange={(cardName) => updateActiveDraft({ tarjetaNombre: cardName })}
                              label="Tarjeta detectada / emisora"
                              showQuickChips={true}
                            />

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveDraft({
                                    esCuotas: !activeDraft.esCuotas,
                                    cuotasTotal: activeDraft.esCuotas ? 1 : Math.max(2, activeDraft.cuotasTotal || 3),
                                  })
                                }
                                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                                  activeDraft.esCuotas
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-white text-slate-700 border-slate-300'
                                }`}
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>{activeDraft.esCuotas ? `En ${activeDraft.cuotasTotal} cuotas` : 'En 1 pago (tocar para cuotas)'}</span>
                              </button>

                              {activeDraft.esCuotas && (
                                <div className="flex flex-wrap gap-1">
                                  {COMMON_INSTALLMENTS.map((n) => (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() => updateActiveDraft({ cuotasTotal: n })}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                                        activeDraft.cuotasTotal === n
                                          ? 'bg-indigo-600 text-white border-indigo-600'
                                          : 'bg-white text-slate-700 border-slate-200'
                                      }`}
                                    >
                                      {n}x
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {wallets.length > 0 && activeDraft.metodoPago !== 'Crédito' && (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                              <Wallet className="w-3.5 h-3.5 text-[#6936F5]" />
                              <span>Cuenta / Billetera</span>
                            </label>
                            <select
                              value={activeDraft.walletId}
                              onChange={(e) => updateActiveDraft({ walletId: e.target.value })}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800"
                            >
                              <option value="">Automática según medio de pago</option>
                              {wallets.map((w) => (
                                <option key={w.id} value={w.id}>
                                  {w.nombre} ({w.moneda})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Payer & Shared Split */}
                      {activeDraft.tipo === 'pareja' && activeDraft.tipoTransaccion === 'gasto' ? (
                        <div className="p-3.5 rounded-2xl bg-pink-50/70 border border-pink-200/80 space-y-2.5">
                          <label className="text-xs font-bold uppercase tracking-wider text-pink-900 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-pink-600" />
                            <span>Quién pagó y división</span>
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {(['user1', 'user2'] as const).map((u) => (
                              <button
                                key={u}
                                type="button"
                                onClick={() => updateActiveDraft({ pagadoPor: u })}
                                className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                  activeDraft.pagadoPor === u
                                    ? 'bg-pink-600 text-white border-pink-600'
                                    : 'bg-white text-slate-700 border-slate-200'
                                }`}
                              >
                                {u === 'user1' ? user1DisplayName : user2DisplayName}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-xs">
                            {(['50_50', '60_40', '70_30', '100_user1', '100_user2'] as SplitType[]).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => updateActiveDraft({ splitType: st })}
                                className={`py-1.5 px-2 rounded-lg font-semibold border text-center cursor-pointer ${
                                  activeDraft.splitType === st
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-700 border-slate-200'
                                }`}
                              >
                                {st === '50_50'
                                  ? '50 / 50'
                                  : st === '60_40'
                                  ? '60 / 40'
                                  : st === '70_30'
                                  ? '70 / 30'
                                  : st === '100_user1'
                                  ? `100% ${user1DisplayName}`
                                  : `100% ${user2DisplayName}`}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {(['user1', 'user2'] as const).map((u) => (
                            <button
                              key={u}
                              type="button"
                              onClick={() => updateActiveDraft({ pagadoPor: u })}
                              className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                activeDraft.pagadoPor === u
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              Titular: {u === 'user1' ? user1DisplayName : user2DisplayName}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Descripción */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Detalle / Notas (N° operación, promo, cliente)
                        </label>
                        <input
                          type="text"
                          value={activeDraft.descripcion}
                          onChange={(e) => updateActiveDraft({ descripcion: e.target.value })}
                          placeholder="Detalle opcional o referencia del comprobante..."
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#6936F5] focus:outline-none"
                        />
                      </div>

                      {/* Save Actions */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleSaveCurrent}
                          disabled={activeDraft.status === 'saved'}
                          className="flex-1 min-h-[44px] py-3 px-4 rounded-2xl bg-gradient-to-r from-[#6F2EC5] to-[#7928CA] hover:from-[#5b24a3] hover:to-[#6F2EC5] disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            {activeDraft.status === 'saved'
                              ? 'Comprobante ya guardado'
                              : activeDraft.tipoTransaccion === 'ingreso'
                              ? 'Registrar Ingreso'
                              : 'Registrar Gasto'}
                          </span>
                        </button>

                        {pendingReadyDrafts.length > 1 && (
                          <button
                            type="button"
                            onClick={handleSaveAllReady}
                            className="min-h-[44px] py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Guardar los {pendingReadyDrafts.length}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Fullscreen Preview Zoom Overlay */}
        {isZoomOpen && activeDraft && (
          <div
            onClick={() => setIsZoomOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setIsZoomOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              aria-label="Cerrar vista previa"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={activeDraft.previewUrl}
              alt="Vista completa del comprobante"
              className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ReceiptImageModal;
