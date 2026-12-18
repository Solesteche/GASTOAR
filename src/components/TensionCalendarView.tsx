import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Calendar,
  Wallet,
} from 'lucide-react';
import {
  CashFlowEngine,
  ScheduledPayment,
  TensionCalendarDay,
} from '../CashFlowEngine';
import { Transaction, Vencimiento } from '../types';

interface TensionCalendarViewProps {
  transactions: Transaction[];
  currentBalance: number;
  vencimientos?: Vencimiento[];
  extraScheduled?: ScheduledPayment[];
  lowBalanceThreshold?: number;
  customPaydayDay?: number | null;
}

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function formatCompactMoney(val: number): string {
  const abs = Math.abs(Math.round(val));
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${Math.round(abs / 1_000)}k`;
  }
  return `${sign}$${abs}`;
}

function formatFullArs(val: number): string {
  const abs = Math.round(Math.abs(val));
  return `${val < 0 ? '- ' : ''}$ ${abs.toLocaleString('es-AR')}`;
}

export const TensionCalendarView: React.FC<TensionCalendarViewProps> = ({
  transactions = [],
  currentBalance = 0,
  vencimientos = [],
  extraScheduled = [],
  lowBalanceThreshold = 50000,
  customPaydayDay = null,
}) => {
  const [monthOffset, setMonthOffset] = useState<number>(0);

  const targetDate = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  }, [monthOffset]);

  const allCommitments = useMemo(
    () => CashFlowEngine.collectAllCommitments(transactions, vencimientos, extraScheduled),
    [transactions, vencimientos, extraScheduled]
  );

  const calendarMonth = useMemo(() => {
    return CashFlowEngine.buildTensionCalendar(
      transactions,
      currentBalance,
      allCommitments,
      targetDate.getFullYear(),
      targetDate.getMonth(),
      { lowBalanceThreshold, customPaydayDay }
    );
  }, [transactions, currentBalance, allCommitments, targetDate, lowBalanceThreshold, customPaydayDay]);

  const defaultSelectedDay = useMemo(() => {
    return (
      calendarMonth.days.find(d => d.isToday) ||
      calendarMonth.lowestDay ||
      calendarMonth.days.find(d => !d.isPast) ||
      calendarMonth.days[0] ||
      null
    );
  }, [calendarMonth]);

  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDateStr(defaultSelectedDay?.date || null);
  }, [calendarMonth.year, calendarMonth.month, defaultSelectedDay?.date]);

  const selectedDay: TensionCalendarDay | null = useMemo(() => {
    if (!selectedDateStr) return defaultSelectedDay;
    return calendarMonth.days.find(d => d.date === selectedDateStr) || defaultSelectedDay;
  }, [calendarMonth.days, selectedDateStr, defaultSelectedDay]);

  return (
    <div className="space-y-4">
      {/* Header & Month Selector */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-[#6A35E1]" />
              <span>Calendario de tensión mensual</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cada día proyectado según tu saldo, consumo habitual, cobros, vencimientos y cuotas
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setMonthOffset(m => Math.max(0, m - 1))}
              disabled={monthOffset === 0}
              className="p-2 rounded-xl text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
              title="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-extrabold text-slate-800 min-w-[120px] text-center whitespace-nowrap">
              {calendarMonth.monthLabel}
            </span>
            <button
              type="button"
              onClick={() => setMonthOffset(m => Math.min(2, m + 1))}
              disabled={monthOffset >= 2}
              className="p-2 rounded-xl text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
              title="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary strip: En qué semana te vas a ahorcar */}
        {calendarMonth.tightestWeek && (
          <div
            className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
              calendarMonth.tightestWeek.worstTension === 'critical'
                ? 'bg-rose-50/90 border-rose-200 text-rose-950'
                : calendarMonth.tightestWeek.worstTension === 'warning'
                ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex items-start sm:items-center gap-2.5">
              {calendarMonth.tightestWeek.worstTension === 'critical' ? (
                <AlertOctagon className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
              ) : calendarMonth.tightestWeek.worstTension === 'warning' ? (
                <AlertTriangle className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div>
                <p className="font-extrabold">
                  {calendarMonth.tightestWeek.worstTension === 'critical'
                    ? `Semana más crítica: ${calendarMonth.tightestWeek.rangeLabel}`
                    : calendarMonth.tightestWeek.worstTension === 'warning'
                    ? `Semana más ajustada: ${calendarMonth.tightestWeek.rangeLabel}`
                    : 'Mes sin tensión financiera crítica'}
                </p>
                <p className="text-[11px] opacity-85 tabular-nums">
                  Mínimo proyectado en esa semana: <strong>{formatFullArs(calendarMonth.tightestWeek.minBalance)}</strong>
                  {calendarMonth.tightestWeek.commitmentsTotal > 0 &&
                    ` · Compromisos en esa semana: ${formatFullArs(calendarMonth.tightestWeek.commitmentsTotal)}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-bold shrink-0 tabular-nums">
              <span className="text-emerald-700">{calendarMonth.safeDaysCount} verdes</span>
              <span className="text-amber-700">{calendarMonth.warningDaysCount} amarillos</span>
              <span className="text-rose-700">{calendarMonth.criticalDaysCount} rojos</span>
            </div>
          </div>
        )}

        {/* Week-by-week strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {calendarMonth.weeks.map(w => {
            const isCrit = w.worstTension === 'critical';
            const isWarn = w.worstTension === 'warning';
            const isPast = w.worstTension === 'past';
            return (
              <div
                key={w.weekIndex}
                className={`p-2.5 rounded-2xl border text-xs ${
                  isPast
                    ? 'bg-slate-50 border-slate-200/70 text-slate-400'
                    : isCrit
                    ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                    : isWarn
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold opacity-80">
                  <span>Sem {w.weekIndex}</span>
                  <span>{w.rangeLabel}</span>
                </div>
                <div className="text-xs font-black tabular-nums mt-1">
                  {isPast ? 'Pasada' : formatFullArs(w.minBalance)}
                </div>
                <div className="text-[10px] font-semibold mt-0.5">
                  {isPast
                    ? 'Transcurrida'
                    : isCrit
                    ? 'Crítica'
                    : isWarn
                    ? 'Ajustada'
                    : 'Holgada'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend (Accessible: Color + Label + Icon) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-600 pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
            <span>Verde: Holgado (&gt; {formatCompactMoney(calendarMonth.yellowThreshold)})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-400 inline-block" />
            <span>Amarillo: Ajustado (≤ {formatCompactMoney(calendarMonth.yellowThreshold)})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-rose-500 inline-block" />
            <span>Rojo: Crítico / Negativo</span>
          </div>
        </div>

        {/* Monthly Grid */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
            {WEEKDAY_HEADERS.map(h => (
              <div key={h} className="text-[10.5px] sm:text-xs font-bold text-slate-500 py-1">
                {h}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: calendarMonth.leadingEmptyCells }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[58px] sm:min-h-[70px] rounded-xl bg-slate-50/50" />
            ))}

            {calendarMonth.days.map(day => {
              const isSelected = selectedDay?.date === day.date;
              const expenseCount = day.scheduledPayments.filter(p => p.type === 'expense').length;

              const colorClasses =
                day.tension === 'past'
                  ? 'bg-slate-50 border-slate-200/70 text-slate-400'
                  : day.tension === 'critical'
                  ? 'bg-rose-50 border-rose-300 text-rose-950 hover:bg-rose-100/80'
                  : day.tension === 'warning'
                  ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100/80'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950 hover:bg-emerald-100/70';

              const statusTag =
                day.tension === 'critical'
                  ? '!'
                  : day.tension === 'warning'
                  ? '•'
                  : day.tension === 'safe'
                  ? '✓'
                  : '';

              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDateStr(day.date)}
                  className={`min-h-[58px] sm:min-h-[70px] p-1 sm:p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer relative ${colorClasses} ${
                    isSelected ? 'ring-2 ring-[#6A35E1] ring-offset-1 shadow-sm' : ''
                  } ${day.isToday ? 'border-2 border-[#6A35E1]' : ''}`}
                >
                  <div className="flex items-center justify-between w-full gap-0.5">
                    <span className={`text-[11px] sm:text-xs font-extrabold tabular-nums ${day.isToday ? 'text-[#6A35E1]' : ''}`}>
                      {day.dayNumber}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {day.isPayday && !day.isPast && (
                        <span className="text-[9px] font-black text-emerald-700" title="Día de cobro">
                          +$
                        </span>
                      )}
                      {expenseCount > 0 && (
                        <span
                          className="text-[9px] font-black px-1 rounded bg-white/80 text-slate-700 border border-slate-200/80"
                          title={`${expenseCount} compromiso(s)`}
                        >
                          {expenseCount}
                        </span>
                      )}
                      {!day.isPast && (
                        <span
                          aria-hidden="true"
                          className={`text-[9px] font-black ${
                            day.tension === 'critical'
                              ? 'text-rose-700'
                              : day.tension === 'warning'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {statusTag}
                        </span>
                      )}
                    </div>
                  </div>

                  {!day.isPast ? (
                    <span className="text-[9.5px] sm:text-[11px] font-black tabular-nums truncate w-full leading-tight">
                      {formatCompactMoney(day.balance)}
                    </span>
                  ) : (
                    <span className="text-[9px] text-slate-400 leading-tight">—</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Day Inspector */}
      {selectedDay && (
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
                <span>{selectedDay.isToday ? 'Hoy' : selectedDay.isPast ? 'Día pasado' : 'Proyección diaria'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {selectedDay.tension === 'critical'
                    ? 'Tensión crítica (Rojo)'
                    : selectedDay.tension === 'warning'
                    ? 'Margen ajustado (Amarillo)'
                    : selectedDay.tension === 'safe'
                    ? 'Margen holgado (Verde)'
                    : 'Histórico'}
                </span>
              </div>
              <h4 className="text-base font-black text-slate-900 mt-0.5">{selectedDay.dayLabel}</h4>
            </div>

            <div className="text-right">
              <span className="text-[11px] text-slate-500 block font-semibold">Saldo proyectado al cierre</span>
              <span
                className={`text-lg font-black tabular-nums ${
                  selectedDay.balance <= 0
                    ? 'text-rose-600'
                    : selectedDay.tension === 'warning'
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                {formatFullArs(selectedDay.balance)}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600">{selectedDay.tensionReason}</p>

          {!selectedDay.isPast && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="text-[11px] text-slate-500 block">Ingresos esperados</span>
                <span className="font-black text-emerald-700 tabular-nums">
                  + {formatFullArs(selectedDay.dailyIncome)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="text-[11px] text-slate-500 block">Gastos proyectados (total)</span>
                <span className="font-black text-rose-600 tabular-nums">
                  − {formatFullArs(selectedDay.dailyExpense)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 col-span-2 sm:col-span-1">
                <span className="text-[11px] text-slate-500 block">Compromisos del día</span>
                <span className="font-black text-slate-800 tabular-nums">
                  {selectedDay.scheduledPayments.length}
                </span>
              </div>
            </div>
          )}

          {selectedDay.scheduledPayments.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
              {selectedDay.scheduledPayments.map(p => (
                <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Wallet className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-bold text-slate-800 truncate">{p.label}</span>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      · {p.sourceType === 'cuota' ? 'Cuota' : p.type === 'income' ? 'Ingreso' : 'Vencimiento'}
                    </span>
                  </div>
                  <span className={`font-black tabular-nums shrink-0 ${p.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {p.type === 'income' ? '+' : '−'} {formatFullArs(p.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TensionCalendarView;
