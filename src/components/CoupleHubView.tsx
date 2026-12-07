import React, { useState } from 'react';
import {
  BellRing,
  Check,
  Copy,
  History,
  Home,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import type { HouseholdState, PartnerProfile } from '../types/household.ts';

interface CoupleHubViewProps {
  state: HouseholdState;
  onSwitchPartner: (partnerId: string) => void;
  onUpdatePartner: (partnerId: string, patch: Partial<PartnerProfile>) => void;
  onUpdateHouseholdName: (name: string) => void;
  onSimulatePartner: (mode: 'consume' | 'buy' | 'antojo') => void;
  onCopyInvite: () => void;
  onResetDemo: () => void;
}

const AVATAR_CHOICES = ['👩🏻', '🧑🏻', '👱‍♀️', '🧔🏻', '👩🏽‍🦱', '👨🏽', '🦊', '🐻'];

function formatTimeAgo(ts: number): string {
  const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return 'hace instantes';
  const min = Math.floor(sec / 60);
  if (min < 60) return `hace ${min} min`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  return `hace ${Math.floor(hrs / 24)} d`;
}

export const CoupleHubView: React.FC<CoupleHubViewProps> = ({
  state,
  onSwitchPartner,
  onUpdatePartner,
  onUpdateHouseholdName,
  onSimulatePartner,
  onCopyInvite,
  onResetDemo,
}) => {
  const [editingHome, setEditingHome] = useState(false);
  const [homeDraft, setHomeDraft] = useState(state.householdName);
  const [confirmReset, setConfirmReset] = useState(false);

  const otherPartner =
    state.partners.find((p) => p.id !== state.activePartnerId) ?? state.partners[1];

  return (
    <div className="space-y-4 pb-24">
      {/* Tarjeta de Hogar Compartido */}
      <section className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4 shadow-md space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-100">
              <Home className="w-3.5 h-3.5" />
              Hogar sincronizado
            </span>
            {editingHome ? (
              <div className="flex items-center gap-1.5 mt-1">
                <input
                  type="text"
                  value={homeDraft}
                  onChange={(e) => setHomeDraft(e.target.value)}
                  className="rounded-xl bg-white/20 text-white placeholder:text-white/60 px-2.5 py-1 text-sm font-bold focus:outline-none ring-1 ring-white/50 w-full"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (homeDraft.trim()) onUpdateHouseholdName(homeDraft.trim());
                    setEditingHome(false);
                  }}
                  className="p-1.5 rounded-xl bg-white text-emerald-700 font-bold"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setHomeDraft(state.householdName);
                  setEditingHome(true);
                }}
                className="block text-left text-xl font-black tracking-tight hover:underline"
              >
                {state.householdName} ✎
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onCopyInvite}
            className="px-3 py-1.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/25 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition shrink-0"
          >
            <span>{state.inviteCode}</span>
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-xs text-emerald-50/90 leading-relaxed">
          Ambos comparten el mismo inventario y lista del súper. Puedes cambiar quién está usando la app arriba o abrir 2 pestañas a la vez para probar la sincronización en vivo.
        </p>
      </section>

      {/* Perfiles editables de la pareja */}
      <section className="space-y-2">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-1">
          Integrantes de la pareja (personalízalos)
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          {state.partners.map((partner) => {
            const isActive = partner.id === state.activePartnerId;
            return (
              <div
                key={partner.id}
                className={`rounded-3xl p-3.5 border transition space-y-2.5 ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{partner.avatar}</span>
                  <button
                    type="button"
                    onClick={() => onSwitchPartner(partner.id)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold transition ${
                      isActive
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isActive ? 'Activo ahora' : 'Usar perfil'}
                  </button>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={partner.name}
                    onChange={(e) =>
                      onUpdatePartner(partner.id, { name: e.target.value })
                    }
                    className="w-full mt-0.5 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex gap-1 overflow-x-auto no-scrollbar pt-0.5">
                  {AVATAR_CHOICES.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => onUpdatePartner(partner.id, { avatar: av })}
                      className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center shrink-0 ${
                        partner.avatar === av
                          ? 'bg-emerald-100 dark:bg-emerald-500/25 ring-1 ring-emerald-500'
                          : 'bg-stone-100 dark:bg-slate-800'
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Simulador interactivo de acciones de la pareja */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BellRing className="w-4 h-4 text-amber-500 shrink-0" />
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              Probar aviso en vivo de {otherPartner.avatar} {otherPartner.name}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Simula lo que pasa cuando tu pareja mueve el inventario desde su celular
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => onSimulatePartner('consume')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-stone-50 dark:bg-slate-800/80 hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-700 text-left text-xs font-bold text-slate-800 dark:text-slate-200 active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-rose-500 shrink-0" />
              <span>Simular que {otherPartner.name} descontó algo en casa</span>
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400">Probar →</span>
          </button>

          <button
            type="button"
            onClick={() => onSimulatePartner('buy')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-stone-50 dark:bg-slate-800/80 hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-700 text-left text-xs font-bold text-slate-800 dark:text-slate-200 active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Simular que {otherPartner.name} compró algo del súper</span>
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400">Probar →</span>
          </button>

          <button
            type="button"
            onClick={() => onSimulatePartner('antojo')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-stone-50 dark:bg-slate-800/80 hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-700 text-left text-xs font-bold text-slate-800 dark:text-slate-200 active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-500 shrink-0" />
              <span>Simular que {otherPartner.name} anotó un antojo</span>
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400">Probar →</span>
          </button>
        </div>
      </section>

      {/* Historial compartido */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" />
            Movimientos recientes en casa
          </h3>
          <span className="text-[11px] text-slate-400">
            {state.activities.length} registros
          </span>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 divide-y divide-stone-100 dark:divide-slate-800 overflow-hidden">
          {state.activities.slice(0, 15).map((act) => (
            <div key={act.id} className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
              <div className="w-8 h-8 rounded-2xl bg-stone-100 dark:bg-slate-800 flex items-center justify-center text-base shrink-0">
                {act.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-slate-700 dark:text-slate-200 leading-snug">
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {act.actorAvatar} {act.actorName}
                  </span>{' '}
                  {act.message}
                </p>
                <span className="text-[10px] text-slate-400">
                  {formatTimeAgo(act.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Restaurar demo */}
      <div className="pt-2 text-center">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-rose-500"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Restaurar inventario de demostración</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 px-3 py-2 rounded-2xl">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
              ¿Reiniciar datos de prueba?
            </span>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                setConfirmReset(false);
              }}
              className="px-2.5 py-1 rounded-xl bg-rose-600 text-white text-xs font-bold"
            >
              Sí, reiniciar
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2 py-1 text-xs font-semibold text-slate-500"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
