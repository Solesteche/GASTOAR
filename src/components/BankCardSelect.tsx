import React, { useState } from 'react';
import { CreditCard, Plus, Star, ChevronUp } from 'lucide-react';
import {
  ARGENTINE_BANKS_AND_CARDS,
  BANK_CATEGORIES_LABEL,
  POPULAR_QUICK_CARDS,
  BankOrCard,
} from '../data/argentineBanks';

interface BankCardSelectProps {
  value: string;
  onChange: (cardName: string) => void;
  label?: string;
  showQuickChips?: boolean;
  favoriteCards?: string[];
  onToggleFavoriteCard?: (cardName: string) => void;
  defaultExpandedCatalog?: boolean;
}

export const BankCardSelect: React.FC<BankCardSelectProps> = ({
  value,
  onChange,
  label = 'Tarjeta de Crédito',
  showQuickChips = true,
  favoriteCards = [],
  onToggleFavoriteCard,
  defaultExpandedCatalog = false,
}) => {
  const [isCustom, setIsCustom] = useState(() => {
    return Boolean(value && !ARGENTINE_BANKS_AND_CARDS.some((b) => b.name === value || b.shortName === value));
  });
  const [showFullCatalog, setShowFullCatalog] = useState(defaultExpandedCatalog);

  const groupedBanks = React.useMemo<Record<string, BankOrCard[]>>(() => {
    const groups: Record<string, BankOrCard[]> = {
      fintech: [],
      digital: [],
      privado: [],
      publico_provincial: [],
      tarjeta_comercial: [],
    };
    ARGENTINE_BANKS_AND_CARDS.forEach((bank) => {
      if (groups[bank.category]) {
        groups[bank.category].push(bank);
      }
    });
    return groups;
  }, []);

  const hasFavorites = favoriteCards.length > 0;
  const visibleQuickCards = hasFavorites
    ? favoriteCards
    : POPULAR_QUICK_CARDS.slice(0, 6);

  const isSelectedFavorite = Boolean(value.trim() && favoriteCards.includes(value.trim()));

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value;
    if (selected === '__CUSTOM__') {
      setIsCustom(true);
      onChange('');
    } else {
      setIsCustom(false);
      onChange(selected);
    }
  };

  return (
    <div className="space-y-2 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        {label && (
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-purple-100 min-w-0">
            {label}
          </label>
        )}
        {!defaultExpandedCatalog && (
          <button
            type="button"
            onClick={() => setShowFullCatalog((prev) => !prev)}
            className="text-[11px] font-bold text-indigo-600 dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
          >
            {showFullCatalog ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Ocultar catálogo</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Otra tarjeta</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Favorite cards (or top 6 popular cards if user hasn't starred any yet) */}
      {showQuickChips && (
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-purple-200/70">
            <Star className={`w-3 h-3 shrink-0 ${hasFavorites ? 'fill-amber-400 text-amber-500' : 'text-amber-400'}`} />
            <span className="leading-snug">
              {hasFavorites
                ? 'Mis tarjetas favoritas:'
                : 'Tarjetas populares (tocá la estrella para fijar las tuyas):'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 py-0.5 min-w-0">
            {visibleQuickCards.map((card) => {
              const isSelected = value === card;
              const isFav = favoriteCards.includes(card);
              const isNaranja = card.includes('Naranja');
              const isMP = card.includes('Mercado Pago');

              return (
                <div
                  key={card}
                  className={`inline-flex items-center max-w-full min-w-0 rounded-lg border text-[11px] font-semibold transition-all overflow-hidden ${
                    isSelected
                      ? isNaranja
                        ? 'bg-orange-500 text-white border-orange-600 shadow-2xs font-bold'
                        : isMP
                          ? 'bg-sky-500 text-white border-sky-600 shadow-2xs font-bold'
                          : 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-bold'
                      : isFav
                        ? 'bg-amber-50/70 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-300/80 dark:border-amber-500/40 hover:bg-amber-100/70'
                        : 'bg-slate-50 dark:bg-[#190731] text-slate-700 dark:text-purple-100 border-slate-200 dark:border-purple-900/50 hover:bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustom(false);
                      onChange(card);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 cursor-pointer min-w-0"
                  >
                    <CreditCard className="w-3 h-3 shrink-0" />
                    <span className="truncate">{card}</span>
                  </button>
                  {onToggleFavoriteCard && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavoriteCard(card);
                      }}
                      className={`pr-2 pl-1 py-1 cursor-pointer transition-colors shrink-0 ${
                        isSelected
                          ? 'text-amber-200 hover:text-white'
                          : isFav
                            ? 'text-amber-500 hover:text-amber-600'
                            : 'text-slate-300 hover:text-amber-500'
                      }`}
                      title={isFav ? `Quitar ${card} de favoritas` : `Guardar ${card} en Mis tarjetas`}
                    >
                      <Star className={`w-3 h-3 ${isFav ? 'fill-amber-400 text-amber-500' : ''}`} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected card indicator if it's not inside the visible quick chips */}
      {!showFullCatalog && value && !visibleQuickCards.includes(value) && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-indigo-50/70 dark:bg-purple-950/50 border border-indigo-200/80 dark:border-purple-800/50 text-xs font-semibold text-indigo-900 dark:text-purple-100 min-w-0 overflow-hidden">
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <CreditCard className="w-3.5 h-3.5 text-indigo-600 dark:text-purple-300 shrink-0" />
            <span className="truncate">{value}</span>
          </span>
          {onToggleFavoriteCard && (
            <button
              type="button"
              onClick={() => onToggleFavoriteCard(value)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
            >
              <Star className={`w-3 h-3 ${isSelectedFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
              <span>{isSelectedFavorite ? 'Favorita' : 'Fijar'}</span>
            </button>
          )}
        </div>
      )}

      {/* Full catalog dropdown & custom card input (hidden behind "+ Otra tarjeta") */}
      {showFullCatalog && (
        <div className="space-y-2 pt-1 animate-in fade-in duration-150 min-w-0 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
            <div className="min-w-0">
              <select
                value={isCustom ? '__CUSTOM__' : value}
                onChange={handleSelectChange}
                className="w-full min-w-0 max-w-full px-3 py-2.5 bg-white dark:bg-[#120524] border border-slate-200 dark:border-purple-900/50 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all cursor-pointer truncate"
              >
                <option value="" disabled>-- Elegir banco/tarjeta (72) --</option>

                {(Object.entries(groupedBanks) as [string, BankOrCard[]][]).map(([categoryKey, banks]) => (
                  <optgroup
                    key={categoryKey}
                    label={BANK_CATEGORIES_LABEL[categoryKey] || categoryKey}
                    className="font-bold text-indigo-900 bg-slate-100"
                  >
                    {banks.map((bank) => (
                      <option
                        key={bank.id}
                        value={bank.name}
                        className="font-normal text-slate-800 bg-white py-1"
                      >
                        {bank.name}
                      </option>
                    ))}
                  </optgroup>
                ))}

                <optgroup label="Otra Entidad / Personalizado" className="font-bold text-slate-700 bg-slate-100">
                  <option value="__CUSTOM__" className="text-slate-900 bg-white font-semibold">
                    + Otra tarjeta o entidad bancaria...
                  </option>
                </optgroup>
              </select>
            </div>

            <div className="flex items-center gap-1.5 min-w-0">
              <input
                type="text"
                value={value}
                onChange={(e) => {
                  setIsCustom(true);
                  onChange(e.target.value);
                }}
                placeholder="O escribí el nombre..."
                className="flex-1 min-w-0 px-3 py-2.5 bg-white dark:bg-[#120524] border border-slate-200 dark:border-purple-900/50 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
              {onToggleFavoriteCard && value.trim() && (
                <button
                  type="button"
                  onClick={() => onToggleFavoriteCard(value.trim())}
                  className={`p-2.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isSelectedFavorite
                      ? 'bg-amber-100 border-amber-300 text-amber-600'
                      : 'bg-slate-50 dark:bg-[#190731] border-slate-200 dark:border-purple-900/50 text-slate-400 hover:text-amber-500'
                  }`}
                  title={isSelectedFavorite ? 'Quitar de Mis tarjetas' : 'Guardar en Mis tarjetas favoritas'}
                >
                  <Star className={`w-4 h-4 ${isSelectedFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
