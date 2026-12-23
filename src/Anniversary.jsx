import React, { useState } from 'react'
import { Heart, ChevronRight } from 'lucide-react'
import { Page, useApp } from './ui'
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

export function AnniversaryBanners() {
  const { db, push, dateKey } = useApp()
  if (!db.anniversaries?.length) {
    return (
      <button
        className="ann-banner ann-empty"
        onClick={() => push('anniversary', { k: dateKey })}
      >
        <Heart size={15} fill="currentColor" />
        <b>当前没有设定纪念日</b>
        <span>点击添加</span>
        <ChevronRight size={15} />
      </button>
    )
  }
  return (
    <div className="ann-list">
      {db.anniversaries.map((item) => (
        <button
          key={item.id}
          className="ann-banner"
          onClick={() => push('anniversary', { item })}
        >
          <Heart size={15} fill="currentColor" />
          <b>纪念日</b>
          <span>{item.name}</span>
          <Count start={item.date} />
          <ChevronRight size={15} />
        </button>
      ))}
    </div>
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
