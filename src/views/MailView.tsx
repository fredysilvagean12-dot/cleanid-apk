import React, { useState } from 'react';
import {
  Mail,
  Copy,
  RefreshCw,
  Trash2,
  Plus,
  KeyRound,
  Inbox,
  ChevronDown,
  ChevronUp,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import type { GuerrillaMailbox, GuerrillaMessage } from '../services/mailTm';
import { copyToClipboard } from '../services/cleanIdBridge';
import { formatRelativeTime } from '../utils/privacyScore';

interface MailViewProps {
  mailbox: GuerrillaMailbox | null;
  messages: GuerrillaMessage[];
  latestOtp: string | null;
  secondsToRefresh: number;
  isCreating: boolean;
  isRefreshing: boolean;
  isDestroying: boolean;
  mailError: string | null;
  onCreateMailbox: () => void;
  onRefreshInbox: () => void;
  onDestroyAndReset: () => void;
  onNotify: (msg: string) => void;
}

export const MailView: React.FC<MailViewProps> = ({
  mailbox,
  messages,
  latestOtp,
  secondsToRefresh,
  isCreating,
  isRefreshing,
  isDestroying,
  mailError,
  onCreateMailbox,
  onRefreshInbox,
  onDestroyAndReset,
  onNotify,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyToClipboard(text);
    onNotify(ok ? `${label} copiado.` : 'No se pudo copiar.');
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-3 animate-fade-up">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[19px] font-bold text-white">Correo Virgen</h1>
          <p className="text-[11.5px] text-slate-400">
            Buzón real Guerrilla Mail · Auto-refresco cada 8 s · 100% local
          </p>
        </div>
        {mailbox && (
          <button
            type="button"
            onClick={onRefreshInbox}
            disabled={isRefreshing}
            className="flex h-9 items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-medium text-cyan-300 disabled:opacity-50"
            aria-label="Actualizar bandeja"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            <span>{secondsToRefresh}s</span>
          </button>
        )}
      </header>

      {/* Active Mailbox Card */}
      {!mailbox ? (
        <section className="glass-card-strong p-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/35">
            <Mail className="h-7 w-7" />
          </div>
          <h2 className="mt-3 text-[16px] font-bold text-white">
            Genera tu buzón desechable
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-slate-400">
            Crea un correo real aleatorio vía{' '}
            <span className="text-cyan-300">api.guerrillamail.com</span> con un
            toque. Su token de sesión se guarda únicamente en tu dispositivo.
          </p>
          <button
            type="button"
            onClick={onCreateMailbox}
            disabled={isCreating}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3.5 text-[13.5px] font-bold text-slate-950 shadow-lg shadow-emerald-950/50 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {isCreating ? 'Creando buzón en Guerrilla Mail…' : 'Generar Correo Virgen'}
          </button>
        </section>
      ) : (
        <section className="glass-card-strong p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Buzón Activo
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(mailbox.createdAt)}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0B0F14] px-3 py-2.5">
            <span className="min-w-0 flex-1 select-all break-all font-mono text-[13px] font-semibold text-cyan-200">
              {mailbox.address}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy(mailbox.address, 'Correo virgen')}
              className="flex h-9 shrink-0 items-center gap-1 rounded-lg bg-cyan-500/18 px-2.5 text-[11.5px] font-semibold text-cyan-300 ring-1 ring-cyan-500/35 active:scale-95 transition-transform"
            >
              <Copy className="h-3.5 w-3.5" />
              Copiar
            </button>
          </div>

          <button
            type="button"
            onClick={onDestroyAndReset}
            disabled={isDestroying}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/14 py-2.5 text-[12.5px] font-bold text-rose-300 active:scale-[0.98] transition-transform disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {isDestroying
              ? 'Destruyendo identidad…'
              : 'Destruir Identidad y Reiniciar'}
          </button>
        </section>
      )}

      {/* Big OTP Banner */}
      {latestOtp && (
        <section className="rounded-2xl border border-emerald-400/50 bg-gradient-to-br from-emerald-500/20 via-[#0E1E22] to-cyan-500/15 p-4 text-center shadow-lg shadow-emerald-950/50">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            <KeyRound className="h-3.5 w-3.5" />
            Código OTP detectado
          </div>
          <div className="mt-2 font-mono text-[38px] font-extrabold tracking-[0.22em] text-white leading-none">
            {latestOtp}
          </div>
          <button
            type="button"
            onClick={() => void handleCopy(latestOtp, `Código ${latestOtp}`)}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-[14px] font-extrabold text-slate-950 active:scale-[0.98] transition-transform"
          >
            <Copy className="h-4 w-4" />
            Copiar código
          </button>
        </section>
      )}

      {mailError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-400/60 bg-[#241A06] px-3 py-2.5 text-[11.5px] font-medium leading-snug text-amber-100 shadow-lg shadow-black/30"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="min-w-0 flex-1 break-words">{mailError}</span>
        </div>
      )}

      {/* Inbox Messages */}
      {mailbox && (
        <section className="glass-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-cyan-400" />
              <h2 className="text-[13.5px] font-semibold text-white">
                Bandeja en tiempo real ({messages.length})
              </h2>
            </div>
            <span className="text-[10px] text-slate-400">
              Próx. en {secondsToRefresh}s
            </span>
          </div>

          {messages.length === 0 ? (
            <div className="py-8 text-center">
              <Mail className="mx-auto h-8 w-8 text-slate-600" />
              <p className="mt-2 text-[12.5px] font-medium text-slate-300">
                Esperando correos…
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Usa el correo de arriba para registrarte. Los códigos de 4 a 8
                dígitos aparecerán automáticamente aquí.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {messages.map((msg) => {
                const isOpen = expandedId === msg.id;
                return (
                  <article
                    key={msg.id}
                    className="rounded-xl border border-slate-800 bg-[#0B0F14]/90 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : msg.id)}
                      className="flex w-full items-start justify-between gap-2 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-semibold text-white">
                          {msg.subject}
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-400">
                          {msg.fromName
                            ? `${msg.fromName} <${msg.fromAddress}>`
                            : msg.fromAddress}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>

                    {msg.otpCode && (
                      <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-2">
                        <span className="font-mono text-[16px] font-bold tracking-widest text-emerald-300">
                          {msg.otpCode}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(msg.otpCode!, `Código ${msg.otpCode}`)
                          }
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950"
                        >
                          Copiar código
                        </button>
                      </div>
                    )}

                    {isOpen ? (
                      <p className="mt-2.5 whitespace-pre-wrap break-words border-t border-slate-800 pt-2 text-[11.5px] leading-relaxed text-slate-300">
                        {msg.text || msg.intro}
                      </p>
                    ) : (
                      <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-400">
                        {msg.intro || msg.text}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
