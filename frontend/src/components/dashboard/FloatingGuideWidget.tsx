'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Crown,
  Layers,
  Pencil,
  Shield,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { SupportedLocale } from '@/lib/types/domain';

export interface GuideStepItem {
  id: string;
  icon: React.ReactNode;
  title: string;
  body: string;
}

export function getGuideSteps(locale: SupportedLocale): GuideStepItem[] {
  if (locale === 'pt') {
    return [
      {
        id: 'create',
        icon: <Layers className="w-4 h-4 text-[var(--accent-light)]" />,
        title: 'Como criar um novo painel',
        body: 'No menu lateral em Sistema de Ticket, clique em "+ Novo Painel". Selecione o canal de destino no topo do editor e clique em "Enviar ao Discord".',
      },
      {
        id: 'edit',
        icon: <Pencil className="w-4 h-4 text-[var(--accent-light)]" />,
        title: 'Editar visualmente e trocar para Select',
        body: 'Clique duas vezes em qualquer texto do canvas para editar ao vivo ou use o lápis do bloco. Na barra superior você alterna entre Botões e Select com um clique.',
      },
      {
        id: 'delete',
        icon: <Trash2 className="w-4 h-4 text-red-400" />,
        title: 'Deletar blocos ou o painel inteiro',
        body: 'Passe o mouse sobre um elemento e clique na lixeira vermelha para removê-lo, ou clique na lixeira no topo do editor para apagar o painel completo.',
      },
      {
        id: 'controls',
        icon: <Shield className="w-4 h-4 text-emerald-400" />,
        title: 'Mensagens padrão e Painel Staff',
        body: 'Personalize as mensagens visuais no Padrão de Mensagens ou configure botões de Assumir, Fechar e Painel Staff exclusivos em cada painel.',
      },
      {
        id: 'save',
        icon: <Undo2 className="w-4 h-4 text-amber-400" />,
        title: 'Desfazer, Voltar Tudo e Salvar',
        body: 'Suas edições ficam em rascunho enquanto você navega entre as abas. Use Desfazer para voltar 1 alteração, Voltar Tudo para descartar ou Salvar quando finalizar.',
      },
      {
        id: 'plans',
        icon: <Crown className="w-4 h-4 text-[#fbbf24]" />,
        title: 'Planos e recursos extras',
        body: 'Planos Plus e Ultra liberam mais painéis, mensagens personalizadas com variáveis, prefixo customizado e histórico de transcripts estendido ou permanente.',
      },
    ];
  }

  if (locale === 'es') {
    return [
      {
        id: 'create',
        icon: <Layers className="w-4 h-4 text-[var(--accent-light)]" />,
        title: 'Cómo crear un panel de tickets',
        body: 'En la barra lateral bajo Sistema de Tickets, haz clic en "+ Nuevo Panel". Elige el canal arriba y presiona "Enviar a Discord".',
      },
      {
        id: 'edit',
        icon: <Pencil className="w-4 h-4 text-[var(--accent-light)]" />,
        title: 'Editar en vivo y cambiar a Select',
        body: 'Haz doble clic en cualquier texto del lienzo o usa el lápiz de cada bloque. Arriba puedes cambiar rápidamente entre Botones y Selector.',
      },
      {
        id: 'delete',
        icon: <Trash2 className="w-4 h-4 text-red-400" />,
        title: 'Eliminar bloques o el panel',
        body: 'Pasa el cursor sobre cualquier elemento para borrarlo o usa la papelera superior para quitar el panel completo.',
      },
      {
        id: 'controls',
        icon: <Shield className="w-4 h-4 text-emerald-400" />,
        title: 'Mensajes base y Panel Staff',
        body: 'Edita visualmente los mensajes por defecto o activa botones y mensajes propios dentro de cada panel.',
      },
      {
        id: 'save',
        icon: <Undo2 className="w-4 h-4 text-amber-400" />,
        title: 'Deshacer, Restablecer y Guardar',
        body: 'Tus cambios quedan pendientes entre pestañas hasta que decidas guardarlos. Puedes deshacer un paso o restablecer todo en cualquier momento.',
      },
      {
        id: 'plans',
        icon: <Crown className="w-4 h-4 text-[#fbbf24]" />,
        title: 'Planes y funciones avanzadas',
        body: 'Los planes Plus y Ultra desbloquean mensajes editables con variables, prefijo propio y retención extendida o permanente.',
      },
    ];
  }

  return [
    {
      id: 'create',
      icon: <Layers className="w-4 h-4 text-[var(--accent-light)]" />,
      title: 'How to create a ticket panel',
      body: 'Under Ticket System in the sidebar, click "+ New Panel". Pick a target channel in the top toolbar and press "Send to Discord".',
    },
    {
      id: 'edit',
      icon: <Pencil className="w-4 h-4 text-[var(--accent-light)]" />,
      title: 'Visual editing and Select toggle',
      body: 'Double-click any text directly on the Discord canvas or click the pencil button. Switch between Buttons and Select Menu with one click in the toolbar.',
    },
    {
      id: 'delete',
      icon: <Trash2 className="w-4 h-4 text-red-400" />,
      title: 'Delete blocks or an entire panel',
      body: 'Hover any block to remove it with the red trash button, or use the top delete action to remove the active panel.',
    },
    {
      id: 'controls',
      icon: <Shield className="w-4 h-4 text-emerald-400" />,
      title: 'Message defaults & Staff Panel',
      body: 'Design default open/close/DM/log messages visually or override Claim, Close & Staff Panel controls inside each ticket panel.',
    },
    {
      id: 'save',
      icon: <Undo2 className="w-4 h-4 text-amber-400" />,
      title: 'Undo, Reset All & Save',
      body: 'Edits remain drafted across tabs until you decide to save. Step back once with Undo, discard everything with Reset All, or commit with Save.',
    },
    {
      id: 'plans',
      icon: <Crown className="w-4 h-4 text-[#fbbf24]" />,
      title: 'Server plans & extended limits',
      body: 'Plus and Ultra unlock custom message templates with placeholders, custom prefixes, extra panels, and 30-day or permanent transcripts.',
    },
  ];
}

interface FloatingGuideWidgetProps {
  open: boolean;
  onToggle: (next: boolean) => void;
  hasUnsavedDock: boolean;
  onNavigatePanels: () => void;
  onNavigatePlans: () => void;
}

export function FloatingGuideWidget({
  open,
  onToggle,
  hasUnsavedDock,
  onNavigatePanels,
  onNavigatePlans,
}: FloatingGuideWidgetProps) {
  const { locale, t } = useApp();
  const [stepIdx, setStepIdx] = useState(0);
  const steps = getGuideSteps(locale);
  const current = steps[stepIdx];

  return (
    <div
      className={`fixed right-5 z-40 flex flex-col items-end gap-2.5 transition-all ${
        hasUnsavedDock ? 'bottom-20' : 'bottom-5'
      }`}
    >
      {open && (
        <div className="leon-card w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl p-4 shadow-2xl space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-light)]">
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-semibold">{t('tutorial.title')}</div>
                <div className="text-[10px] font-mono text-[var(--text-muted)]">
                  {t('tutorial.step_of', { cur: stepIdx + 1, total: steps.length })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggle(false)}
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            {steps.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIdx ? 'w-5 bg-[var(--accent)]' : 'w-1.5 bg-[var(--border-strong)]'
                }`}
              />
            ))}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2">
            <div className="flex items-center gap-2">
              {current.icon}
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                {current.title}
              </h3>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {current.body}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-medium disabled:opacity-40"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>{t('tutorial.prev')}</span>
              </button>
              <button
                type="button"
                disabled={stepIdx === steps.length - 1}
                onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
                className="leon-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-40"
              >
                <span>{t('tutorial.next')}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onNavigatePanels}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 text-[11px] font-medium hover:border-[var(--border-strong)]"
              >
                {t('dash.tab_panels')}
              </button>
              <button
                type="button"
                onClick={onNavigatePlans}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 text-[11px] font-medium hover:border-[var(--border-strong)]"
              >
                {t('dash.tab_plans')}
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => onToggle(!open)}
        className="leon-card inline-flex items-center gap-2 rounded-full border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xl hover:border-[var(--accent)] transition"
      >
        <BookOpen className="w-3.5 h-3.5 text-[var(--accent-light)]" />
        <span>{t('tutorial.fab_label')}</span>
      </button>
    </div>
  );
}