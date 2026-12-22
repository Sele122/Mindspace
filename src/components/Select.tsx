'use client'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export type SelectOption = {
  value: string
  label: string
  color?: string
}

export default function Select({
  value,
  onChange,
  options,
  placeholder,
  'aria-label': ariaLabel,
  className = '',
  triggerClassName = 'field select-trigger',
  placement = 'down',
  align = 'left',
  icon,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  'aria-label': string
  className?: string
  triggerClassName?: string
  placement?: 'down' | 'up'
  align?: 'left' | 'right'
  icon?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const selected = options.find((opt) => opt.value === value)
  const displayLabel = selected?.label ?? placeholder ?? ''

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const active =
      menuRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ??
      menuRef.current?.querySelector<HTMLButtonElement>('[role="option"]')
    active?.focus()
  }, [open])

  function choose(next: string) {
    setOpen(false)
    onChange(next)
    triggerRef.current?.focus()
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [],
    )
    if (!items.length) return
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  return (
    <div ref={rootRef} className={`select-wrap ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((prev) => !prev)}
      >
        {icon}
        {selected?.color && <span className="select-dot" style={{ background: selected.color }} />}
        <span className="truncate">{displayLabel}</span>
        <ChevronDown size="0.875rem" className={`select-chevron ${open ? 'is-rotated' : ''}`} />
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="listbox"
          aria-label={ariaLabel}
          className={`select-menu ${placement === 'up' ? 'is-up' : 'is-down'} ${align === 'right' ? 'is-right' : ''}`.trim()}
          onKeyDown={onMenuKeyDown}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className="select-option"
                onClick={() => choose(opt.value)}
              >
                {opt.color && <span className="select-dot" style={{ background: opt.color }} />}
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size="1rem" className="select-check" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
