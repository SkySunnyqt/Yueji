import {
  Footprints,
  Bike,
  Waves,
  Mountain,
  Music2,
  Activity,
  Dumbbell,
} from 'lucide-react'
const sports = ['跑步', '骑行', '游泳', '爬坡', '健身操', '其他']
const icons = [Footprints, Bike, Waves, Mountain, Music2, Activity]
import React, { useEffect, useState } from 'react'
import {
  Plus,
  ArrowUp,
  ArrowDown,
  ArrowDownToLine,
  Check,
  ChevronRight,
  Pause,
  Play,
  Timer,
} from 'lucide-react'
import {
  palette,
  single,
  summary,
  elapsed,
  clock,
  num,
  sum,
  times,
  move,
  md,
} from './model'
import { useApp, Page, Empty, Row, Metrics, Delete } from './ui'
import { Bars } from './health'
function Snapshot({ w, onClick, sub }) {
  const a = summary(w)
  return (
    <Row
      title={w.name}
      sub={sub || a.done + '/' + a.total + ' 组 · ' + num(a.volume) + ' kg'}
      onClick={onClick}
    >
      <i className="swatch" style={{ background: w.color }} />
    </Row>
  )
}
import { parseCardio } from './model'
function useCardioChoice(record) {
  const preset = record?.id?.startsWith('cardio-custom-')
    ? -1
    : sports.indexOf(record?.name)
  const initial = record ? (preset < 0 ? sports.length - 1 : preset) : 0
  const [sport, select] = useState(initial)
  const [custom, setCustom] = useState(
    record && initial === sports.length - 1 ? record.name : '',
  )
  const other = sports[sport] === '其他'
  const name = other ? custom.trim() : sports[sport]
  const activity = {
    name,
    id: other ? 'cardio-custom-' + name : 'cardio-' + sport,
  }

  return {
    activity,
    fields: (
      <>
        {' '}
        <h3>选择有氧项目</h3>
        <div className="items">
          {icons.map((Icon, i) => (
            <button
              key={i}
              aria-pressed={sport === i}
              onClick={() => select(i)}
            >
              <Icon size={26} strokeWidth={1.8} />
              {sports[i]}
              {sport === i && <Check size={14} />}
            </button>
          ))}
        </div>
        {other && (
          <div className="customSport">
            <label htmlFor="customSport">
              自定义项目名称
              <small>{Array.from(custom).length} / 12</small>
            </label>
            <div>
              <input
                id="customSport"
                value={custom}
                placeholder="例如：跳绳、椭圆机"
                onChange={(e) =>
                  setCustom(Array.from(e.target.value).slice(0, 12).join(''))
                }
              />
              {custom && (
                <button
                  type="button"
                  aria-label="清空项目名称"
                  onClick={() => setCustom('')}
                >
                  ×
                </button>
              )}
            </div>
          </div>
        )}
      </>
    ),
  }
}
function CardioEntry({ k, activity, record, index }) {
  const { update, toast, pop } = useApp()
  const [parts, setParts] = useState(() =>
    record
      ? clock(record.seconds || 0)
          .padStart(8, '00:')
          .split(':')
      : ['', '', ''],
  )
  function save() {
    if (!activity.name) return toast('请填写自定义项目名称')
    const seconds =
      record &&
      parts[0].length <= 3 &&
      Number(parts[0]) >= 24 &&
      Number(parts[1]) < 60 &&
      Number(parts[2]) < 60
        ? Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2])
        : parseCardio(parts)
    if (!seconds)
      return toast('请输入有效时长，小时 0–23，分和秒 0–59，至少 1 秒')
    const saved = update((d) => {
      if (record) {
        Object.assign(d.logs[k][index], activity, { seconds })
        return
      }
      ;(d.logs[k] ??= []).push({
        ...activity,
        cardio: true,
        moves: [],
        color: '#7543cd',
        past: true,
        start: null,
        seconds,
      })
    })
    pop()
    toast(
      saved
        ? activity.name +
            ' · ' +
            clock(seconds) +
            (record ? ' 已修改' : ' 已补记')
        : '训练仅在本页生效，未能保存到本机',
    )
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <h3>训练时长</h3>
      <div className="cardioTime">
        {['时', '分', '秒'].map((label, i) => (
          <label key={label}>
            <input
              aria-label={label}
              inputMode="numeric"
              maxLength={record && i === 0 ? 3 : 2}
              placeholder="00"
              value={parts[i]}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const v = e.target.value.normalize('NFKC')
                if (/^\d*$/.test(v) && v.length <= (record && i === 0 ? 3 : 2))
                  setParts(parts.map((a, j) => (j === i ? v : a)))
              }}
            />
            {label}
          </label>
        ))}
      </div>
      {record ? (
        <div style={{ height: 24 }} />
      ) : (
        <p style={{ fontSize: 13, color: '#79879d', margin: '13px 0 24px' }}>
          直接填写实际运动时长，无需计时。
        </p>
      )}
      <button type="submit" className="primary full" style={{ height: 51 }}>
        <Check size={18} />
        {record ? '保存修改' : '保存记录'}
      </button>
    </form>
  )
}
export function Templates({ choose, k }) {
  const { db, push, update, today, toast } = useApp()
  const past = k < today,
    draft = db.drafts[k],
    logs = db.logs[k] || []
  const [cardio, mode] = useState(false)
  const { activity, fields } = useCardioChoice()
  function start(t) {
    if (t.cardio && !t.name) return toast('请填写自定义项目名称')
    if (!choose) return push('editor', { id: t.id })
    if (draft) return push('workout', { k })
    update(
      (d) =>
        (d.drafts[k] = {
          ...structuredClone(t),
          start: past ? null : Date.now(),
          seconds: 0,
          past,
        }),
    )
    push('workout', { k })
  }
  return (
    <Page
      title={choose ? (past ? '补记训练' : '今日训练') : '训练模板'}
      sub={choose ? k : '按动作设置每一组'}
      tone="training"
      action={
        !cardio &&
        !draft && (
          <button className="primary" onClick={() => push('editor')}>
            <Plus size={17} />
            新建模板
          </button>
        )
      }
    >
      {choose && (past || !draft) && (
        <>
          <div className="switcher">
            <button aria-pressed={!cardio} onClick={() => mode(false)}>
              <Dumbbell size={17} />
              力量训练
            </button>
            <button aria-pressed={cardio} onClick={() => mode(true)}>
              <Activity size={17} />
              有氧训练
            </button>
          </div>
          {cardio && (
            <>
              {fields}
              {past ? (
                <CardioEntry k={k} activity={activity} />
              ) : (
                <button
                  className="primary full"
                  style={{ height: 51 }}
                  onClick={() =>
                    start({
                      cardio: true,
                      ...activity,
                      color: '#7543cd',
                      moves: [],
                    })
                  }
                >
                  <Play size={17} fill="currentColor" />
                  开始计时
                </button>
              )}
            </>
          )}
        </>
      )}
      {choose && logs.length > 0 && (
        <section className="finished-workouts">
          <h3 className="workout-heading">
            {past ? '当日已完成' : '今日已完成'}
            <small>{logs.length} 次训练</small>
          </h3>
          {logs.map((w, i) => {
            const { done, total, volume } = summary(w)
            return (
              <button
                key={i}
                className="finished-entry"
                onClick={() => push('editor', { k, index: i })}
              >
                <span className="done-icon">
                  <Check size={15} strokeWidth={2.7} />
                </span>
                <b>{w.name}</b>
                {w.cardio ? (
                  <>
                    <span>有氧</span>
                    <span>{clock(w.seconds)}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {done} / {total} 组
                    </span>
                    <span>{num(volume)} kg</span>
                  </>
                )}
                <ChevronRight size={16} opacity={0.65} />
              </button>
            )
          })}
        </section>
      )}
      {choose && draft ? (
        <div className="soft">
          <h3>进行中 · {draft.name}</h3>
          <button
            className="primary full"
            onClick={() => push('workout', { k })}
          >
            继续{past ? '补记' : '训练'}
          </button>
        </div>
      ) : cardio ? null : (
        <>
          {choose && (
            <h3 className="workout-heading">
              选择训练模板<small>{db.templates.length} 个模板</small>
            </h3>
          )}
          {db.templates.map((t) => {
            const counts =
              t.moves.length + ' 个动作 · ' + summary(t).total + ' 组'
            const moves = t.moves.map((m) => m.name).join(' / ')
            if (!choose)
              return (
                <Snapshot
                  key={t.id}
                  w={t}
                  onClick={() => start(t)}
                  sub={counts + ' · ' + moves}
                />
              )
            return (
              <button
                className="workout-choice"
                key={t.id}
                onClick={() => start(t)}
              >
                <span
                  className="template-stripe"
                  style={{ background: t.color }}
                />
                <span className="template-info">
                  <span>
                    <b>{t.name}</b>
                    <small>{counts}</small>
                  </span>
                  <small>{moves}</small>
                </span>
                <span className="template-action">
                  {past ? (
                    <Plus size={14} />
                  ) : (
                    <Play size={12} fill="currentColor" />
                  )}
                  {past ? '补记' : '开始'}
                </span>
              </button>
            )
          })}
          {!db.templates.length && (
            <Empty>先新建训练模板，添加动作后就能开始训练。</Empty>
          )}
        </>
      )}
      {!choose && (
        <>
          {Object.entries(db.drafts).map(([d, w]) => (
            <Row
              key={d}
              title={'继续 · ' + w.name}
              sub={d}
              onClick={() => push('workout', { k: d })}
            />
          ))}
        </>
      )}
    </Page>
  )
}
function MoveList({ w, edit, open }) {
  const { ask } = useApp()
  function swap(i, j) {
    const moves = [...w.moves]
    ;[moves[i], moves[j]] = [moves[j], moves[i]]
    edit({ ...w, moves })
  }
  return w.moves.map((m, i) => (
    <div key={i} className="move">
      <button className="grow" onClick={() => open(i)}>
        <b>
          {i + 1}. {m.name}
        </b>
        <small>{m.sets.length} 组 · 点击编辑</small>
      </button>
      <button
        className="icon"
        aria-label="上移"
        disabled={!i}
        onClick={() => swap(i, i - 1)}
      >
        <ArrowUp size={16} />
      </button>
      <button
        className="icon"
        aria-label="下移"
        disabled={i === w.moves.length - 1}
        onClick={() => swap(i, i + 1)}
      >
        <ArrowDown size={16} />
      </button>
      <Delete
        label="删除动作"
        onClick={() =>
          ask({ action: '移除', tone: 'training' }, '移除动作？', m.name, () =>
            edit({ ...w, moves: w.moves.filter((_, j) => i !== j) }),
          )
        }
      />
    </div>
  ))
}
export function TemplateEdit({ id, k, index }) {
  const {
    db,
    update: personal,
    updateCatalog,
    ask,
    pop,
    push,
    toast,
    names,
    member,
  } = useApp()
  const update = k ? personal : updateCatalog
  const [w, edit] = useState(() =>
    structuredClone(
      k
        ? db.logs[k][index]
        : id
          ? db.templates.find((t) => t.id === id)
          : { name: '', moves: [], id: 't' + Date.now(), color: palette[0] },
    ),
  )
  const { activity, fields } = useCardioChoice(w.cardio ? w : null)
  if (w.cardio)
    return (
      <Page tone="training" title="编辑有氧训练" sub={k}>
        {fields}
        <CardioEntry k={k} activity={activity} record={w} index={index} />
        <button className="danger" onClick={remove}>
          删除这次训练
        </button>
      </Page>
    )
  function open(i) {
    push('exercise', {
      initial: w.moves[i],
      history: !!k,
      onSave: (m) => {
        const moves = [...w.moves]
        moves[i] = m
        edit({ ...w, moves })
      },
    })
  }
  function save() {
    if (!w.name.trim() || !w.moves.length) return toast('请填写名称并添加动作')
    if (k && !summary(w).done) return toast('请至少勾选一组训练')
    update((d) => {
      const list = k ? d.logs[k] : d.templates
      list[k ? index : id ? list.findIndex((t) => t.id === id) : list.length] =
        { ...w, name: w.name.trim() }
    })
    pop()
    toast('已保存' + (k ? '训练记录' : '模板'))
  }
  function remove() {
    ask(
      { action: '删除', tone: 'training' },
      k ? '删除这次训练？' : '删除这个模板？',
      k ? '统计会同步更新。' : '将删除共用模板，已完成的训练保留。',
      () => {
        update((d) => {
          if (k) d.logs[k].splice(index, 1)
          else d.templates = d.templates.filter((t) => t.id !== id)
        })
        pop()
      },
    )
  }
  return (
    <Page
      tone="training"
      title={k ? '编辑训练记录' : id ? '编辑训练模板' : '新建训练模板'}
      sub={k ? names[member] + ' · ' + k : '训练模板'}
      action={
        <button className="primary" onClick={save}>
          保存
        </button>
      }
    >
      <label>
        {k ? '训练' : '模板'}名称
        <input
          value={w.name}
          maxLength="32"
          placeholder="例如 背部训练"
          onChange={(e) => edit({ ...w, name: e.target.value })}
        />
      </label>
      <p>标识颜色</p>
      <div className="colors">
        {palette.map((c, i) => (
          <button
            key={c}
            style={{ background: c }}
            aria-label={['蓝', '青', '绿', '金', '粉', '紫'][i]}
            aria-pressed={w.color === c}
            onClick={() => edit({ ...w, color: c })}
          >
            {w.color === c && <Check />}
          </button>
        ))}
      </div>
      {k && (
        <p>
          {w.past ? '补记训练' : clock(w.seconds)} · 已完成 {summary(w).done} 组
          · {num(summary(w).volume)} kg
        </p>
      )}
      <h3>
        训练动作
        <button className="link" onClick={() => open(w.moves.length)}>
          <Plus size={16} />
          添加动作
        </button>
      </h3>
      <MoveList {...{ w, edit, open }} />
      {!w.moves.length && (
        <Empty>添加一个动作，设置重量、次数和组间休息。</Empty>
      )}
      {(id || k) && (
        <button className="danger" onClick={remove}>
          {k ? '删除这次训练' : '删除模板'}
        </button>
      )}
    </Page>
  )
}
function timeNow() {
  return Date.now()
}
function useTick() {
  const [, set] = useState(0)
  useEffect(() => {
    const t = setInterval(() => set(timeNow()), 300)
    return () => clearInterval(t)
  }, [])
}
function plan(moves) {
  return moves.map(({ name, sets }) => ({
    name,
    sets: sets.map(({ kg, reps, rest }) => ({ kg, reps, rest, done: false })),
  }))
}

export function ActiveWorkout({ home }) {
  const { db, push, update } = useApp()
  const entries = Object.entries(db.drafts)
    .filter(([, w]) => !w.past)
    .sort(([a], [b]) => b.localeCompare(a))
  const current = entries.find(([, w]) => w.start) || entries[0]
  const deadline = Math.min(
    ...entries.map(([, w]) => w.resting?.end || Infinity),
  )

  useEffect(() => {
    const end = Number.isFinite(deadline) ? deadline : 0
    window.YuejiTimer?.schedule(end)
    window.webkit?.messageHandlers?.restTimer?.postMessage(end)
    if (!end) return
    const timer = setTimeout(
      () => {
        update((d) => {
          for (const draft of Object.values(d.drafts)) {
            if (draft.resting?.end === end) delete draft.resting
          }
        })
      },
      Math.max(0, end - Date.now()) + 450,
    )
    return () => clearTimeout(timer)
  }, [deadline, db.drafts])
  if (!home || !current) return null
  const [k, w] = current
  return <WorkoutBubble w={w} open={() => push('workout', { k })} />
}
function WorkoutBubble({ w, open }) {
  const { member, names } = useApp()
  useTick()
  const seconds = elapsed(w)
  return (
    <button
      className="workout-bubble"

      onClick={open}
      aria-label={'继续训练 · ' + w.name}
    >
      <span style={{ fontSize: 10 }}>{names[member]}</span>
      <b style={{ fontSize: seconds >= 3600 ? 10 : 14 }}>{clock(seconds)}</b>
    </button>
  )
}
export function Workout({ k }) {
  const { db, update, updateCatalog, ask, pop, push, toast } = useApp(),
    w = db.drafts[k]
  useTick()
  if (!w) return null
  const a = summary(w)
  function toggle() {
    update((d) => {
      const v = d.drafts[k]
      v.seconds = elapsed(v)
      v.start = v.start ? null : Date.now()
    })
  }
  function save() {
    if (w.cardio && elapsed(w) < 1) return toast('请至少计时一秒')
    if (!w.cardio && !a.done) return toast('请先勾选至少一组训练')
    const recorded = update((d) => {
      const v = d.drafts[k]
      v.seconds = elapsed(v)
      v.start = null
      delete v.resting
      ;(d.logs[k] ??= []).push(v)
      delete d.drafts[k]
    })
    pop()
    if (!recorded) return toast('训练仅在本页生效，未能保存到本机')
    const template = db.templates.find((t) => t.id === w.id)
    const moves = plan(w.moves)
    if (
      !w.past &&
      template &&
      JSON.stringify(moves) !== JSON.stringify(plan(template.moves))
    ) {
      ask(
        { action: '更新', tone: 'training' },
        '更新「' + template.name + '」模板？',
        '本次训练已记录。用这次的动作、组数、重量、次数和休息时间替换模板？完成状态不会复制。',
        () => {
          const saved = updateCatalog((d) => {
            const target = d.templates.find((t) => t.id === w.id)
            if (target) target.moves = moves
          })
          toast(saved ? '训练模板已更新' : '仅本页生效，未写入本机')
        },
      )
    } else toast('已保存 ' + md(k) + ' 的训练')
  }
  if (w.cardio) {
    const Icon = icons[sports.indexOf(w.name)] || Activity
    const n = elapsed(w)
    return (
      <Page title="有氧训练" tone="training" sub={k}>
        <div className="running">
          <div className="type">
            <Icon size={25} />
            {w.name}
          </div>
          <div className="dial">
            <div>
              <i style={{ background: w.start ? '' : '#9da6b6' }} />
              {w.start ? '计时中' : '已暂停'}
            </div>
            <strong>
              {n < 3600 ? '00:' : ''}
              {clock(n)}
            </strong>
            <small>训练时长</small>
          </div>
          <div className="btns">
            <button onClick={toggle}>
              {w.start ? (
                <>
                  <Pause size={18} fill="currentColor" />
                  暂停
                </>
              ) : (
                <>
                  <Play size={18} fill="currentColor" />
                  继续
                </>
              )}
            </button>
            <button onClick={save}>
              <Check size={21} />
              完成训练
            </button>
          </div>
          <p>
            {w.start ? '返回月历后，计时会继续。' : '暂停期间不计入训练时长。'}
          </p>
          <button
            className="danger"
            onClick={() =>
              ask(
                { action: '放弃', tone: 'training' },
                '放弃本次训练？',
                '这次训练的草稿将被删除。',
                () => {
                  update((d) => delete d.drafts[k])
                  pop()
                },
              )
            }
          >
            放弃本次训练
          </button>
        </div>
      </Page>
    )
  }
  function add() {
    push('exercise', {
      history: w.past,
      onSave: (m) => update((d) => d.drafts[k].moves.push(m)),
    })
  }
  return (
    <Page
      tone="training"
      title={w.name}
      sub={k + ' · ' + (w.past ? '补记训练 · 不计时' : '草稿自动保存')}
      action={
        <button className="primary" onClick={save}>
          {w.past ? '保存记录' : '完成'}
        </button>
      }
    >
      {!w.past && (
        <div className="flex">
          <b className="clock">{clock(elapsed(w))}</b>
          <button
            className="icon"
            aria-label={w.start ? '暂停' : '继续计时'}
            onClick={toggle}
          >
            {w.start ? <Pause /> : <Play />}
          </button>
        </div>
      )}
      {w.resting && w.resting.end > Date.now() && (
        <button
          className="outline full"
          onClick={() => push('exercise', { k, i: w.resting.idx })}
        >
          <Timer size={16} />
          休息剩余 {clock(Math.ceil((w.resting.end - Date.now()) / 1000))}
        </button>
      )}
      <Metrics
        items={[
          ['完成组数', a.done + ' / ' + a.total],
          ['完成动作', a.moves + ' / ' + w.moves.length],
          ['容量', num(a.volume) + ' kg'],
        ]}
      />
      <h3>
        训练动作{' '}
        <button className="link" onClick={add}>
          <Plus size={16} />
          添加动作
        </button>
      </h3>
      {w.moves.map((m, i) => {
        const n = m.sets.filter((s) => s.done).length
        return (
          <div className="choice" key={i}>
            <Row
              title={m.name}
              value={n + ' / ' + m.sets.length + ' 组'}
              onClick={() => push('exercise', { k, i })}
            />
            <progress max={m.sets.length} value={n} />
          </div>
        )
      })}
      <button
        className="danger"
        onClick={() =>
          ask(
            { action: '放弃', tone: 'training' },
            '放弃本次训练？',
            '这次训练的草稿将被删除。',
            () => {
              update((d) => delete d.drafts[k])
              pop()
            },
          )
        }
      >
        放弃本次训练
      </button>
    </Page>
  )
}
export function Exercise({ initial, history, onSave, k, i }) {
  const { db, update, pop, toast, ask } = useApp(),
    w = db.drafts[k]
  const [revision, refreshInputs] = useState(0)
  const [idx, change] = useState(
      w?.resting?.end > Date.now() ? w.resting.idx : i,
    ),
    [form, set] = useState(initial || { name: '', sets: [single()] })
  const m = k ? w.moves[idx] : form,
    record = k || history
  const timed = k && !w.past
  const resting = timed && w.resting
  const lastRest = React.useRef(resting)
  useEffect(() => {
    if (lastRest.current && !resting) {
      if (next >= 0) change(next)
      else pop()
    }
    lastRest.current = resting
  }, [resting])
  const first = m.sets.findIndex((s) => !s.done)
  const nextIdx =
    w && w.moves.findIndex((x, j) => j > idx && x.sets.some((s) => !s.done))
  const next =
    w &&
    (first !== -1
      ? idx
      : nextIdx >= 0
        ? nextIdx
        : w.moves.findIndex((x) => x.sets.some((s) => !s.done)))
  function changeM(v) {
    if (k) update((d) => (d.drafts[k].moves[idx] = v))
    else set(v)
  }
  function patch(j, part) {
    const sets = m.sets.map((a, b) => (j === b ? { ...a, ...part } : a))
    changeM({ ...m, sets })
  }
  function fillDown(j) {
    const { kg, reps, rest } = m.sets[j]
    changeM({
      ...m,
      sets: m.sets.map((s, n) => (n > j ? { ...s, kg, reps, rest } : s)),
    })
    refreshInputs((v) => v + 1)
    toast('已填充后续 ' + (m.sets.length - j - 1) + ' 组')
  }
  function toggle(s, j) {
    patch(j, { done: !s.done })
    if (!s.done && timed) {
      if (s.rest > 0)
        update(
          (d) =>
            (d.drafts[k].resting = {
              end: Date.now() + s.rest * 1000,
              total: s.rest,
              idx,
            }),
        )
      else if (m.sets.every((a, b) => b === j || a.done)) {
        const target =
          nextIdx >= 0
            ? nextIdx
            : w.moves.findIndex(
                (x, b) => b !== idx && x.sets.some((a) => !a.done),
              )
        if (target >= 0) change(target)
        else pop()
      }
    }
  }
  function finishRest() {
    update((d) => delete d.drafts[k].resting)
  }
  function adjust(n) {
    update((d) => {
      const r = d.drafts[k].resting
      r.end += n * 1000
      r.total = Math.max(1, r.total + n)
    })
  }
  function save() {
    if (!m.name.trim()) return toast('请输入动作名称')
    onSave({ ...m, name: m.name.trim() })
    pop()
  }
  const numeric = (s, j, key, max, min, step) => (
    <input
      key={idx + '-' + key + j}
      type="number"
      aria-label={key + ' ' + (j + 1)}
      min={min}
      max={max}
      step={step}
      inputMode={step === 1 ? 'numeric' : 'decimal'}
      defaultValue={s[key]}
      onChange={(e) => {
        if (e.target.value && e.target.validity.valid)
          patch(j, { [key]: +e.target.value })
      }}
      onBlur={(e) => {
        e.target.value = s[key]
      }}
    />
  )
  return (
    <Page
      title={k ? m.name : initial ? '编辑训练动作' : '添加训练动作'}
      tone="training"
      sub={k ? (w.past ? '补记训练' : '按组记录') : '训练动作'}
      action={
        <button className="primary" onClick={k ? pop : save}>
          {k ? '返回总览' : '保存动作'}
        </button>
      }
    >
      {!k && (
        <label>
          动作名称
          <input
            placeholder="例如 绳索直臂下压"
            value={m.name}
            maxLength="40"
            onChange={(e) => set({ ...m, name: e.target.value })}
          />
        </label>
      )}
      <div
        key={m.sets.length + '-' + revision}
        className={'setTable' + (record ? ' record' : '')}
      >
        <div className="setRow">
          <span>组</span>
          <span>重量 kg</span>
          <span>次数</span>
          <span>休息秒</span>
          {record && <span>完成</span>}
        </div>
        {m.sets.map((s, j) => (
          <div
            key={j}
            className={
              'setRow' +
              (s.done ? ' done' : record && j === first ? ' focus' : '')
            }
          >
            {j + 1 < m.sets.length ? (
              <button
                className="fill-down"
                aria-label={'将第' + (j + 1) + '组填充到后续组'}
                onClick={() => fillDown(j)}
              >
                <b>{j + 1}</b>
                <ArrowDownToLine size={14} />
              </button>
            ) : (
              <b>{j + 1}</b>
            )}
            {numeric(s, j, 'kg', 9999, 0, 0.1)}
            {numeric(s, j, 'reps', 9999, 1, 1)}
            {numeric(s, j, 'rest', 600, 0, 1)}
            {record && (
              <button
                aria-label={'完成第' + (j + 1) + '组'}
                className={s.done ? 'primary' : 'outline'}
                aria-pressed={s.done}
                onClick={() => toggle(s, j)}
              >
                <Check size={17} />
              </button>
            )}
            {m.sets.length > 1 && (
              <Delete
                label="删除这一组"
                onClick={() =>
                  ask(
                    { action: '删除', tone: 'training' },
                    '删除这一组？',
                    '第 ' + (j + 1) + ' 组',
                    () =>
                      changeM({ ...m, sets: m.sets.filter((_, l) => l !== j) }),
                  )
                }
              />
            )}
          </div>
        ))}
      </div>
      <button
        className="outline full"
        onClick={() =>
          changeM({
            ...m,
            sets: [...m.sets, { ...m.sets.at(-1), done: false }],
          })
        }
      >
        <Plus size={16} />
        新增一组
      </button>
      <small>
        点组号下箭头，将重量、次数和休息秒数复制到后续各组。休息设为 0 可跳过。
        {timed
          ? '勾选后开始组间倒计时。'
          : record
            ? '编辑记录不会启动计时。'
            : '新增组沿用上一组的设置。'}
      </small>
      {resting && (
        <Rest
          r={resting}
          adjust={adjust}
          finish={finishRest}
          next={
            next >= 0
              ? w.moves[next].name +
                ' · 第 ' +
                (w.moves[next].sets.findIndex((s) => !s.done) + 1) +
                ' 组'
              : '全部训练组已完成'
          }
        />
      )}
    </Page>
  )
}
function Rest({ r, adjust, finish, next }) {
  useTick()
  const remaining = Math.max(0, Math.ceil((r.end - Date.now()) / 1000))
  useEffect(() => {
    if (
      !remaining &&
      !window.YuejiTimer &&
      !window.webkit?.messageHandlers?.restTimer
    )
      navigator.vibrate?.(200)
  }, [remaining])
  return (
    <div className="rest">
      <div>
        <h2>组间休息</h2>
        <div
          className="ring"
          style={{ '--sweep': (remaining / r.total) * 360 + 'deg' }}
        >
          <b>{clock(remaining)}</b>
        </div>
        <p>{next}</p>
        <div className="flex">
          <button className="outline grow" onClick={() => adjust(-10)}>
            − 10 秒
          </button>
          <button className="outline grow" onClick={() => adjust(10)}>
            + 10 秒
          </button>
        </div>
        <button className="primary full" onClick={finish}>
          结束休息
        </button>
      </div>
    </div>
  )
}
export function Stats() {
  const { db, push, today } = useApp()
  const list = Object.entries(db.logs)
    .flatMap(([k, arr]) =>
      arr.map((w, index) => ({ k, w, index, ...summary(w) })),
    )
    .reverse()
    .sort((a, b) => b.k.localeCompare(a.k))
  const volume = (rows) => sum(rows, (t) => t.volume)
  const groups = [...new Set(list.map((a) => a.w.id))].map((id) =>
    list.filter((a) => a.w.id === id),
  )
  return (
    <Page title="历史训练统计" tone="training">
      <Metrics
        items={[
          ['训练次数', list.length + ' 次'],
          [
            '累计时长',
            Math.round(sum(list, (t) => t.w.seconds) / 60) + ' 分钟',
          ],
          ['完成组数', sum(list, (t) => t.done) + ' 组'],
          ['总容量', num(volume(list)) + ' kg'],
        ]}
      />
      <h3>
        近 6 个月训练容量 <small>kg</small>
      </h3>
      <Bars
        entries={times(6, (i) => {
          const key = move(today.slice(0, 7), i - 5),
            rows = list.filter((a) => a.k.startsWith(key))
          return {
            key,
            label: +key.slice(5) + '月',
            value: volume(rows),
            sub: rows.length + ' 次',
          }
        })}
      />
      <h3>按模板统计</h3>
      {groups.map((rows) => (
        <Row
          key={rows[0].w.id}
          title={rows[0].w.name}
          sub={rows.length + ' 次 · ' + sum(rows, (a) => a.done) + ' 组'}
          value={num(volume(rows)) + ' kg'}
        />
      ))}
      <h3>全部训练</h3>
      {!list.length && <Empty>暂无训练记录</Empty>}
      {list.map(({ k, w, index, done, volume }) => (
        <Snapshot
          key={k + index}
          w={w}
          sub={
            k +
            ' · ' +
            (w.past ? '补记' : clock(w.seconds)) +
            ' · ' +
            done +
            ' 组 · ' +
            num(volume) +
            ' kg'
          }
          onClick={() => push('editor', { k, index })}
        />
      ))}
    </Page>
  )
}
