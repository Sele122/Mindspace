import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
export default function Dialog({
  label,
  close,
  children,
}: {
  label: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [closing, setClosing] = useState(false)
  function dismiss() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) close()
    else setClosing(true)
  }
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    d.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => d.close()
  }, [])
  useEffect(() => {
    if (!closing) return
    const dialog = ref.current!
    const exit = dialog
      .getAnimations()
      .find((a) => a instanceof CSSAnimation && a.animationName === 'dismiss')
    if (!exit) return close()
    exit.addEventListener('finish', close)
    exit.addEventListener('cancel', close)
    return () => {
      exit.removeEventListener('finish', close)
      exit.removeEventListener('cancel', close)
    }
  }, [closing, close])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      data-closing={closing || undefined}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div className="dialog">
        <div className="row mb-5">
          <h2>{label}</h2>
          <button className="icon" onClick={dismiss} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
