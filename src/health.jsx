import React, { useState } from 'react'
import {
  Plus,
  Copy,
  Settings2,
  Target,
  Pencil,
  ChevronDown,
  Check,
  Utensils,
  Calculator,
} from 'lucide-react'
import { Page, Row, Empty, Metrics, Delete, NumberBox, useApp } from './ui'
import {
  add,
  md,
  week,
  diff,
  times,
  num,
  round,
  calories,
  labelCalories,
  portionFood,
  barScale,
  kcals,
  goalNumber,
  sample,
  shiftAt,
  shifts,
} from './model'
export function WeightChart({ entries, goal, mini, end }) {
  const start = mini ? add(end, -6) : entries[0][0],
    last = mini ? end : entries.at(-1)[0]
  const span = diff(last, start),
    values = entries.map((e) => e[1])
  if (goal) values.push(goal)
  const lo = Math.min(...values) - 0.15,
    hi = Math.max(...values) + 0.15
  const x = (d) => (span ? 10 + (300 * diff(d, start)) / span : 160),
    H = mini ? 62 : 145
  const y = (v) => 5 + ((hi - v) / (hi - lo)) * (H - 10)
  const points = entries.map(([k, v]) => [x(k), y(v)])
  const path =
    'M' +
    points
      .map((p, i) => {
        if (i === 0 || !mini) return p.join(' ')
        const a = points[i - 1],
          c = (a[0] + p[0]) / 2
        return 'C' + [c, a[1], c, p[1], ...p].join(' ')
      })
      .join(mini ? ' ' : ' L')
  const id = React.useId()
  return (
    <div className="linechart">
      <svg
        viewBox={'0 0 320 ' + (H + 5)}
        style={{ display: 'block', width: '100%' }}
        role="img"
        aria-label="体重变化折线图"
      >
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="#25b594" stopOpacity=".24" />
            <stop offset="1" stopColor="#25b594" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {!mini &&
          times(4, (i) => (
            <line
              key={i}
              x1="10"
              y1={i * 45 + 5}
              x2="310"
              y2={i * 45 + 5}
              stroke="#e7efec"
            />
          ))}
        {goal && (
          <>
            <path
              d={'M10 ' + y(goal) + 'h300'}
              stroke="#c29338"
              strokeDasharray="4 4"
            />
            <text
              x="310"
              y={y(goal) > 22 ? y(goal) - 6 : y(goal) + 13}
              fill="#a27320"
              fontSize="10"
              textAnchor="end"
            >
              目标 {goal}
            </text>
          </>
        )}
        <path
          d={
            path +
            ' L' +
            x(entries.at(-1)[0]) +
            ' ' +
            H +
            ' H' +
            x(entries[0][0]) +
            'Z'
          }
          fill={'url(#' + id + ')'}
        />
        <path
          d={path}
          fill="none"
          stroke="#259d86"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {points.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={entries.length > 50 ? 1.7 : 3.6}
            stroke="#fff"
            strokeWidth={entries.length > 50 ? 0 : 1.4}
            fill="#21947c"
          >
            <title>{entries[i].join(' · ')} kg</title>
          </circle>
        ))}
      </svg>
      <div className="between">
        {(mini
          ? times(7, (i) => add(start, i))
          : [...new Set([start, last])]
        ).map((k) => (
          <span key={k}>
            {mini
              ? k === end
                ? '今天'
                : +k.slice(5, 7) + '/' + k.slice(8)
              : md(k)}
          </span>
        ))}
      </div>
    </div>
  )
}
function Goals({ weight = false }) {
  const { people } = useApp()
  return people.map((_, i) => <Goal key={i} member={i} weight={weight} />)
}
function Goal({ member, weight = false }) {
  const { people, names, toast, ask } = useApp()
  const { db, update, err } = people[member]
  const key = weight ? 'weightGoal' : 'goal'
  const title = weight ? '目标体重' : '每日热量目标'
  const unit = weight ? 'kg' : '大卡'
  const max = weight ? 999 : 100000
  const [draft, setDraft] = useState(null)
  const [warning, setWarning] = useState('')
  const current = db[key]
  const format = (n) => (weight ? n.toFixed(1) : num(n))
  const input = React.useRef(null)
  function apply(value) {
    const ok = update((d) => {
      if (value === null) delete d[key]
      else d[key] = value
    }, key)
    setDraft(null)
    setWarning('')
    if (!ok) return toast('未写入本机，仅本页生效')
    toast(
      value === null
        ? '已清除' + title
        : '已保存 ' + format(value) + ' ' + unit,
    )
  }
  function save() {
    const value = goalNumber(input.current.value, max)
    if (value === null) {
      setWarning('请输入 0.1 至 ' + num(max) + ' 之间的数字，最多一位小数。')
      input.current.focus()
      return
    }
    apply(value)
  }
  return (
    <div className="soft goal-editor">
      <h3>
        <Target size={19} />
        {names[member]} · {title}
      </h3>
      <div className="flex">
        <label className="num">
          <input
            ref={input}
            aria-label={names[member] + title}
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            value={draft ?? current ?? ''}
            placeholder={weight ? '例如 71.0' : '例如 1800'}
            aria-invalid={Boolean(warning)}
            onChange={(e) => {
              setDraft(e.target.value)
              setWarning('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                save()
              }
            }}
          />
          <span>{unit}</span>
        </label>
        <button type="button" className="primary" onClick={save}>
          保存目标
        </button>
      </div>
      <div className="between goal-info">
        <small role="status">
          {current ? '当前目标 ' + format(current) + ' ' + unit : '未设置目标'}
          {draft !== null ? ' · 待保存' : ''}
        </small>
        {current != null && (
          <button
            type="button"
            className="link"
            onClick={() =>
              ask(
                { action: '清除', tone: weight ? 'mint' : 'orange' },
                '清除' + names[member] + '的' + title + '？',
                '历史记录不会被删除。',
                () => apply(null),
              )
            }
          >
            清除目标
          </button>
        )}
      </div>
      {warning && <small role="alert">{warning}</small>}
      {err && (
        <small role="alert">
          无法保存到本机，改动仅在本页生效。请在浏览器中打开并允许本地存储，检查可用空间后再保存。
        </small>
      )}
    </div>
  )
}
export function GoalPage() {
  return (
    <Page title="体重目标" tone="mint">
      <Goals weight />
      <p>目标仅作为趋势图上的参考线，不设截止日期。</p>
    </Page>
  )
}
function WeightInput({ day, value }) {
  const { update, toast } = useApp()
  const [draft, edit] = useState(null)
  const [warning, warn] = useState('')
  function save() {
    const kg = goalNumber(draft ?? value ?? '', 999, 2)
    if (kg === null) return warn('请输入 0.1 至 999 kg 的体重，最多两位小数。')
    const saved = update((d) => {
      d.weights[day] = kg
    })
    edit(null)
    warn(saved ? '' : '未能写入本机，当前修改只在本页生效，请重试。')
    if (saved) toast('已保存 ' + md(day) + '体重 ' + kg.toFixed(2) + ' kg')
  }
  return (
    <>
      <div className="flex weight-input">
        <label className="num">
          <input
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            name="weight"
            aria-label="体重"
            placeholder="输入体重"
            aria-invalid={!!warning}
            value={draft ?? value?.toFixed(2) ?? ''}
            onChange={(e) => {
              edit(e.target.value)
              warn('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) save()
            }}
          />
          <span>kg</span>
        </label>
        <button type="button" className="primary" onClick={save}>
          {value ? '更新' : '保存'}体重
        </button>
      </div>
      {warning && (
        <small className="weight-warning" role="alert">
          {warning}
        </small>
      )}
    </>
  )
}
export function WeightPage({ k }) {
  const { db, update, push, ask } = useApp(),
    [day, setDay] = useState(k)
  const entries = Object.entries(db.weights).sort(([a], [b]) =>
      a.localeCompare(b),
    ),
    last = entries.at(-1)?.[1],
    before = entries.at(-2)?.[1],
    goal = db.weightGoal
  const delta = (n) => (n > 0 ? '+' : '') + n.toFixed(2) + ' kg'
  return (
    <Page
      title="体重趋势"
      tone="mint"
      sub={day + ' · ' + week(day)}
      action={
        <button className="link" onClick={() => push('weightgoal')}>
          体重目标
        </button>
      }
    >
      <div className="soft">
        <h3>
          {md(day)}体重 <small>最多保留两位小数</small>
        </h3>
        <WeightInput
          key={day + ':' + (db.weights[day] ?? '')}
          day={day}
          value={db.weights[day]}
        />
      </div>
      <Metrics
        items={[
          ['最新体重', last ? last.toFixed(2) + ' kg' : '—'],
          ['较上次', before ? delta(last - before) : '—'],
          ['目标差距', goal && last ? delta(last - goal) : '—'],
        ]}
      />
      <h3>体重变化</h3>
      {last ? (
        <WeightChart entries={entries} goal={goal} />
      ) : (
        <Empty>暂无体重记录</Empty>
      )}
      <h3>
        历史记录 <small>点击日期可修改</small>
      </h3>
      {entries
        .slice()
        .reverse()
        .map(([a, v]) => (
          <Row
            key={a}
            title={
              <button
                className="link"
                onClick={(e) => {
                  setDay(a)
                  e.currentTarget.closest('.body').scrollTop = 0
                }}
              >
                {a}
                <Pencil size={13} />
              </button>
            }
            value={v.toFixed(2) + ' kg'}
          >
            <Delete
              onClick={() =>
                ask(
                  { action: '删除', tone: 'mint' },
                  '删除体重记录？',
                  a + ' · ' + v + ' kg',
                  () => update((d) => delete d.weights[a]),
                )
              }
            />
          </Row>
        ))}
    </Page>
  )
}
function FoodForm({ save, children, className = '' }) {
  return (
    <div
      className={'food-fields ' + className}
      onKeyDown={(e) => {
        if (
          e.key === 'Enter' &&
          e.target.tagName === 'INPUT' &&
          !e.nativeEvent.isComposing
        )
          save(e)
      }}
    >
      {children}
    </div>
  )
}
const blank = { name: '', energy: '', method: 'portion', unit: '份' }
function desc(f) {
  return (
    '1 ' +
    f.unit +
    (f.size ? '（' + f.size + '）' : '') +
    ' = ' +
    num(f.energy) +
    ' 大卡'
  )
}
const labelDefault = {
  amount: '',
  measure: 'ml',
  basis: 'g',
  unit: 'kJ',
  energy: '',
  density: 1,
}
function Choice({ items, value, onPick, label }) {
  return (
    <div className="meal-tabs" role="group" aria-label={label}>
      {items.map((x) => (
        <button
          key={x}
          type="button"
          aria-pressed={x === value}
          onClick={() => onPick(x)}
        >
          {x}
        </button>
      ))}
    </div>
  )
}
function PresetFields({ f, set }) {
  const source = f.label
  const change = (key, value) => set({ ...f, [key]: value })
  function patch(key, value) {
    const label = { ...source, [key]: value }
    set({
      ...f,
      label,
      energy: labelCalories(label) || '',
      size: label.amount ? label.amount + ' ' + label.measure : '',
    })
  }
  return (
    <>
      <label>
        食物名称
        <input
          placeholder="例如 纯牛奶"
          maxLength={30}
          value={f.name}
          onChange={(e) => change('name', e.target.value)}
        />
      </label>
      <label>
        每份单位
        <input
          maxLength={5}
          value={f.unit}
          placeholder="例如 瓶、袋、个"
          onChange={(e) => change('unit', e.target.value)}
        />
      </label>
      <Choice
        items={['直接填写', '营养表换算']}
        value={source ? '营养表换算' : '直接填写'}
        label="每份热量来源"
        onPick={(mode) => {
          if (mode === '直接填写' && source)
            set({ ...f, label: undefined, size: '', energy: f.energy })
          if (mode === '营养表换算' && !source)
            set({ ...f, label: { ...labelDefault }, size: '', energy: '' })
        }}
      />
      {!source ? (
        <div>
          每份热量{f.size ? '（' + f.size + '）' : ''}
          <NumberBox
            aria-label="每份热量"
            unit="大卡"
            value={f.energy}
            max="100000"
            onChange={(e) => change('energy', e.target.value)}
          />
        </div>
      ) : (
        <div className="nutrition">
          <div>每份净含量</div>
          <div className="flex">
            <NumberBox
              aria-label="每份净含量"
              value={source.amount}
              max="100000"
              placeholder="250"
              unit={source.measure}
              onChange={(e) => patch('amount', e.target.value)}
            />
            <Choice
              items={['g', 'ml']}
              label="净含量单位"
              value={source.measure}
              onPick={(v) => patch('measure', v)}
            />
          </div>
          <div>营养成分表标注</div>
          <Choice
            items={['每 100 g', '每 100 ml']}
            label="标注基准"
            value={'每 100 ' + source.basis}
            onPick={(v) => patch('basis', v.split(' ').pop())}
          />
          <div className="flex">
            <NumberBox
              aria-label="标注能量"
              value={source.energy}
              max="100000"
              placeholder="150"
              unit={source.unit}
              onChange={(e) => patch('energy', e.target.value)}
            />
            <Choice
              items={['kJ', '大卡']}
              label="能量单位"
              value={source.unit}
              onPick={(v) => patch('unit', v)}
            />
          </div>
          {source.measure !== source.basis && (
            <div>
              <small>
                克和毫升换算需用密度。默认按 1 g/ml 估算，可按实际修改。
              </small>
              <NumberBox
                aria-label="密度"
                value={source.density}
                step="0.001"
                min="0.001"
                max="100"
                unit="g/ml"
                onChange={(e) => patch('density', e.target.value)}
              />
            </div>
          )}
          <strong aria-live="polite">
            每{f.unit || '份'}
            {f.size ? '（' + f.size + '）' : ''}约{' '}
            {f.energy ? num(f.energy) : '—'} 大卡
          </strong>
        </div>
      )}
    </>
  )
}
export function FoodSettings() {
  const { db, updateCatalog: update, ask, toast } = useApp(),
    [f, set] = useState(blank),
    [index, edit] = useState(-1)

  const cancel = () => {
    edit(-1)
    set(blank)
  }
  function save(e) {
    e.preventDefault()
    if (!f.name.trim() || (f.method === 'portion' && !f.unit.trim()))
      return toast('请输入食物名称与单位')
    if (!(+f.energy >= 0.1 && +f.energy <= 100000))
      return toast('请输入 0.1 到 100000 之间的热量')
    const food = {
      ...f,
      name: f.name.trim(),
      energy: +f.energy,
      unit: f.method === 'portion' ? f.unit.trim() : 'g',
    }
    const saved = update((d) => {
      if (index < 0) d.foods.push(food)
      else d.foods[index] = food
    })
    cancel()
    toast(saved ? '已保存食物预设 · ' + food.name : '仅本页生效，未写入本机')
  }
  return (
    <Page title="饮食与热量" tone="orange">
      <Goals />
      <h3>共用食物预设</h3>
      {db.foods.map((a, i) => (
        <Row key={i} title={a.name} sub={desc(portionFood(a))}>
          <button
            aria-label="编辑食物"
            className="icon"
            onClick={(e) => {
              edit(i)
              set(portionFood(a))
              e.target
                .closest('.body')
                .querySelector('.foodForm')
                .scrollIntoView({ behavior: 'smooth' })
            }}
          >
            <Pencil size={16} />
          </button>
          <Delete
            onClick={() =>
              ask(
                { action: '删除', tone: 'orange' },
                '删除「' + a.name + '」预设？',
                '将删除共用预设，已记录的饮食和热量不会改变。',
                () => {
                  update((d) => d.foods.splice(i, 1))
                  cancel()
                },
              )
            }
          />
        </Row>
      ))}
      <FoodForm className="foodForm soft" save={save}>
        <h3>{index < 0 ? '添加食物' : '修改食物'}</h3>
        <PresetFields f={f} set={set} />
        <div className="flex">
          {index >= 0 && (
            <button type="button" className="outline" onClick={cancel}>
              取消
            </button>
          )}
          <button type="button" onClick={save} className="primary grow">
            {index < 0 ? '添加食物' : '保存修改'}
          </button>
        </div>
      </FoodForm>
    </Page>
  )
}
export function Bars({ entries, goal, select }) {
  const max = barScale(
    goal,
    entries.map((e) => e.value),
  )
  return (
    <div className="bars">
      {entries.map(({ value, label, sub, key }, i) => (
        <button
          key={i}
          disabled={!select}
          onClick={() => select(key)}
          title={key + ' · ' + num(value)}
        >
          {sub && <small>{num(value)}</small>}
          <i>
            <i
              style={{
                height: Math.min(100, (value / max) * 100) + '%',
                background: goal && value > goal ? '#e07359' : undefined,
              }}
            />
          </i>
          <small>{label}</small>
          {sub && <small>{sub}</small>}
        </button>
      ))}
    </div>
  )
}
const methods = [
  { method: 'portion', name: '按份', unit: '大卡' },
  { method: 'gram', name: '每 100 g', unit: '大卡' },
  { method: 'kj', name: '每 100 g', unit: '千焦 kJ' },
]
function DietPicker({ items, current, onPick, label, icon: Icon, describe }) {
  const [open, show] = useState(false)
  const trigger = React.useRef(null)
  const list = React.useRef(null)
  const id = React.useId()
  function close() {
    trigger.current.focus({ preventScroll: true })
    show(false)
  }
  React.useLayoutEffect(() => {
    if (open) {
      const selected = list.current.querySelector('[aria-pressed=true]')
      selected.focus({ preventScroll: true })
      selected.scrollIntoView({ block: 'nearest' })
      const picker = trigger.current.parentElement
      function dismiss(e) {
        if (!picker.contains(e.target)) show(false)
      }
      document.addEventListener('pointerdown', dismiss)
      return () => document.removeEventListener('pointerdown', dismiss)
    }
  }, [open])
  function navigate(e) {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      close()
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    if (!open) return show(true)
    const options = Array.from(list.current.children)
    const next = options.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1)
    const index =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? options.length - 1
          : (next + options.length) % options.length
    options[index].focus()
  }
  return (
    <div
      className="food-picker"
      onKeyDown={navigate}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          show(false)
      }}
    >
      <button
        type="button"
        className="food-trigger"
        ref={trigger}
        aria-expanded={open}
        aria-controls={id}
        aria-label={
          label + '，当前为' + current.name + '，' + describe(current)
        }
        onClick={() => show(!open)}
      >
        <span className="food-symbol">
          <Icon size={17} />
        </span>
        <span className="grow">
          <b>{current.name}</b>
          <small>{describe(current)}</small>
        </span>
        <ChevronDown size={18} />
      </button>
      <div
        className="food-options"
        id={id}
        ref={list}
        hidden={!open}
        role="group"
        aria-label={label}
      >
        {items.map((item, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={item === current}
            onClick={() => {
              onPick(i)
              close()
            }}
          >
            <b>{item.name}</b>
            <small>{describe(item)}</small>
            {item === current && <Check size={16} />}
          </button>
        ))}
      </div>
    </div>
  )
}
function FoodFields({ f, change }) {
  return (
    <>
      {' '}
      <label>
        名称
        <input
          placeholder="例如 鸡蛋"
          maxLength={30}
          required
          value={f.name}
          onChange={(e) => change('name', e.target.value)}
        />
      </label>
      <div className="method-field">
        计算方式
        <DietPicker
          label="计算方式"
          icon={Calculator}
          items={methods}
          current={methods.find((item) => item.method === f.method)}
          describe={(item) => item.unit}
          onPick={(i) => change('method', methods[i].method)}
        />
      </div>
      <div className="flex">
        {f.method === 'portion' && (
          <label style={{ width: 88 }}>
            单位
            <input
              required
              maxLength={5}
              value={f.unit}
              onChange={(e) => change('unit', e.target.value)}
            />
          </label>
        )}
        <div className="grow">
          {f.method === 'portion' ? '每份热量' : '每 100 g 热量'}
          <NumberBox
            unit={f.method === 'kj' ? 'kJ' : '大卡'}
            value={f.energy}
            max="100000"
            onChange={(e) => change('energy', e.target.value)}
          />
        </div>
      </div>
      {f.method === 'kj' && (
        <small>约 {num(f.energy / 4.184)} 大卡 / 100 g</small>
      )}
    </>
  )
}
function InstantFood({ day }) {
  const { update, toast } = useApp()
  const [f, set] = useState({ ...blank, unit: '份' })
  const [q, qty] = useState(1)
  const unit = f.method === 'portion' ? f.unit.trim() : 'g'
  function change(key, value) {
    set({ ...f, [key]: value })
    if (key === 'method') qty(value === 'portion' ? 1 : 100)
  }
  function save(e) {
    e.preventDefault()
    const name = f.name.trim()
    if (!name || !unit) return toast('请输入食物名称与单位')
    if (!(+f.energy >= 0.1 && +f.energy <= 100000))
      return toast('请输入有效热量')
    if (!(+q >= 0.1 && +q <= 10000)) return toast('请输入有效数量')
    const kcal = calories(f, +q)
    if (!kcal) return toast('热量须至少为 0.1 大卡')
    const saved = update((d) =>
      (d.meals[day] ??= []).push({
        ...f,
        name,
        unit,
        energy: +f.energy,
        q: +q,
        kcal,
      }),
    )
    toast(saved ? '已添加 ' + name : '仅本页生效，未写入本机')
    set({ ...blank, unit: '份' })
    qty(1)
  }
  return (
    <FoodForm save={save}>
      <FoodFields f={f} change={change} />
      <div className="flex">
        <NumberBox
          aria-label="食用数量"
          unit={unit}
          value={q}
          max="10000"
          onChange={(e) => qty(e.target.value)}
        />
        <button className="primary" onClick={save}>
          <Plus size={17} />
          添加食物
        </button>
      </div>
      <small>本次约 {num(calories(f, q))} 大卡 · 仅记录当天，不存为预设</small>
    </FoodForm>
  )
}
export function FoodPage({ k }) {
  const [instant, mode] = useState(false)
  const { db, update, push, toast, ask } = useApp()
  const [day, select] = useState(k),
    [idx, set] = useState(0),
    [q, qty] = useState(1)
  const foods = db.foods.map(portionFood)
  const f = foods[idx] || foods[0],
    arr = db.meals[day] || [],
    total = kcals(arr),
    g = db.goal
  React.useEffect(() => {
    if (f) qty(f.method === 'portion' ? 1 : 100)
  }, [f?.method, f?.name])
  function save(e) {
    e.preventDefault()
    if (!(+q >= 0.1 && +q <= 10000))
      return toast('请输入 0.1 到 10000 之间的数量')
    const kcal = calories(f, +q)
    if (!kcal) return toast('请增加数量，热量须至少为 0.1 大卡')
    const saved = update((d) =>
      (d.meals[day] ??= []).push({ ...f, q: +q, kcal }),
    )
    toast(saved ? '已添加 ' + f.name : '仅本页生效，未写入本机')
  }
  return (
    <Page
      title="饮食记录"
      tone="orange"
      sub={day + ' · ' + week(day)}
      action={
        <button className="link" onClick={() => push('foods')}>
          <Settings2 size={16} />
          热量设置
        </button>
      }
    >
      <div className="soft">
        <h3>{md(day)}摄入</h3>
        <div className="between">
          <h2>{num(total)} 大卡</h2>
          {g && <span>目标 {num(g)} 大卡</span>}
        </div>
        {g && (
          <>
            <progress max={g} value={total} />
            <small>
              {g >= total ? '剩余 ' : '超出 '}
              {num(Math.abs(g - total))} 大卡
            </small>
          </>
        )}
        <div className="meal-tabs">
          <button
            aria-pressed={!instant && !!f}
            onClick={() => (f ? mode(false) : push('foods'))}
          >
            {f ? '食物预设' : '设置预设'}
          </button>
          <button aria-pressed={instant || !f} onClick={() => mode(true)}>
            即时添加
          </button>
        </div>
        {f && !instant ? (
          <FoodForm save={save}>
            <DietPicker
              label="选择食物"
              icon={Utensils}
              describe={desc}
              items={foods}
              current={f}
              onPick={(i) => {
                set(i)
                qty(1)
              }}
            />
            <div className="flex">
              <NumberBox
                value={q}
                max="10000"
                unit={f.unit}
                onChange={(e) => qty(e.target.value)}
              />
              <button type="button" onClick={save} className="primary">
                <Plus size={17} />
                添加食物
              </button>
            </div>
            <small>本次约 {num(calories(f, q))} 大卡</small>
          </FoodForm>
        ) : (
          <InstantFood key={day} day={day} />
        )}
      </div>
      <h3>
        当天饮食 <small>{arr.length} 项</small>
      </h3>
      {arr.map((a, i) => (
        <Row
          key={i}
          title={a.name}
          sub={a.q + ' ' + a.unit}
          value={num(a.kcal) + ' 大卡'}
        >
          <button
            type="button"
            aria-label={'编辑饮食 · ' + a.name}
            className="icon meal-pencil"
            onClick={() => push('mealEdit', { day, index: i, entry: a })}
          >
            <Pencil size={16} />
          </button>
          <Delete
            onClick={() =>
              ask(
                { action: '移除', tone: 'orange' },
                '移除这条饮食记录？',
                a.name + ' · ' + num(a.kcal) + ' 大卡',
                () => update((d) => d.meals[day].splice(i, 1)),
              )
            }
          />
        </Row>
      ))}
      <h3>
        近 14 天摄入 <small>大卡</small>
      </h3>
      <Bars
        goal={g}
        entries={times(14, (i) => {
          const a = add(day, i - 13)
          return { key: a, value: kcals(db.meals[a]), label: +a.slice(8) }
        })}
        select={(a) => {
          select(a)
          document
            .querySelector('dialog div:not([hidden]) > .page.orange > .body')
            ?.scrollTo(0, 0)
        }}
      />
      <small>
        点击柱状图查看当天记录
        {g
          ? '。满格为 ' + num(g) + ' 大卡，超出目标显示红色'
          : '，未设目标时以最高摄入为满格'}
        。
      </small>
      {day !== k && (
        <button className="link" onClick={() => select(k)}>
          返回 {md(k)}
        </button>
      )}
    </Page>
  )
}
export function Shifts() {
  const { db, today, update, pop, toast, ask, solo } = useApp(),
    s = db.shift
  const [rounds, set] = useState(s?.rounds || [[]]),
    cur = s && shiftAt({ ...s, enabled: true }, today)
  const [r, choose] = useState(cur?.r || 0),
    [pos, at] = useState(cur?.pos || 0)
  const offset = rounds.slice(0, r).flat().length + pos
  const value = { anchor: today, offset, rounds, enabled: true }
  const valid = rounds.every((a) => a.length) && rounds[r]?.[pos] !== undefined
  function modify(next) {
    const i = Math.min(r, next.length - 1)
    choose(i)
    at(Math.max(0, Math.min(pos, next[i].length - 1)))
    set(next)
  }
  function save() {
    update((d) => {
      d.shift = value
      if (solo) d.display.shift = true
    })
    pop()
    toast('倒班周期已更新')
  }
  return (
    <Page
      title="倒班设置"
      tone="shift-theme"
      sub={today + ' · ' + (s?.enabled ? '周期运行中' : '未启用')}
      action={
        <button className="primary" disabled={!valid} onClick={save}>
          保存周期
        </button>
      }
    >
      <h3>今天在周期里的位置</h3>
      <div className="chips">
        {rounds.map((a, i) => (
          <button
            key={i}
            className={i === r ? 'primary' : 'outline'}
            onClick={() => {
              choose(i)
              at(0)
            }}
          >
            第 {i + 1} 小轮 · {a.length} 天
          </button>
        ))}
      </div>
      <div className="chips">
        {rounds[r].map((t, j) => (
          <button
            key={j}
            aria-pressed={pos === j}
            className={'shift s' + t}
            onClick={() => at(j)}
          >
            {j + 1} · {shifts[t][0]}
          </button>
        ))}
      </div>
      {valid ? (
        <Metrics
          items={['昨天', '今天', '明天'].map((a, i) => [
            a + ' ' + md(add(today, i - 1)),
            shifts[shiftAt(value, add(today, i - 1)).type],
          ])}
        />
      ) : (
        <Empty>为每个小轮添加班次后，选择今天所在的位置。</Empty>
      )}
      <h3>
        大轮共 {rounds.flat().length} 天
        <button className="link" onClick={() => modify(sample)}>
          填入示例
        </button>
      </h3>
      <small>按顺序添加每天的班次，点击已添加的班次可以移除。</small>
      {rounds.map((arr, i) => (
        <div key={i} className="box">
          <h3>
            小轮 {i + 1}{' '}
            <button
              className="link"
              onClick={() => modify(rounds.map((a, j) => (j === i ? [] : a)))}
            >
              清空
            </button>
            {rounds.length > 1 && (
              <Delete
                onClick={() => modify(rounds.filter((_, j) => j !== i))}
              />
            )}
          </h3>
          <div className="chips">
            {arr.map((t, j) => (
              <button
                className={'shift s' + t}
                key={j}
                onClick={() =>
                  modify(
                    rounds.map((a, b) =>
                      b === i ? a.filter((_, idx) => idx !== j) : a,
                    ),
                  )
                }
              >
                {shifts[t][0]} ×
              </button>
            ))}
          </div>
          <div className="chips">
            {shifts.map((n, t) => (
              <button
                className="outline"
                key={t}
                onClick={() =>
                  modify(rounds.map((a, j) => (j === i ? [...a, t] : a)))
                }
              >
                + {n}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex">
        <button
          className="outline grow"
          onClick={() => modify([...rounds, []])}
        >
          <Plus size={16} />
          新增小轮
        </button>
        <button
          className="outline grow"
          onClick={() => modify([...rounds, [...rounds.at(-1)]])}
        >
          <Copy size={16} />
          复制上一轮
        </button>
      </div>
      {s?.enabled && (
        <button
          className="danger"
          onClick={() =>
            ask(
              { action: '停用', tone: 'shift-theme' },
              '停用倒班周期？',
              '保留班次与周期位置，可重新启用。',
              () => {
                update((d) => (d.shift.enabled = false))
                pop()
              },
            )
          }
        >
          停用倒班周期
        </button>
      )}
    </Page>
  )
}

export function MealEdit({ day, index, entry }) {
  const { db, member, names, update, pop, toast } = useApp()
  const [name, setName] = useState(entry.name)
  const [qty, setQty] = useState(String(entry.q))
  const gram =
    entry.method === 'gram' ||
    entry.method === 'kj' ||
    (!entry.method && entry.unit === 'g')
  const method = entry.method || (gram ? 'gram' : 'portion')
  const kj = method === 'kj'
  const rate =
    entry.energy ?? (entry.kcal / entry.q) * (gram ? 100 : 1) * (kj ? 4.184 : 1)
  const [energy, setEnergy] = useState(String(rate))
  const [error, warn] = useState('')
  const q = Number(qty),
    e = Number(energy)
  const valid = q >= 0.1 && q <= 10000 && e > 0 && e <= 100000
  const kcal = valid ? calories({ method, energy: e }, q) : 0
  const arr = db.meals[day] || []
  const total = kcals(arr)
  const next = round(total - entry.kcal + kcal)
  function save(event) {
    event.preventDefault()
    if (!name.trim()) return warn('请输入食物名称')
    if (!(q >= 0.1 && q <= 10000)) return warn('请输入 0.1 到 10000 之间的数量')
    if (!valid || !kcal) return warn('请检查热量，本次热量须至少为 0.1 大卡')
    if (JSON.stringify(arr[index]) !== JSON.stringify(entry))
      return warn('记录已变化，请返回后重新打开')
    const saved = update((d) => {
      d.meals[day][index] = {
        ...entry,
        name: name.trim(),
        method,
        q,
        energy: e,
        kcal,
      }
    })
    pop()
    toast(saved ? '已更新饮食记录' : '仅本页生效，未写入本机')
  }
  return (
    <Page
      title="编辑饮食记录"
      sub={names[member] + ' · ' + md(day)}
      tone="orange"
    >
      <FoodForm save={save} className="meal-edit">
        <label>
          食物名称
          <input
            aria-label="食物名称"
            value={name}
            maxLength={40}
            onChange={(ev) => setName(ev.target.value)}
          />
        </label>
        <div className="meal-pair">
          <div>
            {gram ? '食用重量' : '食用数量'}
            <NumberBox
              aria-label="食用数量"
              unit={entry.unit}
              value={qty}
              max="10000"
              onChange={(ev) => setQty(ev.target.value)}
            />
          </div>
          <div>
            {gram ? '每 100 g 热量' : '每份热量'}
            <NumberBox
              aria-label="单位热量"
              unit={kj ? 'kJ' : '大卡'}
              value={energy}
              max="100000"
              step="any"
              onChange={(ev) => setEnergy(ev.target.value)}
            />
          </div>
        </div>
        <div className="soft">
          <div className="between">
            本次热量<b>{kcal ? num(kcal) : '—'} 大卡</b>
          </div>
          <div className="between">
            当日总摄入
            <span>
              {num(total)} → <strong>{kcal ? num(next) : '—'} 大卡</strong>
            </span>
          </div>
        </div>
        <small role="status">
          {error || '仅修改这条记录，食物预设保持不变'}
        </small>
        <button className="primary full" onClick={save}>
          保存修改
        </button>
      </FoodForm>
    </Page>
  )
}
