import React, { useState } from 'react'
import { Heart, ChevronRight, Pin } from 'lucide-react'
import { Page, useApp, Icon, Row } from './ui'
import { DateField } from './DatePicker'
import { diff } from './model'

function Count({ start }) {
  const { today } = useApp()
  const elapsed = diff(today, start)
  return (
    <strong className="ann-count">
      {elapsed < 0 ? '还有' : '今天是第'}{' '}
      <b>{elapsed < 0 ? -elapsed : elapsed + 1}</b> 天
    </strong>
  )
}

function label(k, item, home = false) {
  const d = diff(k, item.date)
  return d < 0
    ? '还有 ' + -d + ' 天'
    : (home ? '今天是第 ' : '第 ') + (d + 1) + ' 天'
}
function priority(item, k) {
  return k > item.date && k.slice(5) === item.date.slice(5)
    ? 2
    : item.pinned
      ? 1
      : 0
}
export function AnniversaryBanners({ k }) {
  const { db, today, dateKey, push, annChoice, setAnnChoice } = useApp()
  const start = React.useRef(null),
    block = React.useRef(false)
  const home = !k
  const day = k || today
  const items = db.anniversaries || []
  const n = items.length
  const preferred = items.reduce(
    (best, a) => (!best || priority(a, day) > priority(best, day) ? a : best),
    null,
  )
  const chosen =
    annChoice?.day === day && items.find((a) => a.id === annChoice.id)
  const item = chosen || preferred
  const idx = items.indexOf(item)
  const add = () => push('anniversary', { k: k || dateKey })
  if (!n)
    return home ? (
      <button className="ann-banner ann-empty" onClick={add}>
        <Heart size={15} fill="currentColor" />
        <b>当前没有设定纪念日</b>
        <span>点击添加</span>
        <ChevronRight size={15} />
      </button>
    ) : (
      <Row icon={Heart} title="添加纪念日" onClick={add} />
    )
  function move(delta) {
    setAnnChoice({ day, id: items[(idx + n + delta) % n].id })
  }
  const offset = Math.max(0, Math.min(idx - 3, n - 7))
  const button = (
    <button
      className={(home ? 'ann-banner' : 'row oneAnn') + ' annSlide'}
      aria-label={
        '纪念日 ' +
        item.name +
        ' ' +
        label(day, item) +
        '，第 ' +
        (idx + 1) +
        ' 项，共 ' +
        n +
        ' 项'
      }
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        block.current = false
        if (n < 2) return
        start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerCancel={() => {
        start.current = null
      }}
      onPointerUp={(e) => {
        const s = start.current
        if (s?.id !== e.pointerId) return
        start.current = null
        const dx = e.clientX - s.x,
          dy = e.clientY - s.y
        block.current = Math.max(Math.abs(dx), Math.abs(dy)) > 10
        if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.2)
          move(dx < 0 ? 1 : -1)
      }}
      onKeyDown={(e) => {
        if (n > 1 && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault()
          move(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
      onClick={(e) => {
        if (!block.current || e.detail === 0)
          push('anniversaryList', { k: day })
        block.current = false
      }}
    >
      {home ? (
        <>
          <Heart size={15} fill="currentColor" />
          <b>纪念日</b>
          <span key={item.id}>{item.name}</span>
          <Count start={item.date} />
        </>
      ) : (
        <>
          <Icon icon={Heart} />
          <span className="grow">
            <b>纪念日</b>
            <span key={item.id}>{item.name}</span>
          </span>
          <strong>{label(day, item)}</strong>
        </>
      )}
      <ChevronRight size={home ? 15 : 17} className={home ? '' : 'arrow'} />
      {n > 1 && (
        <div className="annPager" aria-hidden="true">
          {items.slice(offset, offset + 7).map((a) => (
            <i key={a.id} className={a === item ? 'active' : ''} />
          ))}
        </div>
      )}
    </button>
  )
  return home ? <div className="ann-list">{button}</div> : button
}
export function AnniversaryList({ k }) {
  const { db, today, push, update, setAnnChoice, toast } = useApp()
  const day = k || today
  const items = db.anniversaries || []
  function pin(item) {
    const ok = update((d) => {
      for (const a of d.anniversaries)
        a.pinned = a.id === item.id && !item.pinned
      d.anniversaries.sort((a, b) => Number(b.pinned) - Number(a.pinned))
    })
    setAnnChoice(null)
    toast(
      !ok
        ? '仅本页已更新，未能保存到本机'
        : item.pinned
          ? '已取消置顶'
          : '已置顶 ' + item.name,
    )
  }
  return (
    <Page title="纪念日" sub={day + ' · 共 ' + items.length + ' 个'}>
      {items.map((a) => (
        <div className="annManage" key={a.id}>
          <button
            className={'pinAnn ' + (a.pinned ? 'pinned' : '')}
            aria-label={(a.pinned ? '取消置顶' : '置顶') + a.name}
            aria-pressed={!!a.pinned}
            onClick={() => pin(a)}
          >
            <Pin size={17} fill={a.pinned ? 'currentColor' : 'none'} />
            {a.pinned ? '已置顶' : '置顶'}
          </button>
          <Row
            title={a.name}
            sub={a.date}
            value={label(day, a)}
            onClick={() => push('anniversary', { item: a })}
          />
        </div>
      ))}
      <button
        className="primary full"
        style={{ marginTop: 20 }}
        onClick={() => push('anniversary', { k: day })}
      >
        ＋ 添加纪念日
      </button>
    </Page>
  )
}
export function Anniversary({ item, k }) {
  const { update, close, ask, toast, db } = useApp()
  const [name, setName] = useState(item?.name ?? '')
  const [start, setStart] = useState(item?.date ?? k)
  const valid =
    start >= '1901-01-01' && start <= '2099-12-31' && start.length === 10
  function commit(change, message) {
    const saved = update((d) => change((d.anniversaries ??= [])))
    close()
    toast(saved ? message : '仅本页已更新，未能保存到本机')
  }
  function save() {
    if (!name.trim()) return toast('请输入纪念日名称')
    if (!valid) return toast('请选择有效日期')
    if (
      db.anniversaries?.some(
        (a) => a.id !== item?.id && a.name === name.trim() && a.date === start,
      )
    )
      return toast('这一天已有同名纪念日')
    const entry = { name: name.trim(), date: start }
    commit(
      (list) => {
        if (item)
          Object.assign(
            list.find((a) => a.id === item.id),
            entry,
          )
        else
          list.unshift({
            ...entry,
            id:
              crypto.randomUUID?.() ??
              Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),
          })
      },
      db.display.anniversary === false
        ? '已保存纪念日，可在显示设置中开启显示'
        : '已保存纪念日',
    )
  }
  function remove() {
    ask(
      { action: '删除' },
      '删除纪念日？',
      '将移除「' + item.name + '」的首页计数与日历标记。',
      () =>
        commit((list) => {
          const index = list.findIndex((a) => a.id === item.id)
          if (index >= 0) list.splice(index, 1)
        }, '已删除纪念日'),
    )
  }
  return (
    <Page title={item ? '编辑纪念日' : '添加纪念日'}>
      <div className="ann-form" role="form" aria-label="纪念日信息">
        <label>
          纪念日名称
          <input
            required
            maxLength={24}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) save()
            }}
            placeholder="例如，在一起"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <DateField value={start} onChange={setStart} />
        <small>从所选日期开始计数，当天算第 1 天。</small>
        {valid && (
          <div className="ann-banner">
            <Heart size={16} fill="currentColor" />
            <span>{name.trim() || '纪念日'}</span>
            <Count start={start} />
          </div>
        )}
        <button className="primary full" type="button" onClick={save}>
          保存纪念日
        </button>
        {item && (
          <button className="danger" type="button" onClick={remove}>
            删除纪念日
          </button>
        )}
      </div>
    </Page>
  )
}
