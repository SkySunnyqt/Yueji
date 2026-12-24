import './details.css'
import React, { useState } from 'react'
import {
  ChartNoAxesCombined,
  Settings,
  Scale,
  Flame,
  Dumbbell,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  add,
  md,
  weekSeries,
  trainingPoint,
  num,
  move,
  diff,
  week,
  kcals,
  clock,
  summary,
  sum,
  times,
} from './model'
import { useApp, Page, Row } from './ui'
import './compare.css'
const metrics = [
  ['weight', Scale, '体重', '最新记录', 'kg', ['#138775', '#68c7b5']],
  ['food', Flame, '饮食', '日均摄入', '大卡', ['#e97a1e', '#ffc27c']],
  ['stats', Dumbbell, '训练', '累计完成', '组', ['#7543cd', '#ba9aef']],
]
function Measure({ duration, setDuration }) {
  return (
    <div className="measure">
      {['时长', '组数'].map((label, i) => (
        <button
          key={label}
          aria-pressed={duration === (i === 0)}
          onClick={() => setDuration(i === 0)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
function minutes(v) {
  return v > 0 && v < 0.05 ? '<0.1' : num(v)
}
function durationNote(logs) {
  const [, total, a, missing] = trainingPoint('', logs)
  if (total == null) return missing ? '力量未计时' : '暂无记录'
  return (
    '力量 ' +
    (missing && total === a ? '未计时' : minutes(total - a) + ' 分') +
    ' · 有氧 ' +
    minutes(a) +
    ' 分'
  )
}
function Split({ series, linked }) {
  const selected = linked != null
  return (
    <div className="split">
      {(selected ? series : [null]).map((row, n) => {
        const [, v, a, missing] = row?.[linked] || []
        if (selected && v == null && !missing)
          return (
            <span key={n} style={{ flex: 1, justifyContent: 'center' }}>
              —
            </span>
          )
        return (
          <span key={n} style={{ flex: 1, justifyContent: 'center' }}>
            <i />
            力量
            {selected
              ? missing && !((v || 0) - a)
                ? '未计时'
                : minutes((v || 0) - a) + '分'
              : ''}
            <i />
            有氧{selected ? minutes(a) + '分' : ''}
          </span>
        )
      })}
    </div>
  )
}
function Plot({
  duration = false,
  series,
  colors,
  weight,
  targets,
  names,
  today,
  id,
  linked,
  pick,
}) {
  const [local, setLocal] = useState(null)
  const index = pick ? linked : local,
    select = pick || setLocal
  const root = React.useRef(null)
  React.useEffect(() => {
    if (pick || index === null) return
    const clear = (e) => {
      if (!root.current?.contains(e.target)) select(null)
    }
    document.addEventListener('pointerdown', clear, true)
    return () => document.removeEventListener('pointerdown', clear, true)
  }, [index])
  const selectedColors = {
    weight: ['#70b8ab', '#a6ded2'],
    food: ['#f6b16f', '#ffdaae'],
    stats: ['#aa88e4', '#d6c1f5'],
  }[id]
  const unit = duration ? '分钟' : metrics.find((m) => m[0] === id)[4]
  const dateTitle = (k) =>
    k.length === 7
      ? k.slice(0, 4) +
        '年' +
        Number(k.slice(5)) +
        '月 · ' +
        (id === 'stats' ? '合计' : '日均')
      : md(k) + (k === today ? ' · 今天' : '')
  const reading = (n, i) => {
    const v = series[n][i][1]
    if (duration)
      return v == null
        ? series[n][i][3]
          ? '未计时'
          : '未记录'
        : minutes(v) + ' 分钟'
    return v == null ? '未记录' : (weight ? v.toFixed(2) : num(v)) + ' ' + unit
  }

  const points = series
    .flat()
    .map(([, v]) => v)
    .filter((v) => v != null)
  const values = points.concat(targets.filter(Boolean))
  if (!values.length && series.some((row) => row.some((t) => t[4] > 0)))
    values.push(0)
  if (!values.length) return <div className="blank">这段时间暂无记录</div>
  const max = Math.max(...values),
    min = Math.min(...values)
  const step = weight
    ? Math.max(0.2, Math.ceil((max - min) * 4) / 10)
    : Math.max(
        1,
        Math.ceil(max / 3 / (max > 500 ? 100 : 1)) * (max > 500 ? 100 : 1),
      )
  const low = weight ? Math.round(((max + min) / 2 - 1.5 * step) * 10) / 10 : 0
  const length = series[0].length,
    dense = length > 7
  const barWidth = series.length === 1 ? (dense ? 6 : 18) : dense ? 3.6 : 11
  const x = (i) => 50 + (i * 279.6) / (length - 1),
    y = (v) => 117 - ((v - low) * 34) / step
  return (
    <div className="tapChart" ref={root}>
      <svg
        className="plot"
        viewBox="0 0 347 146"
        onKeyDown={(e) => {
          if (e.key === 'Escape') select(null)
        }}
      >
        {duration && (
          <defs>
            <pattern
              id={pick ? 'weekStripe' : 'detailStripe'}
              width={dense ? 3 : 5}
              height={dense ? 3 : 5}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect
                width={dense ? 1 : 2}
                height="5"
                fill="white"
                opacity=".65"
              />
            </pattern>
          </defs>
        )}
        {index !== null && (
          <rect
            x={x(index) - (dense ? 4.5 : 17)}
            y={5}
            height={117}
            width={dense ? 9 : 34}
            rx={5}
            fill={colors[0]}
            opacity=".10"
          />
        )}
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <path
              d={'M32 ' + (117 - i * 34) + 'H345'}
              stroke="#e9eef5"
              strokeDasharray={i && !weight ? '3 3' : undefined}
            />
            <text textAnchor="end" x="28" y={120 - i * 34}>
              {+(low + i * step).toFixed(1)}
            </text>
          </g>
        ))}
        {series[0].map(
          ([k], i) =>
            (!dense || [0, 6, 12, 18, 24, 29].includes(i)) && (
              <text
                key={k}
                style={
                  i === index ? { fill: '#2269df', fontWeight: 700 } : undefined
                }
                x={x(i)}
                y="137"
                textAnchor="middle"
              >
                {k.length === 7
                  ? +k.slice(5) + '月'
                  : k === today
                    ? '今天'
                    : +k.slice(5, 7) + '/' + k.slice(8)}
              </text>
            ),
        )}
        {series.map((row, n) => (
          <g key={n} fill={colors[n]}>
            {weight && (
              <path
                d={row
                  .map(([, v], i) =>
                    v == null
                      ? ''
                      : (row[i - 1]?.[1] != null ? 'L' : 'M') +
                        x(i) +
                        ' ' +
                        y(v),
                  )
                  .join(' ')}
                fill="none"
                stroke={colors[n]}
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            )}
            {row.map(([k, v], i) =>
              v == null && !row[i][4] ? null : weight ? (
                <circle
                  key={k}
                  fill={index === i ? selectedColors[n] : colors[n]}
                  cx={x(i)}
                  cy={y(v)}
                  r={index === i ? (dense ? 3.6 : 5.2) : dense ? 2.3 : 3.8}
                  stroke="white"
                  strokeWidth="1.6"
                />
              ) : (
                <g
                  key={k}
                  transform={`translate(${x(i) + (series.length === 1 ? (dense ? -3 : -9) : dense ? (n ? 0.4 : -4) : n ? 1.5 : -12.5)} 0)`}
                >
                  <rect
                    fill={index === i ? selectedColors[n] : colors[n]}
                    y={y(v)}
                    width={barWidth}
                    height={117 - y(v)}
                    rx={dense ? 1 : 3}
                  />
                  {row[i][4] > 0 && (
                    <text
                      className="setCount"
                      x={barWidth / 2}
                      y={y(v ?? 0) - 4}
                      textAnchor="middle"
                      fontWeight="700"
                      fontSize={10.5}
                      fill={n ? '#9056ca' : '#6537bb'}
                      textLength={String(row[i][4]).length > 2 ? 12 : undefined}
                      lengthAdjust="spacingAndGlyphs"
                    >
                      {row[i][4]}
                    </text>
                  )}
                  {duration && row[i][2] > 0 && (
                    <rect
                      y={y(v)}
                      width={barWidth}
                      height={y(v - row[i][2]) - y(v)}
                      fill={pick ? 'url(#weekStripe)' : 'url(#detailStripe)'}
                      rx={dense ? 1 : 3}
                    />
                  )}
                </g>
              ),
            )}
          </g>
        ))}
        {targets.map((v, i) => {
          if (!(v > 0)) return null
          const equal = targets.length === 2 && +targets[0] === +targets[1]
          const line = 'M32 ' + y(v) + ' H345'
          const dash = equal ? '5 9' : '5 4'
          const offset = equal && i === 1 ? 7 : 0
          return (
            <g
              key={i}
              className="goal-line"
              data-value={v}
              fill="none"
              strokeDasharray={dash}
              strokeDashoffset={offset}
            >
              <path d={line} stroke="white" strokeWidth="3" />
              <path
                d={line}
                stroke={weight ? colors[i] : ['#bf5e0c', '#ffab4a'][i]}
                strokeWidth="1.8"
              />
            </g>
          )
        })}
        {series[0].map(([k], i) => {
          const left = i === 0 ? 31 : (x(i - 1) + x(i)) / 2
          const right = i === length - 1 ? 347 : (x(i + 1) + x(i)) / 2
          const toggle = () => select(index === i ? null : i)
          return (
            <rect
              key={k}
              className="dateHit"
              x={left}
              width={right - left}
              y={0}
              height={146}
              fill="transparent"
              role="button"
              tabIndex="0"
              aria-label={dateTitle(k) + '，查看数据'}
              aria-pressed={i === index}
              onClick={toggle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  toggle()
                }
              }}
            />
          )
        })}
      </svg>
      {!pick && index !== null && (
        <div
          role="status"
          className="tapRead"
          style={index < length / 2 ? { right: 2 } : { left: 6 }}
        >
          <div>{dateTitle(series[0][index][0])}</div>
          {series.map((_, n) => (
            <div key={n}>
              <i style={{ background: colors[n] }} />
              {names[n]}
              <b>{reading(n, index)}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
function visibleTrends(display) {
  return metrics
    .map(([id]) => id)
    .filter(
      (id) =>
        display[{ weight: 'weight', food: 'diet', stats: 'training' }[id]],
    )
}
export default function Compare() {
  const { display } = useApp().people[0].db
  const visible = visibleTrends(display)
  const duration = true
  const { people, names, today, push } = useApp()
  const [offset, setOffset] = useState(0)
  const end = add(today, offset)
  const [selection, setDay] = useState(null)
  const day =
    selection && selection <= end && selection >= add(end, -6)
      ? selection
      : null
  const linked = day === null ? null : diff(day, add(end, -6))
  const pick = (i) => setDay(i === null ? null : add(end, i - 6))
  const duo = names.length > 1
  if (!visible.length)
    return (
      <main className="emptyTrends">
        <ChartNoAxesCombined />
        <b>已隐藏全部趋势图</b>
        <p>
          体重、饮食和训练记录都已保留。
          <br />
          在设置中打开任一项，即可查看对应趋势。
        </p>
        <button onClick={() => push('settings')}>
          <Settings size={16} />
          前往设置
        </button>
      </main>
    )
  return (
    <main
      id="compare"
      data-count={visible.length}
      className={duo ? 'dual' : 'one'}
    >
      <div className="dates">
        {day ? (
          <button className="dayChip" onClick={() => pick(null)}>
            {md(day)} <span>×</span>
          </button>
        ) : (
          <button onClick={() => setOffset(0)}>
            <b>{offset ? '回到今天' : '近 7 天'}</b>
          </button>
        )}
        <span>
          <button
            aria-label="上一周"
            onClick={() => {
              setDay(null)
              setOffset(offset - 7)
            }}
          >
            <ChevronLeft size={18} />
          </button>
          {md(add(end, -6))} – {md(end)}
          <button
            aria-label="下一周"
            disabled={!offset}
            onClick={() => {
              setDay(null)
              setOffset(offset + 7)
            }}
          >
            <ChevronRight size={18} />
          </button>
        </span>
      </div>
      {metrics
        .filter(([id]) => visible.includes(id))
        .map(([id, Icon, label, note, unit, colors]) => {
          const weight = id === 'weight'
          const timed = id === 'stats' && duration
          if (timed) unit = '分钟'
          const series = people.map(({ db }) =>
            id === 'stats'
              ? times(7, (i) => {
                  const k = add(end, i - 6)
                  return [
                    ...trainingPoint(k, db.logs[k]),
                    trainingPoint(k, db.logs[k], false)[1] || 0,
                  ]
                })
              : weekSeries(db, end, id),
          )
          const latest = weight
            ? series.map((row) => row.filter(([, v]) => v != null).at(-1)?.[0])
            : []
          const sameDate = latest[0] && latest.every((k) => k === latest[0])
          const caption = day
            ? {
                weight: '当日体重',
                food: '当日摄入',
                stats: '当日合计',
              }[id]
            : {
                weight: (sameDate ? md(latest[0]) + ' · ' : '') + '最新体重',
                food: '7 天日均摄入',
                stats: '7 天累计',
              }[id]
          return (
            <section key={id} className={timed ? 'workSummary' : undefined}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button
                  className="cap"
                  aria-label={label + '详情与每日明细'}
                  onClick={() =>
                    push('details', { id, end, initialDuration: duration })
                  }
                >
                  <Icon color={colors[0]} />
                  {label}
                  {duo && <small>{caption}</small>}
                  {id !== 'stats' && (
                    <ChevronRight
                      style={{ marginLeft: 'auto', color: '#8e9cb1' }}
                    />
                  )}
                </button>
                {id === 'stats' && (
                  <>
                    <button
                      aria-label="训练详情"
                      style={{
                        display: 'flex',
                        paddingLeft: 6,
                        color: '#8e9cb1',
                      }}
                      onClick={() =>
                        push('details', { id, end, initialDuration: duration })
                      }
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
              </div>
              <div className="vals">
                {series.map((row, n) => {
                  const data = row
                    .filter(([, v]) => v != null)
                    .map(([, v]) => v)
                  const total = data.reduce((a, b) => a + b, 0)
                  const selected = row[linked]?.[1]
                  const sets = timed
                    ? day
                      ? row[linked][4]
                      : sum(row, (t) => t[4])
                    : 0
                  const val = day
                    ? selected == null
                      ? '—'
                      : weight
                        ? selected.toFixed(2)
                        : timed
                          ? minutes(selected)
                          : num(selected)
                    : !data.length
                      ? '—'
                      : weight
                        ? data.at(-1).toFixed(2)
                        : timed
                          ? minutes(total)
                          : num(
                              id === 'food'
                                ? Math.round(total / data.length)
                                : total,
                            )
                  return (
                    <button
                      className="pairval"
                      key={n}
                      onClick={() =>
                        push('details', { id, end, initialDuration: duration })
                      }
                    >
                      {duo ? (
                        <>
                          <i
                            style={
                              weight
                                ? {
                                    width: 16,
                                    borderTop: '3px solid ' + colors[n],
                                  }
                                : {
                                    width: 5,
                                    height: 14,
                                    borderRadius: 2,
                                    background: colors[n],
                                  }
                            }
                          />
                          <span className="personLabel">{names[n]}</span>
                        </>
                      ) : (
                        <span>{caption}</span>
                      )}
                      <span className={timed ? 'workNumbers' : 'metricValue'}>
                        <b>
                          {val === '—'
                            ? timed &&
                              (day ? row[linked][3] : row.some((t) => t[3]))
                              ? '未计时'
                              : '未记录'
                            : val}
                        </b>
                        {val !== '—' && unit}
                        {sets > 0 && (
                          <span className="setTotal">
                            {' '}
                            · <b>{sets}</b>组
                          </span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
              {timed && (
                <div className="workLegend">
                  {!day && <span>柱高为时长（分钟）　柱顶为组数</span>}
                  <Split {...{ series, linked }} />
                </div>
              )}
              <Plot
                duration={timed}
                id={id}
                linked={linked}
                pick={pick}
                key={end}
                {...{ series, colors, weight, names, today }}
                targets={
                  weight
                    ? people.map(({ db }) => db.weightGoal)
                    : id === 'food'
                      ? people.map((p) => p.db.goal)
                      : []
                }
              />
            </section>
          )
        })}
    </main>
  )
}

const modes = ['近 7 天', '近 30 天', '近 6 个月']
const actions = ['记录体重', '添加饮食', '记录训练']
const routes = ['weight', 'food', 'choose']
export function PickPerson({ j, k }) {
  const { names, push } = useApp()
  return (
    <Page title={actions[j]} sub={k + ' · ' + week(k)}>
      {names.map((name, n) => (
        <Row
          key={n}
          title={name}
          icon={metrics[j][1]}
          tone={['mint', 'orange', 'training'][j]}
          onClick={() => push(routes[j], { k }, n)}
        />
      ))}
    </Page>
  )
}
function daily(db, k, j) {
  if (j === 0) return db.weights[k] ?? null
  if (j === 1) return db.meals[k]?.length ? kcals(db.meals[k]) : null
  return db.logs[k]?.length ? sum(db.logs[k], (w) => summary(w).done) : null
}
function average(values) {
  return sum(values, (v) => v) / values.length
}
function change(x) {
  return (x > 0 ? '+' : '') + x.toFixed(2)
}
export function Details({ id, end, initialDuration = true }) {
  const [duration, setDuration] = useState(initialDuration)
  const timed = id === 'stats' && duration
  const { names, people, pop, push, today } = useApp()
  const j = metrics.findIndex((m) => m[0] === id)
  const [, , title, , , colors] = metrics[j]
  const [mode, setMode] = useState(0),
    [offset, setOffset] = useState(0)
  const monthly = mode === 2,
    size = mode === 0 ? 7 : 30
  const anchor =
    offset === 0
      ? end
      : monthly
        ? add(move(end.slice(0, 7), 1 - 6 * offset) + '-01', -1)
        : add(end, -size * offset)
  const start = monthly
    ? move(anchor.slice(0, 7), -5) + '-01'
    : add(anchor, 1 - size)
  const keys = times(diff(anchor, start) + 1, (i) => add(start, i))
  const rows = people.map(({ db }) =>
    keys.map((k) =>
      j === 2 ? trainingPoint(k, db.logs[k], duration) : [k, daily(db, k, j)],
    ),
  )
  const series = monthly
    ? rows.map((row, n) =>
        times(6, (i) => {
          const m = move(start.slice(0, 7), i)
          if (j === 2)
            return trainingPoint(
              m,
              keys
                .filter((k) => k.startsWith(m))
                .flatMap((k) => people[n].db.logs[k] || []),
              duration,
            )
          const vals = row
            .filter(([k, v]) => k.startsWith(m) && v != null)
            .map(([, v]) => v)
          return [
            m,
            vals.length
              ? j === 2
                ? sum(vals, (v) => v)
                : average(vals)
              : null,
          ]
        }),
      )
    : rows
  const marker = (n) => <i style={{ background: colors[n] }} />
  const dates =
    start.slice(0, 4) +
    '年' +
    md(start) +
    ' – ' +
    (anchor.slice(0, 4) === start.slice(0, 4)
      ? ''
      : anchor.slice(0, 4) + '年') +
    md(anchor)
  function card({ db }, n) {
    const v = rows[n].filter(([, a]) => a != null).map(([, a]) => a)
    const logs = j === 2 ? keys.flatMap((k) => db.logs[k] || []) : []
    const val = !v.length
      ? '—'
      : j === 0
        ? v.at(-1).toFixed(2)
        : timed
          ? minutes(sum(v, (a) => a))
          : num(j === 1 ? Math.round(average(v)) : sum(v, (a) => a))
    const note =
      j === 0
        ? (db.weightGoal
            ? '目标 ' + db.weightGoal.toFixed(1) + ' kg'
            : '未设目标') +
          (v.length > 1 ? ' · 变化 ' + change(v.at(-1) - v[0]) : '')
        : j === 1
          ? db.goal
            ? '每日目标 ' + num(db.goal) + ' 大卡'
            : '未设热量目标'
          : timed
            ? durationNote(logs)
            : logs.length +
              ' 次训练 · ' +
              Math.round(sum(logs, (w) => w.seconds || 0) / 60) +
              ' 分钟'
    return (
      <div key={n}>
        <b>
          {names.length === 1 ? (
            ['最新体重', '日均摄入', timed ? '累计时长' : '累计完成'][j]
          ) : (
            <>
              {marker(n)}
              {names[n]}
            </>
          )}
        </b>
        <strong>
          {val} <em>{['kg', '大卡 / 天', timed ? '分钟' : '组'][j]}</em>
        </strong>
        <small>{note}</small>
      </div>
    )
  }
  function cell({ db }, n, k, i) {
    const v = rows[n][i][1]
    let content = '—'
    if (v != null || (j === 2 && db.logs[k]?.length)) {
      if (j === 0) {
        const prev = Object.keys(db.weights)
          .filter((d) => d < k)
          .sort()
          .at(-1)
        content = (
          <>
            {v.toFixed(2)}
            <small>{prev ? change(v - db.weights[prev]) : '首次'}</small>
          </>
        )
      } else if (j === 1)
        content = (
          <>
            {num(v)}
            {db.goal > 0 && (
              <small style={{ color: v > db.goal ? '#c45135' : undefined }}>
                {Math.round((100 * v) / db.goal)}%
              </small>
            )}
          </>
        )
      else
        content = (
          <>
            {db.logs[k].map((w, index) => (
              <em
                className="badge"
                key={index}
                style={{
                  background:
                    db.templates.find((t) => t.id === w.id)?.color ||
                    w.color ||
                    colors[n],
                }}
              >
                {w.name}
                {w.cardio || timed
                  ? w.seconds
                    ? ' ' + clock(w.seconds)
                    : ' 未计时'
                  : ''}
              </em>
            ))}
            {v > 0 ? (timed ? minutes(v) + ' 分钟' : v + ' 组') : null}
          </>
        )
    }
    return (
      <button
        key={n}
        aria-label={k + names[n] + title}
        onClick={() => push(routes[j], { k }, n)}
      >
        {content}
      </button>
    )
  }
  return (
    <div
      id="details"
      style={{
        '--deep': ['#127c69', '#b96012', '#7543cd'][j],
        '--tint': ['#ecf8f5', '#fff6eb', '#f5f0ff'][j],
      }}
    >
      <header>
        <button aria-label="返回" className="icon" onClick={pop}>
          <ChevronLeft size={19} />
        </button>
        <div>
          <small>数据趋势 · {names.length === 1 ? names[0] : '双人对比'}</small>
          <b>{title}详情</b>
        </div>
        <button
          className="pill"
          onClick={() =>
            names.length === 1
              ? push(routes[j], { k: anchor })
              : push('pickperson', { j, k: anchor })
          }
        >
          {actions[j]}
        </button>
      </header>
      <div className="detailCharts">
        <div className="tabrow">
          {modes.map((m, i) => (
            <button
              key={i}
              aria-pressed={mode === i}
              onClick={() => {
                setMode(i)
                setOffset(0)
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="headrow">
          <button aria-label="上一段" onClick={() => setOffset(offset + 1)}>
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => setOffset(0)}>{dates}</button>
          <button
            aria-label="下一段"
            disabled={!offset}
            onClick={() => setOffset(offset - 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        {j === 2 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <Measure {...{ duration, setDuration }} />
          </div>
        )}
        <div className="summary">{people.map(card)}</div>
        <div id="detailPlot">
          <div className="cap">
            {
              (monthly
                ? [
                    '月均体重',
                    '月内日均摄入',
                    timed ? '每月训练时长' : '每月完成组数',
                  ]
                : ['体重变化', '每日摄入', '完成组数'])[j]
            }
            <small style={{ marginLeft: 'auto' }}>
              {
                [
                  '单位 · kg',
                  '单位 · 大卡',
                  timed ? '单位 · 分钟' : '单位 · 组',
                ][j]
              }
            </small>
          </div>
          {timed && <Split series={series} />}
          <Plot
            duration={timed}
            id={id}
            key={mode + anchor}
            {...{ series, colors, names, today }}
            weight={j === 0}
            targets={
              j === 0
                ? people.map((p) => p.db.weightGoal)
                : id === 'food'
                  ? people.map((p) => p.db.goal)
                  : []
            }
          />
        </div>
        {timed && rows.some((row) => row.some((t) => t[3])) && (
          <p style={{ fontSize: 12, color: '#718098' }}>
            未计时的力量训练仅统计组数。
          </p>
        )}
      </div>
      <div className="detailRows">
        <div className="labelrow">
          <b>每日明细</b>
          <small>
            {
              [
                '体重（kg） / 较上次',
                '大卡 / 目标完成率',
                timed ? '训练项目 / 时长' : '训练项目 / 完成组数',
              ][j]
            }
          </small>
        </div>
        <div className="data col">
          <span>日期</span>
          {names.map((name, n) => (
            <span key={n}>
              {names.length === 1 ? (
                ['体重与变化', '当日热量', timed ? '训练时长' : '完成组数'][j]
              ) : (
                <>
                  {marker(n)}
                  {name}
                </>
              )}
            </span>
          ))}
        </div>
        {keys
          .map((k, i) => (
            <div key={k} className={'data ' + (k === today ? 'today' : '')}>
              <span>
                {k.slice(5).replace('-', '/')}
                <small>{k === today ? '今天' : '周' + week(k).slice(-1)}</small>
              </span>
              {people.map((p, n) => cell(p, n, k, i))}
            </div>
          ))
          .reverse()}
      </div>
    </div>
  )
}
