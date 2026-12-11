import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  User,
  Users,
  Calendar,
  DollarSign,
  CreditCard,
  FileText,
  Percent,
  Check,
  Sparkles,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Briefcase,
  Layers,
  Clock,
  ChevronDown,
  Coins,
  AlertCircle,
  Trash2,
  Paperclip,
  Wallet,
  Camera,
  Loader2,
} from 'lucide-react';
import { CategoryMap, CoupleProfile, ExpenseMode, PaymentMethod, SplitType, Transaction, WalletAccount } from '../types';
import { BankCardSelect } from './BankCardSelect';
import { analyzeReceiptImage, compressImageForAnalysis } from '../utils/receiptImageParser';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Partial<Transaction>) => void;
  onDelete?: (id: string) => void;
  editingTransaction?: Transaction | null;
  categoryMap: CategoryMap;
  profile: CoupleProfile;
  wallets?: WalletAccount[];
  initialIsCuotas?: boolean;
  initialTransactionType?: 'gasto' | 'ingreso';
  activeMode?: ExpenseMode;
}

const COMMON_INSTALLMENTS = [1, 3, 6, 9, 12, 18, 24];

const INCOME_PRESETS = [
  { label: 'Sueldo / Salario',        category: 'Ingresos', subcategory: 'Sueldo',      icon: '💼' },
  { label: 'Honorarios / Freelance',  category: 'Ingresos', subcategory: 'Honorarios',  icon: '💻' },
  { label: 'Venta / Emprendimiento',  category: 'Ingresos', subcategory: 'Ventas',      icon: '🛍️' },
  { label: 'Inversiones / Rendimientos', category: 'Ingresos', subcategory: 'Inversiones', icon: '📈' },
  { label: 'Aguinaldo / Bono',        category: 'Ingresos', subcategory: 'Bono',        icon: '🎁' },
  { label: 'Reintegro / Devolución',  category: 'Ingresos', subcategory: 'Reintegro',   icon: '🔄' },
  { label: 'Alquiler / Cobro',        category: 'Ingresos', subcategory: 'Alquiler',    icon: '🏠' },
  { label: 'Otro Ingreso',            category: 'Ingresos', subcategory: 'Varios',      icon: '💰' },
];

// ─── Helper: mensaje de error inline ─────────────────────────────────────────

const FieldError: React.FC<{ msg?: string }> = ({ msg }) => {
  if (!msg) return null;
  return (
    <p className="flex items-center gap-1 text-[11px] text-red-500 mt-1 font-medium">
      <AlertCircle className="w-3 h-3 flex-shrink-0" />
      {msg}
    </p>
  );
};

// ─── Componente principal ─────────────────────────────────────────────────────

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingTransaction,
  categoryMap,
  profile,
  wallets = [],
  initialIsCuotas = false,
  initialTransactionType = 'gasto',
  activeMode = 'individual',
}) => {

  // ── Estado del formulario ─────────────────────────────────────────────────
  const [tipoTransaccion, setTipoTransaccion] = useState<'gasto' | 'ingreso'>('gasto');
  const [tipo, setTipo]                         = useState<'individual' | 'pareja'>(activeMode === 'pareja' ? 'pareja' : 'individual');
  const [concepto, setConcepto]                 = useState('');
  const [descripcion, setDescripcion]           = useState('');
  const [monto, setMonto]                       = useState<string>('');
  const [categoria, setCategoria]               = useState('');
  const [subcategoria, setSubcategoria]         = useState('');
  const [fecha, setFecha]                       = useState(new Date().toISOString().split('T')[0]);
  const [pagadoPor, setPagadoPor]               = useState<'user1' | 'user2'>(profile.currentUser || 'user1');
  const [splitType, setSplitType]               = useState<SplitType>('50_50');
  const [user1Percent, setUser1Percent]         = useState<number>(50);
  const [user2Percent, setUser2Percent]         = useState<number>(50);
  const [metodoPago, setMetodoPago]             = useState<PaymentMethod>('Débito');
  const [esCuotas, setEsCuotas]                 = useState<boolean>(false);
  const [cuotasTotal, setCuotasTotal]           = useState<number>(3);
  const [cuotaActual, setCuotaActual]           = useState<number>(1);
  const [tarjetaNombre, setTarjetaNombre]       = useState<string>('Visa Santander');
  const [primerMesCuota, setPrimerMesCuota]     = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [fechaPrimerPago, setFechaPrimerPago]   = useState<string>(() => {
    const d = new Date(); d.setMonth(d.getMonth() + 1); d.setDate(10);
    return d.toISOString().split('T')[0];
  });
  const [showSchedulePreview, setShowSchedulePreview] = useState<boolean>(false);
  const [calcMode, setCalcMode]                 = useState<'total' | 'por_cuota'>('total');
  const [montoPorCuotaInput, setMontoPorCuotaInput] = useState<string>('');
  const [walletId, setWalletId]                 = useState<string>('');
  const [comprobanteUrl, setComprobanteUrl]     = useState<string>('');
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);
  const [isScanningImage, setIsScanningImage]   = useState<boolean>(false);
  const [imageScanError, setImageScanError]     = useState<string>('');
  const [imageScanNotice, setImageScanNotice]   = useState<string>('');
  const [detectedInputMethod, setDetectedInputMethod] = useState<'audio' | 'image' | 'manual' | undefined>(undefined);
  const [scannedHora, setScannedHora]           = useState<string | undefined>(undefined);

  // ─── FIX 3: estado de errores y submitting ────────────────────────────────
  const [formErrors, setFormErrors]   = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Reset al abrir ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      const isInc = editingTransaction.tipoTransaccion === 'ingreso';
      const validExpenseCats = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');
      const fallbackExpenseCat = validExpenseCats[0] || 'Alimentación & Bebidas';
      const normalizedCat = isInc
        ? (editingTransaction.categoria || 'Ingresos')
        : (editingTransaction.categoria && editingTransaction.categoria !== 'Ingresos' && categoryMap[editingTransaction.categoria]
          ? editingTransaction.categoria
          : fallbackExpenseCat);
      const normalizedSub = isInc
        ? (editingTransaction.subcategoria || '')
        : (categoryMap[normalizedCat]?.includes(editingTransaction.subcategoria || '')
          ? (editingTransaction.subcategoria || '')
          : (categoryMap[normalizedCat]?.[0] || ''));
      const rawPayer = editingTransaction.pagadoPor;
      const normalizedPayer: 'user1' | 'user2' =
        rawPayer === 'user1' || rawPayer === 'user2'
          ? rawPayer
          : (profile.currentUser || 'user1');

      setTipoTransaccion(isInc ? 'ingreso' : 'gasto');
      setTipo(editingTransaction.tipo || (isInc ? 'individual' : 'pareja'));
      setConcepto(editingTransaction.concepto || '');
      setDescripcion(editingTransaction.descripcion || '');
      setMonto(editingTransaction.monto ? editingTransaction.monto.toString() : '');
      setCategoria(normalizedCat);
      setSubcategoria(normalizedSub);
      setFecha(editingTransaction.fecha || new Date().toISOString().split('T')[0]);
      setPagadoPor(normalizedPayer);
      setSplitType(editingTransaction.splitType || '50_50');
      setUser1Percent(editingTransaction.user1Percent ?? 50);
      setUser2Percent(editingTransaction.user2Percent ?? 50);
      setMetodoPago(editingTransaction.metodoPago || (isInc ? 'Transferencia' : 'Débito'));
      const hasCuotas = Boolean(editingTransaction.esCuotas || (editingTransaction.cuotasTotal && editingTransaction.cuotasTotal > 1));
      setEsCuotas(hasCuotas);
      setCuotasTotal(editingTransaction.cuotasTotal || 3);
      setCuotaActual(editingTransaction.cuotaActual || 1);
      setTarjetaNombre(editingTransaction.tarjetaNombre || 'Visa Santander');
      const txFecha = editingTransaction.fecha || new Date().toISOString().split('T')[0];
      const initialFirstPay = editingTransaction.fechaPrimerPago || (() => {
        if (editingTransaction.primerMesCuota) return `${editingTransaction.primerMesCuota}-10`;
        const d = new Date(txFecha); d.setMonth(d.getMonth() + 1); d.setDate(10);
        return d.toISOString().split('T')[0];
      })();
      setFechaPrimerPago(initialFirstPay);
      setPrimerMesCuota(initialFirstPay.substring(0, 7));
      if (editingTransaction.montoCuota) {
        setMontoPorCuotaInput(editingTransaction.montoCuota.toString());
      } else if (editingTransaction.monto && editingTransaction.cuotasTotal) {
        setMontoPorCuotaInput((editingTransaction.monto / editingTransaction.cuotasTotal).toFixed(2));
      }
      setWalletId(editingTransaction.walletId || '');
      setComprobanteUrl(editingTransaction.comprobanteUrl || '');
      setDetectedInputMethod(editingTransaction.inputMethod);
      setScannedHora(editingTransaction.hora);
    } else {
      const mode = initialTransactionType || 'gasto';
      setTipoTransaccion(mode);
      const defaultTipo = activeMode === 'pareja' ? 'pareja' : (mode === 'ingreso' ? 'individual' : 'pareja');
      setTipo(defaultTipo);
      setConcepto(mode === 'ingreso' ? 'Sueldo' : '');
      setDescripcion('');
      setMonto('');
      const firstCat = Object.keys(categoryMap)[0] || 'Alimentación';
      setCategoria(mode === 'ingreso' ? 'Ingresos' : firstCat);
      setSubcategoria(mode === 'ingreso' ? 'Sueldo' : (categoryMap[firstCat]?.[0] || ''));
      setFecha(new Date().toISOString().split('T')[0]);
      setPagadoPor(profile.currentUser || 'user1');
      setSplitType('50_50');
      setUser1Percent(50);
      setUser2Percent(50);
      const nextMonthPay = new Date(); nextMonthPay.setMonth(nextMonthPay.getMonth() + 1); nextMonthPay.setDate(10);
      const defaultFirstPay = nextMonthPay.toISOString().split('T')[0];
      if (initialIsCuotas && mode === 'gasto') {
        setMetodoPago('Crédito'); setEsCuotas(true); setCuotasTotal(6); setCuotaActual(1);
      } else {
        setMetodoPago(mode === 'ingreso' ? 'Transferencia' : 'Débito'); setEsCuotas(false); setCuotasTotal(3); setCuotaActual(1);
      }
      setTarjetaNombre('Visa Santander');
      setFechaPrimerPago(defaultFirstPay);
      setPrimerMesCuota(defaultFirstPay.substring(0, 7));
      setMontoPorCuotaInput('');
      setWalletId('');
      setComprobanteUrl('');
      setDetectedInputMethod('manual');
      setScannedHora(undefined);
    }
    setConfirmingDelete(false);
    setIsScanningImage(false);
    setImageScanError('');
    setImageScanNotice('');
    // ─── FIX 3: limpiar errores al abrir ─────────────────────────────────
    setFormErrors({});
    setIsSubmitting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingTransaction, isOpen, initialIsCuotas, initialTransactionType, activeMode]);

  const user1DisplayName = (profile.user1Name || 'Titular 1').trim() || 'Titular 1';
  const rawUser2Name = (profile.user2Name || 'Pareja').trim() || 'Pareja';
  const isPlaceholderPartner =
    rawUser2Name.toLowerCase() === user1DisplayName.toLowerCase() ||
    (tipo === 'pareja' &&
      ['fondo ahorro', 'cuenta compartida', 'titular 2', 'usuario 2'].includes(
        rawUser2Name.toLowerCase(),
      ));
  const user2DisplayName = isPlaceholderPartner ? 'Pareja' : rawUser2Name;

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImageForAnalysis(file)
      .then((compressed) => {
        setComprobanteUrl(compressed.thumbnailDataUrl);
      })
      .catch(() => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') setComprobanteUrl(reader.result);
        };
        reader.readAsDataURL(file);
      });
  };

  const applyScannedImageData = async (analysisDataUrl: string, mimeType: string, thumbnailDataUrl: string) => {
    setIsScanningImage(true);
    setImageScanError('');
    setImageScanNotice('');
    try {
      const parsed = await analyzeReceiptImage({
        imageDataUrl: analysisDataUrl,
        mimeType,
        categoryMap,
      });

      const isScannedIncome = parsed.tipoOperacion === 'ingreso';
      const validExpenseCats = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');
      const fallbackCat = validExpenseCats[0] || 'Alimentación & Bebidas';
      const nextCat = isScannedIncome
        ? 'Ingresos'
        : (parsed.categoria && parsed.categoria !== 'Ingresos' && categoryMap[parsed.categoria]
            ? parsed.categoria
            : fallbackCat);
      const nextSub = isScannedIncome
        ? (parsed.subcategoria || 'Varios')
        : (categoryMap[nextCat]?.includes(parsed.subcategoria)
            ? parsed.subcategoria
            : (categoryMap[nextCat]?.[0] || 'General'));

      const hasInstallments = !isScannedIncome && Boolean(parsed.esCuotas) && (parsed.cuotasTotal || 1) > 1;
      const nextMethod: PaymentMethod = hasInstallments
        ? 'Crédito'
        : (parsed.metodoPago || (isScannedIncome ? 'Transferencia' : 'Débito'));

      setTipoTransaccion(isScannedIncome ? 'ingreso' : 'gasto');
      setConcepto(parsed.concepto || '');
      setDescripcion(parsed.descripcion || '');
      setMonto(parsed.monto ? String(parsed.monto) : '');
      setCategoria(nextCat);
      setSubcategoria(nextSub);
      if (parsed.fecha) setFecha(parsed.fecha);
      setScannedHora(parsed.hora || undefined);
      setMetodoPago(nextMethod);
      if (parsed.tarjetaNombre) setTarjetaNombre(parsed.tarjetaNombre);
      setEsCuotas(hasInstallments);
      if (hasInstallments) {
        const totalQ = Math.max(2, parsed.cuotasTotal || 2);
        setCuotasTotal(totalQ);
        setCuotaActual(Math.max(1, parsed.cuotaActual || 1));
        if (parsed.monto) setMontoPorCuotaInput((parsed.monto / totalQ).toFixed(2));
      } else {
        setCuotasTotal(1);
        setCuotaActual(1);
      }
      setComprobanteUrl(thumbnailDataUrl);
      setDetectedInputMethod('image');
      setFormErrors({});
      setImageScanNotice(
        parsed.cashbackInfo
          ? `Comprobante leído. Promo detectada (${parsed.cashbackInfo}) guardada en el detalle.`
          : 'Comprobante leído con IA. Revisá los campos y guardá cuando quieras.'
      );
    } catch (err: any) {
      setImageScanError(err?.message || 'No pudimos leer la imagen del comprobante.');
    } finally {
      setIsScanningImage(false);
    }
  };

  const handleScanReceiptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsScanningImage(true);
    setImageScanError('');
    try {
      const compressed = await compressImageForAnalysis(file);
      await applyScannedImageData(
        compressed.analysisDataUrl,
        compressed.analysisMimeType,
        compressed.thumbnailDataUrl
      );
    } catch (err: any) {
      setIsScanningImage(false);
      setImageScanError(err?.message || 'No se pudo procesar la imagen seleccionada.');
    }
  };

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCategoryChange = (newCat: string) => {
    setCategoria(newCat);
    setSubcategoria(categoryMap[newCat]?.[0] || '');
  };

  const handleSwitchToGasto = () => {
    const validExpenseCats = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');
    const fallbackCat = validExpenseCats[0] || 'Alimentación & Bebidas';
    const hasValidExpenseCat = Boolean(categoria && categoria !== 'Ingresos' && categoryMap[categoria]);
    const nextCat = hasValidExpenseCat ? categoria : fallbackCat;
    const nextSub = categoryMap[nextCat]?.includes(subcategoria)
      ? subcategoria
      : (categoryMap[nextCat]?.[0] || 'General');

    setTipoTransaccion('gasto');
    setCategoria(nextCat);
    setSubcategoria(nextSub);
    if (/^(ingreso|ingreso por voz|ingreso registrado|sueldo|sueldo \/ salario|otro ingreso)$/i.test(concepto.trim())) {
      setConcepto('');
    }
    if (!['Débito', 'Crédito', 'Efectivo', 'Transferencia', 'Mercado Pago', 'Otro'].includes(metodoPago)) {
      setMetodoPago('Débito');
    }
    setFormErrors({});
  };

  const handlePercent1Change = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    setUser1Percent(clamped);
    setUser2Percent(100 - clamped);
  };

  const handleMetodoPagoChange = (method: PaymentMethod) => {
    setMetodoPago(method);
    if (method === 'Crédito' && tipoTransaccion === 'gasto') setEsCuotas(true);
  };

  const handleTotalMontoChange = (val: string) => {
    setMonto(val);
    if (formErrors.monto) setFormErrors(p => ({ ...p, monto: '' }));
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0 && cuotasTotal > 0) setMontoPorCuotaInput((num / cuotasTotal).toFixed(2));
  };

  const handleMontoPorCuotaChange = (val: string) => {
    setMontoPorCuotaInput(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0 && cuotasTotal > 0) setMonto((num * cuotasTotal).toFixed(2));
  };

  const handleCuotasTotalChange = (n: number) => {
    const validN = Math.max(1, n);
    setCuotasTotal(validN);
    if (cuotaActual > validN) setCuotaActual(validN);
    const numTotal = parseFloat(monto);
    if (!isNaN(numTotal) && numTotal > 0) setMontoPorCuotaInput((numTotal / validN).toFixed(2));
  };

  const calculatedMontoCuota = () => {
    const numMonto = parseFloat(monto);
    if (isNaN(numMonto) || numMonto <= 0 || cuotasTotal <= 0) return 0;
    return numMonto / cuotasTotal;
  };

  const installmentSchedule = useMemo(() => {
    if (!esCuotas || cuotasTotal <= 0 || tipoTransaccion === 'ingreso') return [];
    const cuotaMonto = calculatedMontoCuota();
    const [yStr, mStr, dStr] = (fechaPrimerPago || new Date().toISOString().split('T')[0]).split('-');
    const baseYear  = parseInt(yStr) || new Date().getFullYear();
    const baseMonth = (parseInt(mStr) || (new Date().getMonth() + 1)) - 1;
    const baseDay   = parseInt(dStr) || 10;
    const monthNames = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    const list = [];
    for (let i = 0; i < cuotasTotal; i++) {
      const quotaNum  = i + 1;
      const targetDate = new Date(baseYear, baseMonth + i, baseDay);
      list.push({
        num: quotaNum,
        dateFormatted: `${targetDate.getDate()} ${monthNames[targetDate.getMonth()]} ${targetDate.getFullYear()}`,
        monthKey: `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}`,
        monto: cuotaMonto,
        isPaid: quotaNum <= cuotaActual,
        isCurrent: quotaNum === cuotaActual + 1,
      });
    }
    return list;
  }, [esCuotas, cuotasTotal, cuotaActual, fechaPrimerPago, monto, montoPorCuotaInput, tipoTransaccion]);

  // ─── FIX 3: validación con feedback ──────────────────────────────────────

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    const numMonto = parseFloat(monto);
    const isIncome = tipoTransaccion === 'ingreso';

    if (!concepto.trim()) {
      errors.concepto = isIncome
        ? 'Ingresá el concepto o quién te pagó'
        : 'Ingresá el concepto o comercio';
    }
    if (isNaN(numMonto) || numMonto <= 0) {
      errors.monto = 'Ingresá un monto mayor a $0';
    }
    if (!isIncome && !categoria) {
      errors.categoria = 'Seleccioná una categoría';
    }
    if (!fecha) {
      errors.fecha = 'Seleccioná la fecha';
    }
    if (!isIncome && esCuotas && cuotasTotal < 2) {
      errors.cuotas = 'Las cuotas deben ser 2 o más';
    }

    setFormErrors(errors);

    // Scroll al primer campo con error
    if (Object.keys(errors).length > 0) {
      const firstKey = Object.keys(errors)[0];
      const el = document.getElementById(`field-${firstKey}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    return Object.keys(errors).length === 0;
  };

  // ─── FIX 3: handleSubmit con validación real ──────────────────────────────

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const numMonto = parseFloat(monto);

      if (tipoTransaccion === 'ingreso') {
        onSave({
          id: editingTransaction ? editingTransaction.id : undefined,
          concepto: concepto.trim(),
          descripcion: descripcion.trim() || undefined,
          monto: numMonto,
          moneda: profile.currency || 'ARS',
          categoria: 'Ingresos',
          subcategoria: subcategoria || concepto.trim(),
          fecha: fecha || new Date().toISOString().split('T')[0],
          tipo,
          tipoTransaccion: 'ingreso',
          pagadoPor,
          metodoPago: metodoPago || 'Transferencia',
          walletId: walletId || undefined,
          comprobanteUrl: comprobanteUrl || undefined,
          inputMethod: detectedInputMethod,
          hora: scannedHora,
        });
        return;
      }

      // Gasto
      const validExpenseCats = Object.keys(categoryMap).filter((c) => c !== 'Ingresos');
      const safeCategoria =
        categoria && categoria !== 'Ingresos' && categoryMap[categoria]
          ? categoria
          : (validExpenseCats[0] || 'Alimentación & Bebidas');
      const safeSubcategoria = categoryMap[safeCategoria]?.includes(subcategoria)
        ? subcategoria
        : (categoryMap[safeCategoria]?.[0] || 'General');

      const isInstallmentActive = esCuotas && (cuotasTotal > 1 || metodoPago === 'Crédito');
      const finalMontoCuota = isInstallmentActive
        ? (parseFloat(montoPorCuotaInput) || numMonto / (cuotasTotal || 1))
        : undefined;

      onSave({
        id: editingTransaction ? editingTransaction.id : undefined,
        concepto: concepto.trim(),
        descripcion: descripcion.trim(),
        monto: numMonto,
        moneda: profile.currency || 'ARS',
        categoria: safeCategoria,
        subcategoria: safeSubcategoria,
        fecha: fecha || new Date().toISOString().split('T')[0],
        tipo,
        tipoTransaccion: 'gasto',
        pagadoPor,
        splitType: tipo === 'pareja' ? splitType : undefined,
        user1Percent: tipo === 'pareja' && splitType === 'custom_percent' ? user1Percent : undefined,
        user2Percent: tipo === 'pareja' && splitType === 'custom_percent' ? user2Percent : undefined,
        metodoPago: isInstallmentActive ? 'Crédito' : metodoPago,
        walletId: isInstallmentActive ? undefined : (walletId || undefined),
        comprobanteUrl: comprobanteUrl || undefined,
        inputMethod: detectedInputMethod,
        hora: scannedHora,
        esCuotas: isInstallmentActive,
        cuotasTotal: isInstallmentActive ? cuotasTotal : undefined,
        cuotaActual: isInstallmentActive ? cuotaActual : undefined,
        montoCuota: finalMontoCuota,
        tarjetaNombre: (isInstallmentActive || metodoPago === 'Crédito') ? tarjetaNombre.trim() : undefined,
        primerMesCuota: isInstallmentActive ? (fechaPrimerPago ? fechaPrimerPago.substring(0, 7) : primerMesCuota) : undefined,
        fechaPrimerPago: isInstallmentActive ? fechaPrimerPago : undefined,
      });

    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const isIncome = tipoTransaccion === 'ingreso';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col my-auto max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className={`p-4 sm:p-5 flex items-center justify-between shrink-0 transition-colors duration-200 text-white ${isIncome ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700' : 'bg-slate-900'}`}>
          <div className="flex items-center space-x-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shadow-sm ${isIncome ? 'bg-emerald-500/80 border border-white/20' : (esCuotas ? 'bg-indigo-600' : 'bg-[#0070f3]')}`}>
              {isIncome ? <TrendingUp className="w-5 h-5" /> : esCuotas ? <CreditCard className="w-4 h-4" /> : <DollarSign className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">
                {editingTransaction
                  ? (isIncome ? 'Editar Ingreso' : 'Editar Gasto')
                  : (isIncome ? 'Registrar Nuevo Ingreso' : (esCuotas ? 'Registrar Compra en Cuotas' : 'Registrar Nuevo Gasto'))}
              </h3>
              <p className="text-[11px] text-white/80">
                {isIncome
                  ? 'Registra sueldos, cobros, ventas o transferencias'
                  : (tipo === 'pareja' ? 'Gasto compartido' : 'Gasto personal') + (esCuotas ? ' • En Cuotas' : '')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {editingTransaction && onDelete && (
              confirmingDelete ? (
                <div className="flex items-center gap-1 bg-rose-600/20 px-2 py-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(editingTransaction.id);
                      onClose();
                    }}
                    className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-bold"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="text-white/70 hover:text-white text-[11px] px-1"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="text-red-400 hover:text-red-300 p-1.5 rounded-lg transition-colors hover:bg-white/10"
                  title="Eliminar movimiento"
                  aria-label="Eliminar movimiento"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )
            )}
            <button onClick={onClose} className="text-white/70 hover:text-white p-1.5 rounded-lg transition-colors hover:bg-white/10" aria-label="Cerrar modal">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4 overflow-y-auto">

          {/* Switcher Gasto / Egreso vs Ingreso */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">¿Qué deseas registrar? *</label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
              <button type="button"
                onClick={handleSwitchToGasto}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${!isIncome ? 'bg-[#0070f3] text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'}`}
              >
                <ArrowUpRight className="w-4 h-4" /><span>💸 Gasto / Egreso</span>
              </button>
              <button type="button"
                onClick={() => {
                  setTipoTransaccion('ingreso'); setCategoria('Ingresos'); setSubcategoria('Sueldo');
                  if (!concepto || concepto === 'Supermercado') setConcepto('Sueldo');
                  if (activeMode === 'pareja') setTipo('pareja');
                  setFormErrors({});
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${isIncome ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'}`}
              >
                <ArrowDownLeft className="w-4 h-4" /><span>💰 Ingreso / Cobro</span>
              </button>
            </div>
          </div>

          {/* Autocompletar escaneando imagen / ticket */}
          <div className="p-2.5 rounded-2xl bg-purple-50/80 border border-purple-200/80 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#6936F5] text-white flex items-center justify-center shrink-0">
                  {isScanningImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2E0854] leading-tight">
                    {isScanningImage ? 'Leyendo comprobante con IA...' : '¿Tenés captura o foto del ticket?'}
                  </p>
                  <p className="text-[11px] text-purple-700/80 leading-tight">
                    Autocompleta monto, comercio, categoría y tarjeta
                  </p>
                </div>
              </div>
              <label className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                isScanningImage
                  ? 'bg-purple-200 text-purple-700 pointer-events-none'
                  : 'bg-[#6936F5] hover:bg-[#5828d8] text-white shadow-2xs'
              }`}>
                <Camera className="w-3.5 h-3.5" />
                <span>{isScanningImage ? 'Analizando...' : 'Escanear imagen'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isScanningImage}
                  onChange={handleScanReceiptFile}
                  className="hidden"
                />
              </label>
            </div>
            {imageScanNotice && (
              <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5">
                {imageScanNotice}
              </p>
            )}
            {imageScanError && (
              <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-2.5 py-1.5">
                {imageScanError}
              </p>
            )}
          </div>

          {editingTransaction?.audioTranscription && (
            <div className="px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">
              <span className="font-bold">Audio original: </span>
              <span className="italic">"{editingTransaction.audioTranscription}"</span>
            </div>
          )}

          {/* ── MODO INGRESO ──────────────────────────────────────────────── */}
          {isIncome ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              {editingTransaction && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs">
                  <span className="text-amber-900 font-semibold">
                    ¿Se registró como ingreso por error?
                  </span>
                  <button
                    type="button"
                    onClick={handleSwitchToGasto}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    Cambiar a Gasto / Egreso
                  </button>
                </div>
              )}

              {/* Presets */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Tipo de Ingreso Rápido</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {INCOME_PRESETS.map((preset) => {
                    const isSelected = concepto === preset.label || subcategoria === preset.subcategory;
                    return (
                      <button key={preset.label} type="button"
                        onClick={() => { setConcepto(preset.label); setSubcategoria(preset.subcategory); if (formErrors.concepto) setFormErrors(p => ({ ...p, concepto: '' })); }}
                        className={`p-2 rounded-xl text-left border text-xs font-semibold transition-all flex items-center gap-1.5 ${isSelected ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-400 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}`}
                      >
                        <span className="text-sm">{preset.icon}</span>
                        <span className="truncate">{preset.label.split(' / ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Concepto & Monto */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Concepto / Empresa / Pagador *</label>
                  <input
                    id="field-concepto"
                    type="text"
                    value={concepto}
                    onChange={(e) => { setConcepto(e.target.value); if (formErrors.concepto) setFormErrors(p => ({ ...p, concepto: '' })); }}
                    placeholder="Ej: Sueldo Empresa, Cliente Freelance, Venta..."
                    className={`w-full px-3 py-2.5 bg-slate-50 rounded-xl text-sm focus:ring-2 focus:bg-white focus:outline-none transition-all border ${formErrors.concepto ? 'border-red-400 ring-1 ring-red-300' : 'border-slate-300 focus:ring-emerald-500'}`}
                  />
                  <FieldError msg={formErrors.concepto} />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Monto Recibido ({profile.currency || 'ARS'}) *</label>
                  <div className="relative">
                    <input
                      id="field-monto"
                      type="number" step="0.01" min="0.01"
                      value={monto}
                      onChange={(e) => handleTotalMontoChange(e.target.value)}
                      placeholder="0.00"
                      className={`w-full pl-3 pr-9 py-2.5 rounded-xl text-sm font-bold focus:ring-2 focus:bg-white focus:outline-none transition-all border ${formErrors.monto ? 'border-red-400 ring-1 ring-red-300 bg-red-50/30' : 'border-emerald-300 bg-emerald-50/50 text-emerald-950 focus:ring-emerald-500'}`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">{profile.currency || '$'}</span>
                  </div>
                  <FieldError msg={formErrors.monto} />
                </div>
              </div>

              {/* ¿Quién cobró? */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-700" /><span>¿Quién recibió o cobró este ingreso? *</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['user1', 'user2'] as const).map(u => (
                    <button key={u} type="button" onClick={() => setPagadoPor(u)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 ${pagadoPor === u ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                    >
                      <User className="w-3.5 h-3.5" /><span>{u === 'user1' ? user1DisplayName : user2DisplayName}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Destino */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Destino del Ingreso</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
                  {(['individual', 'pareja'] as const).map(t => (
                    <button key={t} type="button" onClick={() => setTipo(t)}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${tipo === t ? 'bg-white shadow-xs font-bold ' + (t === 'individual' ? 'text-[#7928CA]' : 'text-[#F95420]') : 'text-slate-600 hover:text-slate-900'}`}
                    >
                      {t === 'individual' ? <User className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                      <span>{t === 'individual' ? 'Personal' : 'Compartido'}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Método & Fecha */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Medio de Cobro</label>
                  <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value as PaymentMethod)} className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none">
                    <option value="Transferencia">Transferencia Bancaria</option>
                    <option value="Mercado Pago">Mercado Pago / Billetera</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="Débito">Depósito en Cuenta</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha de Acreditación</label>
                  <input
                    id="field-fecha"
                    type="date" value={fecha}
                    onChange={(e) => { setFecha(e.target.value); if (formErrors.fecha) setFormErrors(p => ({ ...p, fecha: '' })); }}
                    className={`w-full px-3 py-2 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:outline-none border ${formErrors.fecha ? 'border-red-400 ring-1 ring-red-300' : 'border-slate-300 focus:ring-emerald-500'}`}
                  />
                  <FieldError msg={formErrors.fecha} />
                </div>
              </div>

              {/* Nota */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nota o Detalle Adicional (Opcional)</label>
                <input type="text" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej: Cobro de factura 004, bono por desempeño..." className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none" />
              </div>
            </div>

          ) : (
            /* ── MODO GASTO ────────────────────────────────────────────────── */
            <div className="space-y-4 animate-in fade-in duration-200">

              {/* Ámbito */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Ámbito del Gasto *</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl">
                  {(['individual', 'pareja'] as const).map(t => (
                    <button key={t} type="button" onClick={() => setTipo(t)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${tipo === t ? (t === 'individual' ? 'bg-purple-600 text-white shadow-sm' : 'bg-[#F95420] text-white shadow-sm') : 'text-slate-600 hover:text-slate-900'}`}
                    >
                      {t === 'individual' ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                      <span>{t === 'individual' ? 'Personal' : 'Compartido'}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Concepto & Monto */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Concepto / Comercio *</label>
                  <input
                    id="field-concepto"
                    type="text"
                    value={concepto}
                    onChange={(e) => { setConcepto(e.target.value); if (formErrors.concepto) setFormErrors(p => ({ ...p, concepto: '' })); }}
                    placeholder="Ej: Smart TV, Supermercado, Zapatillas..."
                    className={`w-full px-3 py-2.5 bg-slate-50 rounded-xl text-sm focus:ring-2 focus:bg-white focus:outline-none transition-all border ${formErrors.concepto ? 'border-red-400 ring-1 ring-red-300 bg-red-50/30' : 'border-slate-300 focus:ring-indigo-500'}`}
                  />
                  <FieldError msg={formErrors.concepto} />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Monto Total ({profile.currency || 'ARS'}) *</label>
                  <div className="relative">
                    <input
                      id="field-monto"
                      type="number" step="0.01" min="0.01"
                      value={monto}
                      onChange={(e) => handleTotalMontoChange(e.target.value)}
                      placeholder="0.00"
                      className={`w-full pl-3 pr-9 py-2.5 rounded-xl text-sm font-bold focus:ring-2 focus:bg-white focus:outline-none transition-all border ${formErrors.monto ? 'border-red-400 ring-1 ring-red-300 bg-red-50/30 text-red-900' : 'border-slate-300 bg-slate-50 text-slate-900 focus:ring-indigo-500'}`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">{profile.currency || '$'}</span>
                  </div>
                  <FieldError msg={formErrors.monto} />
                </div>
              </div>

              {/* Método de pago & Cuotas */}
              <div className="p-3.5 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Método de Pago</label>
                    <p className="text-[11px] text-slate-400">Forma de pago utilizada</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select value={metodoPago} onChange={(e) => handleMetodoPagoChange(e.target.value as PaymentMethod)} className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                      <option value="Débito">Tarjeta de Débito</option>
                      <option value="Crédito">Tarjeta de Crédito</option>
                      <option value="Mercado Pago">Mercado Pago / Billetera</option>
                      <option value="Transferencia">Transferencia Bancaria</option>
                      <option value="Efectivo">Efectivo</option>
                      <option value="Otro">Otro</option>
                    </select>
                    <button type="button"
                      onClick={() => { const next = !esCuotas; setEsCuotas(next); if (next && metodoPago !== 'Crédito') setMetodoPago('Crédito'); }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${esCuotas ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'}`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{esCuotas ? 'En Cuotas (Activo)' : '¿En Cuotas?'}</span>
                    </button>
                  </div>
                </div>

                {!esCuotas && metodoPago === 'Crédito' && tipoTransaccion === 'gasto' && (
                  <div className="pt-3 border-t border-slate-200 animate-in fade-in duration-150">
                    <BankCardSelect value={tarjetaNombre} onChange={setTarjetaNombre} label="Tarjeta / Banco Emisor (1 pago)" showQuickChips={true} />
                  </div>
                )}

                {esCuotas && (
                  <div className="pt-3 border-t border-slate-200 space-y-3.5 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" /><span>Configuración de Plan en Cuotas</span>
                      </span>
                      <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">Tarjeta de Crédito</span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <BankCardSelect value={tarjetaNombre} onChange={setTarjetaNombre} label="Tarjeta / Banco Emisor (Argentina)" showQuickChips={true} />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label id="field-cuotas" className="block text-xs font-semibold text-slate-700">Cantidad de Cuotas *</label>
                        <span className="text-xs font-bold text-indigo-600">{cuotasTotal} cuota{cuotasTotal > 1 ? 's' : ''}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {COMMON_INSTALLMENTS.map((n) => (
                          <button key={n} type="button" onClick={() => handleCuotasTotalChange(n)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${cuotasTotal === n ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                          >
                            {n} {n === 1 ? 'pago' : 'cuotas'}
                          </button>
                        ))}
                      </div>
                      <FieldError msg={formErrors.cuotas} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Valor por Cuota ({profile.currency || 'ARS'})</label>
                        <input type="number" step="0.01"
                          value={montoPorCuotaInput || (monto && cuotasTotal ? (parseFloat(monto) / cuotasTotal).toFixed(2) : '')}
                          onChange={(e) => handleMontoPorCuotaChange(e.target.value)}
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-indigo-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Vencimiento / Primer Resumen</label>
                        <input type="date" value={fechaPrimerPago}
                          onChange={(e) => { setFechaPrimerPago(e.target.value); setPrimerMesCuota(e.target.value.substring(0, 7)); }}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Descripción */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción / Detalle (Opcional)</label>
                <input type="text" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej: Cuotas sin interés, supermercado mensual..." className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none transition-all" />
              </div>

              {/* Categoría & Subcategoría */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría *</label>
                  <select
                    id="field-categoria"
                    value={categoria && categoria !== 'Ingresos' && categoryMap[categoria] ? categoria : (Object.keys(categoryMap).find(c => c !== 'Ingresos') || '')}
                    onChange={(e) => { handleCategoryChange(e.target.value); if (formErrors.categoria) setFormErrors(p => ({ ...p, categoria: '' })); }}
                    className={`w-full px-3 py-2.5 bg-slate-50 rounded-xl text-xs font-medium focus:ring-2 focus:bg-white focus:outline-none border ${formErrors.categoria ? 'border-red-400 ring-1 ring-red-300' : 'border-slate-300 focus:ring-indigo-500'}`}
                  >
                    {Object.keys(categoryMap).filter((cat) => cat !== 'Ingresos').map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                  <FieldError msg={formErrors.categoria} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subcategoría *</label>
                  <select value={subcategoria} onChange={(e) => setSubcategoria(e.target.value)} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none">
                    {(categoryMap[categoria] || categoryMap[Object.keys(categoryMap).find(c => c !== 'Ingresos') || ''] || []).map((sub) => <option key={sub} value={sub}>{sub}</option>)}
                  </select>
                </div>
              </div>

              {/* Pareja — quien pagó & split */}
              {tipo === 'pareja' && (
                <div className="p-3.5 bg-pink-50/70 border border-pink-200/80 rounded-2xl space-y-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-pink-900 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-pink-600" /><span>¿Quién es el titular o pagó con su tarjeta?</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['user1', 'user2'] as const).map(u => (
                      <button key={u} type="button" onClick={() => setPagadoPor(u)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${pagadoPor === u ? (u === 'user1' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-pink-600 text-white border-pink-600 shadow-xs') : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                      >
                        <User className="w-3.5 h-3.5" /><span>{u === 'user1' ? user1DisplayName : user2DisplayName}</span>
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <label className="block text-[11px] font-semibold text-slate-700">División del gasto entre ambos:</label>
                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      {(['50_50', '60_40', '70_30', '100_user1', '100_user2', 'custom_percent'] as SplitType[]).map(st => (
                        <button key={st} type="button" onClick={() => setSplitType(st)}
                          className={`py-1.5 px-2 rounded-lg font-semibold border text-center transition-all ${splitType === st ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                        >
                          {st === '50_50' ? '50 / 50 (Mitad)' : st === '60_40' ? '60 / 40' : st === '70_30' ? '70 / 30' : st === '100_user1' ? `100% ${user1DisplayName}` : st === '100_user2' ? `100% ${user2DisplayName}` : 'Personalizado %'}
                        </button>
                      ))}
                    </div>
                    {splitType === 'custom_percent' && (
                      <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2 mt-2">
                        <div className="flex justify-between text-xs font-bold text-slate-800">
                          <span>{user1DisplayName}: {user1Percent}%</span>
                          <span>{user2DisplayName}: {user2Percent}%</span>
                        </div>
                        <input type="range" min="0" max="100" value={user1Percent} onChange={(e) => handlePercent1Change(parseInt(e.target.value))} className="w-full accent-pink-600 cursor-pointer" />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Individual — de quién es */}
              {tipo === 'individual' && (
                <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-2xl space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-blue-600" /><span>¿De quién es este gasto personal?</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['user1', 'user2'] as const).map(u => (
                      <button key={u} type="button" onClick={() => setPagadoPor(u)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${pagadoPor === u ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'}`}
                      >
                        {u === 'user1' ? user1DisplayName : user2DisplayName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Fecha */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha del Gasto *</label>
                <input
                  id="field-fecha"
                  type="date" value={fecha}
                  onChange={(e) => { setFecha(e.target.value); if (formErrors.fecha) setFormErrors(p => ({ ...p, fecha: '' })); }}
                  className={`w-full px-3 py-2 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:outline-none border ${formErrors.fecha ? 'border-red-400 ring-1 ring-red-300' : 'border-slate-300 focus:ring-indigo-500'}`}
                />
                <FieldError msg={formErrors.fecha} />
              </div>
            </div>
          )}

          {/* Cuenta / Billetera & Comprobante adjunto */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {wallets.length > 0 && !(tipoTransaccion === 'gasto' && (esCuotas || metodoPago === 'Crédito')) && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-[#6936F5]" />
                  <span>Cuenta / Billetera impactada</span>
                </label>
                <select
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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

            <div className={wallets.length > 0 && !(tipoTransaccion === 'gasto' && (esCuotas || metodoPago === 'Crédito')) ? '' : 'sm:col-span-2'}>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                <span>Comprobante / Ticket (opcional)</span>
              </label>
              {comprobanteUrl ? (
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-purple-50 border border-purple-200 rounded-xl">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={comprobanteUrl}
                      alt="Comprobante"
                      className="w-7 h-7 rounded-md object-cover border border-purple-200 shrink-0"
                    />
                    <span className="text-xs font-semibold text-[#6936F5] truncate">
                      Ticket adjuntado
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isScanningImage}
                      onClick={() => applyScannedImageData(comprobanteUrl, 'image/jpeg', comprobanteUrl)}
                      className="text-[11px] font-bold text-[#6936F5] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      {isScanningImage ? 'Leyendo...' : 'Autocompletar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setComprobanteUrl('')}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ) : (
                <label className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-xl text-xs font-medium text-slate-600 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                  <span>Adjuntar foto del ticket</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {/* ─── FIX 3: Botón submit con estado y spinner ─────────────────── */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3 px-6 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
              isSubmitting
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                : isIncome
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20 active:scale-[0.98]'
                  : 'bg-gradient-to-r from-[#6F2EC5] to-[#7928CA] hover:from-[#5b24a3] hover:to-[#6F2EC5] text-white shadow-lg shadow-purple-500/20 active:scale-[0.98]'
            }`}
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>
                  {editingTransaction
                    ? 'Guardar Cambios'
                    : isIncome ? 'Registrar Ingreso' : 'Registrar Gasto'}
                </span>
              </>
            )}
          </button>

        </form>
      </div>
    </div>
  );
};

export default TransactionModal;
