import React, { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarDays,
} from 'lucide-react'
import { grid, move, pad, times, md, week } from './model'
import { Page, useApp } from './ui'

export const dateLabel = (key) => key.slice(0, 4) + '年' + md(key)

export function DateField({ value, onChange }) {
  const { push } = useApp()
  return (
    <label>
      纪念日期
      <button
        type="button"
        className="date-field"
        aria-label="纪念日期"
        onClick={() => push('datePicker', { value, onChange })}
      >
        <CalendarDays size={19} />
        {dateLabel(value)}
        <span>{week(value)}</span>
        <ChevronRight size={17} />
      </button>
    </label>
  )
}

export function DatePicker({ value, onChange }) {
  const { today, month, setMonth, pop } = useApp()
  const [cursor, show] = useState(value?.slice(0, 7) ?? month)
  const [mode, setMode] = useState(value ? 'day' : 'month')
  const year = Number(cursor.slice(0, 4))
  const first = 1901 + Math.floor((year - 1901) / 12) * 12
  const title =
    mode === 'year'
      ? first + ' – ' + Math.min(first + 11, 2099)
      : year + '年' + (mode === 'day' ? Number(cursor.slice(5)) + '月' : '')
  const step = mode === 'day' ? 1 : mode === 'month' ? 12 : 144
  function choose(key) {
    if (value) onChange(key)
    else setMonth(key.slice(0, 7))
    pop()
  }
  function arrow(direction, Icon) {
    const next = move(cursor, direction * step)
    const disabled =
      mode === 'year'
        ? direction < 0
          ? first === 1901
          : first + 12 > 2099
        : next < '1901-01' || next > '2099-12'
    return (
      <button
        className="icon"
        disabled={disabled}
        aria-label={
          (direction < 0 ? '上' : '下') +
          { day: '个月', month: '一年', year: '一组年份' }[mode]
        }
        onClick={() => show(next > '2099-12' ? '2099-12' : next)}
      >
        <Icon size={19} />
      </button>
    )
  }
  const current = value?.slice(0, 7) ?? month
  return (
    <Page title={value ? '选择日期' : '选择月份'} onDismiss={pop}>
      <div className="date-picker">
        <div className="between">
          {arrow(-1, ChevronLeft)}
          {mode === 'year' ? (
            <b>{title}</b>
          ) : (
            <button
              className="date-caption"
              onClick={() => setMode(mode === 'day' ? 'month' : 'year')}
            >
              {title}
              <ChevronDown size={16} />
            </button>
          )}
          {arrow(1, ChevronRight)}
        </div>
        {mode === 'day' ? (
          <div className="picker-days">
            {[...'一二三四五六日'].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {grid(cursor).map((k) => (
              <button
                key={k}
                className={k.startsWith(cursor) ? '' : 'adjacent'}
                disabled={k < '1901-01-01' || k > '2099-12-31'}
                aria-label={dateLabel(k)}
                aria-pressed={k === value}
                aria-current={k === today ? 'date' : undefined}
                onClick={() => choose(k)}
              >
                {Number(k.slice(-2))}
              </button>
            ))}
          </div>
        ) : (
          <div className="months">
            {times(12, (i) => {
              if (mode === 'year') {
                const y = first + i
                return (
                  y <= 2099 && (
                    <button
                      key={y}
                      className={year === y ? 'primary' : 'outline'}
                      onClick={() => {
                        show(y + cursor.slice(4))
                        setMode('month')
                      }}
                    >
                      {y}
                    </button>
                  )
                )
              }
              const m = year + '-' + pad(i + 1)
              return (
                <button
                  key={m}
                  className={m === current ? 'primary' : 'outline'}
                  onClick={() => {
                    if (!value) return choose(m)
                    show(m)
                    setMode('day')
                  }}
                >
                  {i + 1}月
                </button>
              )
            })}
          </div>
        )}
        <div className="picker-bottom">
          <span>
            {value ? '已选 ' + dateLabel(value) : '当前 ' + yearLabel(month)}
          </span>
          <button className="outline" onClick={() => choose(today)}>
            {value ? '今天' : '本月'}
          </button>
        </div>
      </div>
    </Page>
  )
}
function yearLabel(month) {
  return month.slice(0, 4) + '年' + Number(month.slice(5)) + '月'
}
