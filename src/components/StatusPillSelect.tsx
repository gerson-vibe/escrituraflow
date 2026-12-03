import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { StageDefinition } from '../types/fiscal';
import { getStageStyle } from '../utils/fiscalHelpers';

interface StatusPillSelectProps {
  value: string;
  stage: StageDefinition;
  onChange: (nextValue: string) => void;
  compact?: boolean;
  fullWidth?: boolean;
}

export function StatusPillSelect({
  value,
  stage,
  onChange,
  compact = true,
  fullWidth = false,
}: StatusPillSelectProps) {
  const [open, setOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 190,
  });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const style = getStageStyle(value);

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      if (!buttonRef.current) return;
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 210;
      const estimatedHeight = (stage.options.length + (stage.allowCustom ? 2 : 0)) * 34 + 44;

      let left = rect.left;
      if (left + menuWidth > window.innerWidth - 12) {
        left = Math.max(12, window.innerWidth - menuWidth - 12);
      }

      let top = rect.bottom + 4;
      if (top + estimatedHeight > window.innerHeight - 12) {
        top = Math.max(12, rect.top - estimatedHeight - 4);
      }

      setCoords({ top, left, width: Math.max(menuWidth, rect.width) });
    };

    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as Node) ||
        buttonRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const handleScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, stage.options.length, stage.allowCustom]);

  const handleSelect = (opt: string) => {
    onChange(opt);
    setOpen(false);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    onChange(trimmed);
    setCustomText('');
    setOpen(false);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={`${stage.label}: ${style.label}`}
        className={`inline-flex items-center justify-between gap-1 rounded-md border font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 whitespace-nowrap ${style.bg} ${style.text} ${style.border} ${
          compact ? 'px-2 py-1 text-[11px] leading-tight min-h-[26px]' : 'px-3 py-2 text-xs min-h-[38px]'
        } ${fullWidth ? 'w-full' : ''}`}
      >
        <span className="truncate max-w-[112px]">{style.label}</span>
        <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={stage.label}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 70,
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xl"
          >
            <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 mb-1 truncate">
              {stage.label}
            </div>
            <div className="max-h-60 overflow-y-auto space-y-0.5">
              {stage.options.map((opt) => {
                const optStyle = getStageStyle(opt);
                const isSelected =
                  (value || 'Pendente').toLowerCase() === opt.toLowerCase();
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/70 text-blue-900 dark:text-blue-200'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className={`inline-block h-2 w-2 rounded-xs border ${optStyle.bg} ${optStyle.border} shrink-0`}
                      />
                      <span className="truncate">{opt}</span>
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {stage.allowCustom && (
              <form
                onSubmit={handleCustomSubmit}
                className="mt-1.5 border-t border-slate-100 dark:border-slate-800 pt-1.5 flex items-center gap-1"
              >
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Nota ou responsável..."
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md bg-slate-900 dark:bg-blue-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  OK
                </button>
              </form>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
