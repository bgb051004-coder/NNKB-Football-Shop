import { useEffect, useId, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from './input';

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/gu, 'd').toLowerCase().trim().replace(/\s+/g, ' ');
const initials = (text) => plain(text).split(/[\s-]+/).map((word) => word[0]).join('');

/** Gõ không dấu hoặc gõ chữ cái đầu ("hn", "hcm") đều tìm được. Mục có tên bắt đầu bằng chữ đã gõ đứng trước. */
function search(options, query, shortName) {
  const wanted = plain(query);
  if (!wanted) return options;
  const rank = (option) => {
    const short = shortName(option);
    if (plain(short).startsWith(wanted) || plain(option).startsWith(wanted)) return 0;
    if (initials(short).startsWith(wanted)) return 1;
    return plain(option).includes(wanted) ? 2 : 3;
  };
  return options.map((option) => [option, rank(option)]).filter(([, score]) => score < 3).sort((a, b) => a[1] - b[1]).map(([option]) => option);
}

const same = (option) => option;

/** Ô chọn một mục trong danh sách dài: bấm là xổ ra, gõ để lọc. Chỉ nhận mục có trong danh sách. */
export function Combobox({ options, value, onChange, shortName = same, emptyText = 'Không tìm thấy.', className, disabled, ...props }) {
  const listId = useId();
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(null);
  const [active, setActive] = useState(0);
  const shown = open ? search(options, query ?? '', shortName) : [];

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function show() {
    if (open || disabled) return;
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  }
  function close() { setOpen(false); setQuery(null); }
  function choose(option) { close(); if (option !== value) onChange(option); }

  function handleBlur() {
    const typed = query === null ? '' : plain(query);
    const match = typed && options.find((option) => plain(option) === typed || plain(shortName(option)) === typed);
    if (match) choose(match); else close();
  }
  function handleKeyDown(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) show();
      else setActive((index) => Math.min(shown.length - 1, Math.max(0, index + (event.key === 'ArrowDown' ? 1 : -1))));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (shown[active]) choose(shown[active]);
    } else if (event.key === 'Escape' && open) close();
  }

  return (
    <div className="relative">
      <Input
        {...props} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
        autoComplete="off" spellCheck={false} disabled={disabled} className={cn(className, 'pr-10')} value={query ?? value}
        onClick={(event) => { if (!open) event.currentTarget.select(); show(); }}
        onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true); }}
        onBlur={handleBlur} onKeyDown={handleKeyDown}
      />
      <ChevronDownIcon aria-hidden="true" className={cn('pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground transition-transform', open && 'rotate-180', disabled && 'opacity-45')} />
      {/* preventDefault khi nhấn chuột để ô nhập không mất focus trước lúc chọn. */}
      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 border bg-popover text-popover-foreground shadow-float" onMouseDown={(event) => event.preventDefault()}>
          <ul ref={listRef} id={listId} role="listbox" className="max-h-44 overflow-y-auto overscroll-contain py-1">
            {shown.map((option, index) => (
              <li key={option} id={`${listId}-${index}`} role="option" aria-selected={option === value} onClick={() => choose(option)} onMouseMove={() => setActive(index)} className={cn('flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm', index === active && 'bg-accent')}>
                {option}{option === value && <CheckIcon aria-hidden="true" className="size-4 shrink-0" />}
              </li>
            ))}
          </ul>
          {!shown.length && <p role="status" className="px-3 pt-1 pb-3 text-sm text-muted-foreground">{emptyText}</p>}
        </div>
      )}
    </div>
  );
}
