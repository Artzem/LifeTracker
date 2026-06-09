import React, { useState, useEffect, useCallback, useRef } from 'react'
import { cn } from '@/utils/helpers'

// ── Helpers ───────────────────────────────────────────────────────────────────

function parse24(v: string): { h: number; m: number; pm: boolean } | null {
  if (!v) return null
  const [hStr, mStr] = v.split(':')
  const h24 = parseInt(hStr, 10)
  const m   = parseInt(mStr, 10)
  if (isNaN(h24) || isNaN(m)) return null
  return { h: h24 % 12 || 12, m, pm: h24 >= 12 }
}

function to24(h: number, m: number, pm: boolean): string {
  const hh = (h % 12) + (pm ? 12 : 0)
  return `${String(hh).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function wrapH(h: number, d: number): number {
  return ((h - 1 + d + 12) % 12) + 1
}

function wrapM(m: number, d: number): number {
  return ((m + d) % 60 + 60) % 60
}

// ── Component ─────────────────────────────────────────────────────────────────

interface Props {
  value: string                  // '' | 'HH:mm'
  onChange: (v: string) => void
  className?: string
}

export const TimeScrollInput: React.FC<Props> = ({ value, onChange, className }) => {
  const parsed = parse24(value)
  const [isSet, setIsSet]   = useState(!!parsed)
  const [h,  setH]          = useState(parsed?.h  ?? 9)
  const [m,  setM]          = useState(parsed?.m  ?? 0)
  const [pm, setPm]         = useState(parsed?.pm ?? false)
  const [hText, setHText]   = useState(parsed ? String(parsed.h)               : '9')
  const [mText, setMText]   = useState(parsed ? String(parsed.m).padStart(2,'0') : '00')

  // Sync when parent updates value externally
  useEffect(() => {
    const p = parse24(value)
    if (p) {
      setIsSet(true)
      setH(p.h);  setM(p.m);  setPm(p.pm)
      setHText(String(p.h)); setMText(String(p.m).padStart(2, '0'))
    } else {
      setIsSet(false)
    }
  }, [value])

  const emit = useCallback((nh: number, nm: number, npm: boolean) => {
    onChange(to24(nh, nm, npm))
  }, [onChange])

  const adjH = useCallback((d: number) => {
    const nh = wrapH(h, d)
    setH(nh); setHText(String(nh)); emit(nh, m, pm)
  }, [h, m, pm, emit])

  const adjM = useCallback((d: number) => {
    const nm = wrapM(m, d)
    setM(nm); setMText(String(nm).padStart(2, '0')); emit(h, nm, pm)
  }, [h, m, pm, emit])

  const activate = () => {
    setIsSet(true)
    emit(h, m, pm)
  }

  // Wheel: scroll to adjust (Shift = hours, plain = minutes by 5)
  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    if (!isSet) activate()
    if (e.shiftKey) adjH(e.deltaY < 0 ? 1 : -1)
    else            adjM(e.deltaY < 0 ? 5 : -5)
  }

  // Touch drag: swipe up/down to adjust minutes
  const touchY = useRef(0)
  const onTouchStart = (e: React.TouchEvent) => { touchY.current = e.touches[0].clientY }
  const onTouchMove  = (e: React.TouchEvent) => {
    const dy = touchY.current - e.touches[0].clientY
    if (Math.abs(dy) >= 16) {
      if (!isSet) activate()
      adjM(dy > 0 ? 5 : -5)
      touchY.current = e.touches[0].clientY
    }
  }

  // ── Empty state ─────────────────────────────────────────────────────────────

  if (!isSet) return (
    <button
      type="button"
      onClick={activate}
      onWheel={e => { e.preventDefault(); activate() }}
      className={cn(
        'text-xs text-slate-400 dark:text-slate-500 italic bg-slate-50 dark:bg-slate-800',
        'rounded px-2 py-1 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/20 transition-colors',
        className,
      )}
    >
      + time
    </button>
  )

  // ── Filled state ────────────────────────────────────────────────────────────

  return (
    <div
      onWheel={onWheel}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      title="Scroll to adjust minutes · Shift+scroll for hours"
      className={cn(
        'flex items-center bg-slate-50 dark:bg-slate-800 rounded overflow-hidden text-xs group/tsi',
        className,
      )}
    >
      {/* Hour */}
      <div className="flex flex-col items-center">
        <button type="button" tabIndex={-1} onClick={() => adjH(1)}
          className="px-1 py-0.5 text-[8px] leading-none text-slate-300 hover:text-violet-500 dark:hover:text-violet-400 transition-colors w-full text-center">
          ▲
        </button>
        <input
          type="text"
          inputMode="numeric"
          value={hText}
          onFocus={e => e.target.select()}
          onChange={e => {
            const s = e.target.value.replace(/\D/g, '').slice(0, 2)
            setHText(s)
            const n = parseInt(s, 10)
            if (n >= 1 && n <= 12) { setH(n); emit(n, m, pm) }
          }}
          onBlur={() => {
            const n   = parseInt(hText, 10)
            const nh  = isNaN(n) ? h : Math.max(1, Math.min(12, n || 1))
            setH(nh); setHText(String(nh)); emit(nh, m, pm)
          }}
          onKeyDown={e => {
            if (e.key === 'ArrowUp')   { e.preventDefault(); adjH(1)  }
            if (e.key === 'ArrowDown') { e.preventDefault(); adjH(-1) }
          }}
          className="w-6 text-center font-semibold text-slate-700 dark:text-slate-200 bg-transparent outline-none pl-1"
        />
        <button type="button" tabIndex={-1} onClick={() => adjH(-1)}
          className="px-1 py-0.5 text-[8px] leading-none text-slate-300 hover:text-violet-500 dark:hover:text-violet-400 transition-colors w-full text-center">
          ▼
        </button>
      </div>

      <span className="text-slate-400 font-bold pb-px">:</span>

      {/* Minute */}
      <div className="flex flex-col items-center">
        <button type="button" tabIndex={-1} onClick={() => adjM(5)}
          className="px-1 py-0.5 text-[8px] leading-none text-slate-300 hover:text-violet-500 dark:hover:text-violet-400 transition-colors w-full text-center">
          ▲
        </button>
        <input
          type="text"
          inputMode="numeric"
          value={mText}
          onFocus={e => e.target.select()}
          onChange={e => {
            const s = e.target.value.replace(/\D/g, '').slice(0, 2)
            setMText(s)
            if (s.length === 2) {
              const n = parseInt(s, 10)
              if (n >= 0 && n <= 59) { setM(n); emit(h, n, pm) }
            }
          }}
          onBlur={() => {
            const n  = parseInt(mText, 10)
            const nm = isNaN(n) ? m : Math.max(0, Math.min(59, n))
            setM(nm); setMText(String(nm).padStart(2, '0')); emit(h, nm, pm)
          }}
          onKeyDown={e => {
            if (e.key === 'ArrowUp')   { e.preventDefault(); adjM(5)  }
            if (e.key === 'ArrowDown') { e.preventDefault(); adjM(-5) }
          }}
          className="w-7 text-center font-semibold text-slate-700 dark:text-slate-200 bg-transparent outline-none pr-0.5"
        />
        <button type="button" tabIndex={-1} onClick={() => adjM(-5)}
          className="px-1 py-0.5 text-[8px] leading-none text-slate-300 hover:text-violet-500 dark:hover:text-violet-400 transition-colors w-full text-center">
          ▼
        </button>
      </div>

      {/* AM / PM */}
      <button
        type="button"
        onClick={() => { const npm = !pm; setPm(npm); emit(h, m, npm) }}
        className="text-[10px] font-bold text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/40 hover:bg-violet-200 dark:hover:bg-violet-900/60 px-1.5 self-stretch flex items-center transition-colors border-l border-violet-200 dark:border-violet-800/50"
      >
        {pm ? 'PM' : 'AM'}
      </button>

      {/* Clear */}
      <button
        type="button"
        onClick={() => { setIsSet(false); onChange('') }}
        className="text-[10px] text-slate-300 hover:text-rose-400 px-1 self-stretch flex items-center opacity-0 group-hover/tsi:opacity-100 transition-opacity"
        title="Clear time"
      >
        ×
      </button>
    </div>
  )
}
