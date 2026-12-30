import React from 'react';
import {X, LogOut, type LucideIcon} from 'lucide-react';
import {AppLogo} from './AppLogo';

export interface DrawerMenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  highlight?: boolean;
}

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  items: DrawerMenuItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onSignOut: () => void;
  signOutLabel?: string;
}

/**
 * Slide-out side navigation drawer contained inside its parent device viewport
 * (either the Desktop Monitor screen or the Mobile Phone screen).
 */
export const SideDrawer: React.FC<SideDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  items,
  activeId,
  onSelect,
  onSignOut,
  signOutLabel = 'Sign Out',
}) => {
  return (
    <div
      className={`absolute inset-0 z-50 transition-opacity duration-200 ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!open}
    >
      {/* Dimmed Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1.5px]"
      />

      {/* Slide-in Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${title} navigation menu`}
        className={`relative h-full w-[268px] max-w-[82%] bg-white shadow-[0_24px_60px_-12px_rgba(15,23,42,0.4)] border-r border-slate-200/80 flex flex-col transform transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-4 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <AppLogo size="md" />
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold text-[var(--tg-primary)] truncate leading-tight">
                {title}
              </p>
              <p className="text-[11px] font-medium text-[#64748B] truncate mt-0.5">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="w-8 h-8 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-200/70 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onClose();
                }}
                className={`w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between gap-3 text-left text-[13px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                    : 'text-[#334155] hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? 'text-[var(--tg-accent)]' : 'text-[#64748B]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      item.highlight && item.count > 0
                        ? 'font-bold text-[#DC2626]'
                        : active
                          ? 'font-bold text-[var(--tg-accent)]'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Drawer Footer */}
        <div className="p-3.5 border-t border-slate-200/80 bg-slate-50/60 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full min-h-[40px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#DC2626] hover:bg-red-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{signOutLabel}</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
