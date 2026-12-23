import React, { createContext, useContext } from 'react'
import { ChevronLeft, ChevronRight, X, Trash2 } from 'lucide-react'
export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)
export function Icon({ icon: I, tone = '' }) {
  return (
    <span className={'tile ' + tone}>
      <I size={21} />
    </span>
  )
}
export function Page({
  title,
  sub,
  children,
  tone = '',
  action,
  onDismiss,
  wide = false,
}) {
  const { pop, depth, close, page, names, member } = useApp()
  return (
    <section className={'page ' + tone + (wide ? ' wide' : '')}>
      <header className="sheethead">
        {depth > 1 && (
          <button aria-label="返回" className="icon" onClick={pop}>
            <ChevronLeft />
          </button>
        )}
        <div className="grow">
          {[
            'cycle',
            'choose',
            'stats',
            'workout',
            'exercise',
            'food',
            'weight',
            'period',
          ].includes(page) ? (
            <small>
              {names[member]}
              {sub ? ' · ' + sub : ''}
            </small>
          ) : (
            sub && <small>{sub}</small>
          )}
          <h2>{title}</h2>
        </div>
        {action}
        <button className="icon" onClick={onDismiss ?? close} aria-label="关闭">
          <X size={20} />
        </button>
      </header>
      <div className="body">{children}</div>
    </section>
  )
}
export function Row({ icon, tone, title, sub, value, onClick, children }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag className={tone ? 'row ' + tone : 'row'} onClick={onClick}>
      {icon && <Icon icon={icon} tone={tone} />}
      <span className="grow">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      {value && <strong>{value}</strong>}
      {children}
      {onClick && <ChevronRight className="arrow" size={17} />}
    </Tag>
  )
}
export function Delete({ onClick, label = '删除' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="icon del"
      onClick={onClick}
    >
      <Trash2 size={17} />
    </button>
  )
}
export function Metrics({ items }) {
  return (
    <div className="metrics">
      {items.map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  )
}
export function Empty({ children }) {
  return <div className="empty">{children}</div>
}
export function NumberBox({ unit, ...props }) {
  return (
    <label className="num">
      <input
        type="number"
        inputMode="decimal"
        required
        step="0.1"
        min="0.1"
        {...props}
      />
      <span>{unit}</span>
    </label>
  )
}
