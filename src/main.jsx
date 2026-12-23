import Compare, { Details, PickPerson } from './Compare'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Heart,
  CalendarDays,
  ChartNoAxesCombined,
  Dumbbell,
  Settings,
  Plus,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Droplet,
  Flame,
  BriefcaseBusiness,
  Weight,
  Utensils,
  LockKeyhole,
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
  ArrowLeftRight,
  ChartColumn,
  Target,
  History,
  CalendarRange,
  RotateCcw,
  UsersRound,
  Trash2,
  Power,
  Undo2,
} from 'lucide-react'
import { AppContext, useApp, Page, Row, Empty } from './ui'
import {
  dayKey,
  add,
  md,
  week,
  grid,
  move,
  date,
  range,
  chinese,
  diff,
  shiftAt,
  shifts,
  within,
  prediction,
  kcals,
  num,
  trainingTiles,
  clock,
  summary,
  barScale,
  weekSeries,
  sum,
} from './model'
import {
  WeightPage,
  FoodPage,
  MealEdit,
  FoodSettings,
  GoalPage,
  WeightChart,
  Shifts,
} from './health'
import {
  ActiveWorkout,
  Templates,
  Workout,
  Stats,
  TemplateEdit,
  Exercise,
} from './training'
import { useDuo } from './records'
import { Anniversary, AnniversaryBanners } from './Anniversary'
import { DatePicker } from './DatePicker'
import './style.css'
const categories = {
  lunar: '农历与节日',
  shift: '倒班',
  period: '经期与预测',
  anniversary: '纪念日',
  training: '训练',
  diet: '饮食热量',
}
function DuoMarks({ k, opts }) {
  const { people } = useApp()
  const active = people.map(({ db }) => shiftAt(db.shift, k)).filter(Boolean)
  return (
    <>
      {opts.shift && active.length > 0 && (
        <span className="marks" style={{ gap: 2 }}>
          {active.map((s, i) => (
            <span
              key={i}
              className={'shift s' + s.type}
              style={active.length > 1 ? { width: 21, padding: 0 } : {}}
            >
              {active.length > 1 ? shifts[s.type][0] : shifts[s.type]}
            </span>
          ))}
        </span>
      )}
      <span className="fitpair">
        {people.map(({ db }, i) => {
          const c = kcals(db.meals[k]),
            over = db.goal && c > db.goal
          const tiles = trainingTiles(db.logs[k] || [])
          return (
            <span key={i}>
              {opts.diet && (
                <i
                  style={{
                    visibility: db.meals[k]?.length ? 'visible' : 'hidden',
                  }}
                >
                  <u
                    style={{
                      width:
                        Math.min(100, (100 * c) / (db.goal || c || 1)) + '%',
                      background: over ? '#e36043' : '#ff9b3d',
                    }}
                  />
                </i>
              )}
              {opts.training && (
                <span className="duoTiles">
                  {tiles.map((t) => {
                    const template = db.templates.find((x) => x.id === t.id)
                    const wide = people.length === 1 && tiles.length === 1
                    const chars = Array.from(
                      t.name.replace(/[+＋ ]/g, '') || t.name,
                    ).slice(0, wide ? 4 : 3)
                    return (
                      <strong
                        key={t.id}
                        title={t.name}
                        className={
                          !wide && chars.length === 3 ? 'threeChar' : ''
                        }
                        style={{ background: template?.color || t.color }}
                      >
                        <span>{chars.join('')}</span>
                      </strong>
                    )
                  })}
                </span>
              )}
            </span>
          )
        })}
      </span>
    </>
  )
}
function Calendar() {
  const { people, names } = useApp()
  const scheduled = people.flatMap(({ db }, i) =>
    db.shift?.enabled ? [names[i]] : [],
  )
  const { db, today, dateKey, pick, month, setMonth, push, selectDay } =
    useApp()
  const days = grid(month),
    opts = db.display,
    next = prediction(db.periods),
    current = db.periods.find((p) => within(today, p)),
    left = next && diff(next, today)
  const status = current
    ? '经期第 ' + (diff(today, current) + 1) + ' 天'
    : !next
      ? '尚未记录经期'
      : left > 0
        ? '距下次经期还有 ' + left + ' 天'
        : left === 0
          ? '预计今天来月经'
          : '已超过预测日期 ' + -left + ' 天'
  const [y, m] = month.split('-')
  const swipe = useRef()
  const gridRef = useRef(null)
  const previousMonth = useRef(month)
  React.useLayoutEffect(() => {
    const previous = previousMonth.current
    previousMonth.current = month
    if (
      previous === month ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const offset = month > previous ? '8%' : '-8%'
    const animation = gridRef.current.animate?.(
      [
        { transform: 'translateX(' + offset + ')', opacity: 0.3 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 235, easing: 'cubic-bezier(.22,.75,.25,1)' },
    )
    return () => animation?.cancel()
  }, [month])
  return (
    <section className="card calendar">
      <div className="toolbar">
        <button className="month" onClick={() => push('month')}>
          {y}年{+m}月<ChevronDown size={18} />
        </button>
        <button
          className="icon"
          aria-label="上个月"
          onClick={() => setMonth(move(month, -1))}
        >
          <ChevronLeft size={20} />
        </button>
        <button
          className="icon"
          aria-label="下个月"
          onClick={() => setMonth(move(month, 1))}
        >
          <ChevronRight size={20} />
        </button>
        {dateKey !== today && (
          <button className="outline today" onClick={() => pick(today)}>
            今天
          </button>
        )}
        <button
          className="outline filter"
          aria-label="显示设置"
          onClick={() => push('filter')}
        >
          <SlidersHorizontal size={16} />
          <span>显示设置</span>
        </button>
      </div>
      {opts.period && (
        <button className="banner" onClick={() => push('period', { k: today })}>
          <Droplet size={18} fill="currentColor" />
          <b>{status}</b>
          <span>{next ? '预计 ' + range(next) : '点击开始记录'}</span>
          <ChevronRight size={17} />
        </button>
      )}
      {opts.anniversary && <AnniversaryBanners />}
      <div className="weekdays">
        {[...'一二三四五六日'].map((d) => (
          <span key={d}>周{d}</span>
        ))}
      </div>
      <div
        ref={gridRef}
        className="days"
        style={{ '--rows': days.length / 7 }}
        onTouchStart={(e) => (swipe.current = e.touches[0])}
        onTouchEnd={(e) => {
          const a = swipe.current,
            b = e.changedTouches[0]
          if (
            a &&
            Math.abs(a.clientX - b.clientX) > 65 &&
            Math.abs(a.clientY - b.clientY) < 50
          )
            setMonth(move(month, a.clientX > b.clientX ? 1 : -1))
        }}
      >
        {days.map((k) => {
          const lunar = chinese(k),
            s = shiftAt(db.shift, k),
            work = db.logs[k] || [],
            c = kcals(db.meals[k]),
            over = db.goal && c > db.goal,
            sel = k === dateKey,
            actual = opts.period && db.periods.some((p) => within(k, p)),
            forecast = opts.period && within(k, next)
          const events = opts.anniversary
            ? db.anniversaries?.filter((a) => a.date === k)
            : undefined
          const tip = [
            k,
            lunar.full,
            events?.map((a) => '纪念日 ' + a.name).join('、'),
            actual ? '经期' : forecast ? '预测经期' : '',
            ...people.map(({ db }, i) => {
              const a = shiftAt(db.shift, k)
              return [
                names[i],
                opts.shift && a && shifts[a.type],
                db.weights[k] != null && db.weights[k].toFixed(2) + ' kg',
                opts.training && db.logs[k]?.map((t) => t.name).join('、'),
                opts.diet && db.meals[k] && kcals(db.meals[k]) + ' 大卡',
              ]
                .filter(Boolean)
                .join(' ')
            }),
          ]
            .filter(Boolean)
            .join(' · ')
          return (
            <button
              key={k}
              title={tip}
              aria-label={tip}
              aria-pressed={sel}
              className={
                'day' +
                (k.slice(0, 7) !== month ? ' out' : '') +
                (actual ? ' actual' : forecast ? ' forecast' : '') +
                (sel ? ' selected' : '') +
                (k === today ? ' now' : '')
              }
              onClick={() => selectDay(k)}
            >
              {!!events?.length && (
                <Heart className="ann-mark" fill="currentColor" size={10} />
              )}
              <span className="date">
                <b>{+k.slice(8)}</b>
                {opts.lunar && (
                  <small className={lunar.fest ? 'fest' : ''}>
                    {lunar.small}
                  </small>
                )}
              </span>
              {(actual || forecast) && (
                <Droplet
                  className="drop"
                  size={13}
                  fill={actual ? 'currentColor' : 'none'}
                />
              )}
              <DuoMarks k={k} opts={opts} />
              {people.some(({ db }) => db.weights[k] != null) && (
                <span className="kgrow">
                  {people.map(({ db }, i) => (
                    <span
                      key={i}
                      className={db.weights[k] >= 100 ? 'long' : ''}
                    >
                      {db.weights[k]?.toFixed(2)}
                    </span>
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="legend">
        {opts.period && (
          <>
            <span>
              <Droplet fill="currentColor" />
              经期
            </span>
            <span>
              <Droplet />
              预测经期
            </span>
          </>
        )}
        {opts.shift && scheduled.length > 0 && (
          <span>
            <BriefcaseBusiness color="var(--shift-accent)" />
            倒班
          </span>
        )}
        {opts.training && (
          <span>
            <Dumbbell color="var(--training-accent)" />
            训练
          </span>
        )}
        {opts.diet && (
          <span>
            <Flame color="#ee9438" />
            热量
          </span>
        )}
      </div>
    </section>
  )
}
const activities = [
  [Dumbbell, 'training', '训练', 'choose'],
  [Weight, 'mint', '体重', 'weight'],
  [Utensils, 'orange', '饮食', 'food'],
]
function dayValue(db, k, page) {
  if (page === 'shifts') {
    const shift = shiftAt(db.shift, k)
    return (
      shift && (
        <span className={'shift s' + shift.type}>{shifts[shift.type]}</span>
      )
    )
  }
  if (page === 'weight')
    return db.weights[k] == null ? null : (
      <span>
        {db.weights[k].toFixed(2)} <em>kg</em>
      </span>
    )
  if (page === 'food')
    return db.meals[k]?.length ? (
      <span>
        {num(kcals(db.meals[k]))} <em>大卡</em>
      </span>
    ) : null
  const logs = db.logs[k] || []
  if (!logs.length && !db.drafts[k]) return null
  return (
    <span className="sessionList">
      {trainingTiles(logs).map((t) => (
        <span className="sessionItem" key={t.id}>
          <span
            className="sessionTag"
            style={{
              background:
                db.templates.find((x) => x.id === t.id)?.color ||
                t.color ||
                '#7543cd',
            }}
          >
            {t.name}
          </span>
          <em>
            {t.cardio ? (
              clock(
                sum(
                  logs.filter((x) => x.id === t.id),
                  (x) => x.seconds,
                ),
              )
            ) : (
              <>
                {sum(
                  logs.filter((x) => x.id === t.id),
                  (x) => summary(x).done,
                )}{' '}
                组
              </>
            )}
          </em>
        </span>
      ))}
      {db.drafts[k] && <em>{db.drafts[k].past ? '补记草稿' : '训练中'}</em>}
    </span>
  )
}
function PairDay({ k }) {
  const { people, names, today, push } = useApp()
  const rows = [
    [BriefcaseBusiness, 'shift-theme', '倒班', 'shifts'],
    ...activities,
  ]
  return (
    <>
      <div className="pairHead">
        <span>{k === today ? '今日记录' : '当日记录'}</span>
        {names.map((n, i) => (
          <b key={i}>{n}</b>
        ))}
      </div>
      {rows.map(([icon, tone, title, page]) => {
        const values = people.map(({ db }) => dayValue(db, k, page))
        const empty = values.every((v) => v == null)
        const shift = page === 'shifts'
        if (shift && empty) return null
        const locked = !shift && k > today
        return (
          <Row key={page} icon={icon} tone={tone + ' paired'} title={title}>
            {locked ? (
              <span className="pairVals pairEmpty">暂不可记录</span>
            ) : (
              <span className="pairVals">
                {values.map((v, i) =>
                  shift && v == null ? (
                    <span
                      className="missing"
                      key={i}
                      aria-label={names[i] + '倒班已关闭'}
                    >
                      —
                    </span>
                  ) : (
                    <button
                      type="button"
                      key={i}
                      className="hit"
                      aria-label={
                        names[i] +
                        ' · ' +
                        title +
                        (v == null ? ' · 未记录' : '')
                      }
                      onClick={() =>
                        shift ? push('cycle', {}, i) : push(page, { k }, i)
                      }
                    >
                      {v ?? (
                        <span className="addme">
                          <Plus size={14} />
                          未记录
                        </span>
                      )}
                      {v != null && <ChevronRight size={13} color="#a2b0c4" />}
                    </button>
                  ),
                )}
              </span>
            )}
          </Row>
        )
      })}
    </>
  )
}
function DayInfo({ k, quickPeriod }) {
  const { people, names } = useApp()
  const { db, push, today } = useApp()
  const future = k > today,
    s = shiftAt(db.shift, k),
    p = db.periods.find((x) => within(k, x)),
    last = db.periods.filter((x) => x <= k).at(-1),
    n = prediction(db.periods),
    logs = db.logs[k] || [],
    meals = db.meals[k],
    w = db.weights[k],
    draft = db.drafts[k]
  const cycle = p
    ? '经期第 ' + (diff(k, p) + 1) + ' 天'
    : within(k, n)
      ? '预测经期'
      : last
        ? '周期第 ' + (diff(k, last) + 1) + ' 天'
        : '未记录'
  const go = (t) => (future ? undefined : () => push(t, { k }))
  return (
    <div className="dayInfo">
      {people.length === 2 ? (
        <PairDay k={k} />
      ) : (
        people.map(({ db }, i) => {
          const a = shiftAt(db.shift, k)
          return (
            a && (
              <Row
                key={i}
                icon={BriefcaseBusiness}
                tone="shift-theme"
                title={names.length === 1 ? '倒班' : names[i] + ' · 倒班'}
                sub={'第 ' + (a.r + 1) + ' 轮 · 第 ' + (a.pos + 1) + ' 天'}
                onClick={() => push('cycle', {}, i)}
                value={
                  <span className={'shift s' + a.type}>{shifts[a.type]}</span>
                }
              />
            )
          )
        })
      )}
      <Row
        icon={Droplet}
        tone="pink"
        title={
          p
            ? '查看本次经期'
            : quickPeriod
              ? k === today
                ? '今天来月经了'
                : '补记经期'
              : '经期'
        }
        sub={n && n > k ? '预计 ' + md(n) : null}
        value={cycle}
        onClick={quickPeriod ?? (() => push('period', { k }))}
      />
      {db.anniversaries
        ?.filter((a) => a.date === k)
        .map((item) => (
          <Row
            key={item.id}
            icon={Heart}
            title="纪念日"
            value={<span className="ann-name">{item.name}</span>}
            onClick={() => push('anniversary', { item })}
          />
        ))}
      <Row
        icon={Heart}
        title="添加纪念日"
        onClick={() => push('anniversary', { k })}
      />
      {people.length === 1 &&
        activities.map(([icon, tone, title, page]) =>
          people.map(({ db }, i) => {
            const logs = db.logs[k] || [],
              meals = db.meals[k] || [],
              w = db.weights[k]
            const sub =
              page === 'choose'
                ? logs.length
                  ? '已完成 ' + logs.length + ' 次'
                  : null
                : page === 'weight'
                  ? db.weightGoal
                    ? '目标 ' + db.weightGoal + ' kg'
                    : null
                  : meals.length
                    ? meals.length + ' 项食物'
                    : null
            const value = future ? (
              '暂不可记录'
            ) : page === 'choose' ? (
              db.drafts[k] ? (
                '继续训练'
              ) : logs.length > 1 ? (
                logs.length + ' 次训练'
              ) : (
                logs[0]?.name || '添加训练'
              )
            ) : page === 'weight' ? (
              w ? (
                w.toFixed(2) + ' kg'
              ) : (
                '记录体重'
              )
            ) : meals.length ? (
              <>
                {num(kcals(meals))}
                <em>{db.goal ? ' / ' + num(db.goal) : ''} 大卡</em>
              </>
            ) : (
              '记录饮食'
            )
            return (
              <Row
                key={page + i}
                icon={icon}
                tone={tone}
                title={names.length === 1 ? title : names[i] + ' · ' + title}
                sub={sub}
                value={value}
                onClick={future ? undefined : () => push(page, { k }, i)}
              />
            )
          }),
        )}
      {future && <small>未来日期仅供查看，到这一天再记录。</small>}
    </div>
  )
}
const trends = {
  weight: { name: '体重', unit: 'kg', tone: 'mint', title: '体重趋势' },
  food: { name: '饮食', unit: '大卡', tone: 'orange', title: '饮食趋势' },
  stats: { name: '训练', unit: '组', tone: 'training', title: '历史训练统计' },
}

function WeeklyBars({ series, unit, goal }) {
  const peak = barScale(
    goal,
    series.map(([, v]) => v ?? 0),
  )
  return (
    <div
      className="weekly-bars"
      role="img"
      aria-label={series
        .map(([k, v]) => md(k) + (v === null ? '无记录' : v + unit))
        .join('，')}
    >
      {series.map(([k, v], i) => (
        <div
          key={k}
          title={md(k) + ' · ' + (v === null ? '无记录' : num(v) + ' ' + unit)}
        >
          <div className="bar-track">
            {v !== null && (
              <i
                style={{
                  height: Math.min(100, (v / peak) * 100) + '%',
                  backgroundColor: goal && v > goal ? '#e07359' : undefined,
                }}
              />
            )}
          </div>
          <span>{i === 6 ? '今天' : +k.slice(5, 7) + '/' + k.slice(8)}</span>
        </div>
      ))}
    </div>
  )
}

function TrendPanel() {
  const { db, today, push, trend, setTrend } = useApp()
  const { name, unit, tone, title } = trends[trend]
  const series = weekSeries(db, today, trend)
  const recorded = series.filter(([, v]) => v !== null)
  const total = sum(recorded, ([, v]) => v)
  const isWeight = trend === 'weight'
  const delta =
    isWeight && recorded.length > 1
      ? +(recorded.at(-1)[1] - recorded[0][1]).toFixed(2)
      : null
  const open = () => push(trend, { k: today })
  return (
    <section className={'card trend ' + tone} aria-label="近七天趋势">
      <div className="trend-controls">
        <div className="trend-options" role="group" aria-label="切换趋势">
          {Object.entries(trends).map(([id, t]) => (
            <button
              key={id}
              aria-pressed={id === trend}
              onClick={() => setTrend(id)}
            >
              {t.name}
            </button>
          ))}
        </div>
        <button
          className="icon"
          onClick={open}
          aria-label={'查看' + title}
          title={title}
        >
          <ArrowUpRight size={19} />
        </button>
      </div>
      <div aria-live="polite" className="trend-content" onClick={open}>
        {recorded.length ? (
          <>
            <div className="latest">
              {isWeight
                ? recorded.at(-1)[1].toFixed(2)
                : trend === 'food'
                  ? num(Math.round(total / recorded.length))
                  : num(total)}
              <em>{unit}</em>
              {delta !== null && (
                <small title="与这 7 天内首次记录相比">
                  {delta !== 0 &&
                    (delta > 0 ? (
                      <TrendingUp size={15} />
                    ) : (
                      <TrendingDown size={15} />
                    ))}
                  {delta === 0 ? '持平' : Math.abs(delta).toFixed(2) + ' kg'}
                </small>
              )}
              <span className="metric-note">
                {isWeight
                  ? '近 7 天'
                  : trend === 'food'
                    ? '近 7 天 · 日均摄入'
                    : '近 7 天 · 完成组数'}
              </span>
            </div>
            {isWeight ? (
              <WeightChart entries={recorded} mini end={today} />
            ) : (
              <WeeklyBars
                series={series}
                unit={unit}
                goal={trend === 'food' ? db.goal : undefined}
              />
            )}
          </>
        ) : (
          <span className="trend-empty">近 7 天暂无{name}记录</span>
        )}
      </div>
    </section>
  )
}

function Side() {
  const { dateKey: k, today, push } = useApp()
  return (
    <aside>
      <section className="card details">
        <div className="detailbody">
          <div className="date-summary">
            <div>
              <h2>
                {md(k)} <span>{week(k)}</span>
              </h2>
              <p>{chinese(k).full}</p>
            </div>
            {k <= today && (
              <button className="link" onClick={() => push('quick', { k })}>
                <Plus size={16} />
                添加记录
              </button>
            )}
          </div>
          <DayInfo k={k} />
        </div>
      </section>
      <TrendPanel />
    </aside>
  )
}
function Period({ k }) {
  const { db, update, today, ask, pop, toast } = useApp()
  const prev = db.periods.filter((p) => p <= k).at(-1),
    act = within(k, prev),
    later = db.periods.find((p) => p > k),
    n = later || prediction(db.periods),
    clash = db.periods.find((p) => Math.abs(diff(k, p)) < 5)
  function save() {
    update((d) => {
      d.periods.push(k)
      d.periods.sort()
    })
    toast('已记录 ' + range(k))
    pop()
  }
  return (
    <Page title="经期记录" sub={k + ' · ' + week(k)} tone="pink">
      <div className="soft">
        <h2>
          {act
            ? '经期第 ' + (diff(k, prev) + 1) + ' 天'
            : prev
              ? '距上次经期 ' + diff(k, prev) + ' 天'
              : '暂无上次记录'}
        </h2>
        <p>
          {n
            ? (later ? '下次经期 ' : '预测经期 ') + range(n)
            : '首次记录后可查看预测'}
        </p>
      </div>
      {act ? (
        <button
          className="danger"
          onClick={() =>
            ask(
              { action: '撤销', tone: 'pink' },
              '撤销本次经期？',
              range(prev) + ' 的标记将一起移除。',
              () => {
                update((d) => d.periods.splice(d.periods.indexOf(prev), 1))
                pop()
                toast('已撤销经期记录')
              },
            )
          }
        >
          撤销本次经期
        </button>
      ) : k > today ? (
        <Empty>未来日期仅供查看</Empty>
      ) : clash ? (
        <div className="warning">
          与 {range(clash)} 的记录重叠，请换一天或先撤销已有记录。
        </div>
      ) : (
        <>
          <p>以 {md(k)} 为第一天，连续标记 5 天。</p>
          <button className="primary full" onClick={save}>
            {k === today ? '今天来月经了' : '补记经期'}
          </button>
        </>
      )}
      <h3>经期历史</h3>
      {db.periods
        .slice()
        .reverse()
        .map((p) => (
          <Row key={p} title={p.slice(0, 4) + '年' + range(p)} value="5 天" />
        ))}
      <small>根据最近最多 6 个有效周期估算，预测仅供参考。</small>
    </Page>
  )
}
function Quick({ k }) {
  const { push, db, today, update, pop, toast } = useApp(),
    past = k < today
  function quick(name) {
    if (
      name === 'period' &&
      !db.periods.some((p) => Math.abs(diff(k, p)) < 5)
    ) {
      update((d) => {
        d.periods.push(k)
        d.periods.sort()
      })
      pop()
      toast('已记录 ' + range(k))
      return
    }
    push(name, { k })
  }
  return (
    <Page title={past ? '补记当天' : '今日快捷操作'} sub={k + ' · ' + week(k)}>
      <DayInfo k={k} quickPeriod={() => quick('period')} />
    </Page>
  )
}
function ShiftOptions() {
  const { people, names, push, today, toast } = useApp()
  return (
    <section className="shift-theme shift-controls">
      <header>
        <span className="tile shift-theme">
          <CalendarRange size={21} />
        </span>
        <div>
          <b>倒班设置</b>
          <small>关闭后隐藏班次，保留倒班周期</small>
        </div>
      </header>
      {people.map(({ db, update }, i) => {
        const shift = shiftAt(db.shift, today)
        const configured = db.shift?.rounds?.flat().length > 0
        const edit = () => push('cycle', {}, i)
        return (
          <div key={i} className="shift-member">
            <button onClick={edit}>
              <b>{names[i]}</b>
              <span>
                {shift
                  ? '今日' + shifts[shift.type]
                  : configured
                    ? '已关闭'
                    : '设置周期'}
              </span>
              <ChevronRight size={15} />
            </button>
            <input
              type="checkbox"
              role="switch"
              aria-label={names[i] + '倒班'}
              checked={!!shift}
              onChange={(e) => {
                const enabled = e.target.checked
                if (!configured) return edit()
                if (
                  !update((d) => {
                    d.shift.enabled = enabled
                  })
                )
                  toast('仅本页生效，未写入本机')
              }}
            />
          </div>
        )
      })}
    </section>
  )
}
function SettingsPage({ trends, metric, end }) {
  const { people, db, today, push, ask, demo, reset, names, solo, changeMode } =
    useApp()
  const goals = (key, unit) =>
    people
      .map(
        ({ db }, i) =>
          (solo ? '' : names[i] + ' ') +
          (db[key] ? num(db[key]) + unit : '未设置'),
      )
      .join(' · ')
  const options = [
    [
      Dumbbell,
      'training',
      '训练模板',
      'templates',
      (solo ? '' : '两人共用 · ') + db.templates.length + ' 个模板',
    ],
    [Target, 'mint', '体重目标', 'weightgoal', goals('weightGoal', ' kg')],
    [
      Flame,
      'orange',
      '饮食与热量',
      'foods',
      goals('goal', ' 大卡') + ' · ' + db.foods.length + ' 个食物预设',
    ],
  ]
  const metrics = [
    [
      History,
      'training',
      '历史训练统计',
      'stats',
      (d) => Object.values(d.logs).flat().length + ' 次训练',
    ],
    [
      ChartNoAxesCombined,
      'mint',
      '体重趋势',
      'weight',
      (d) => Object.keys(d.weights).length + ' 条记录',
    ],
    [
      ChartColumn,
      'orange',
      '饮食趋势',
      'food',
      (d) => (d.goal ? '目标 ' + num(d.goal) + ' 大卡' : '未设置目标'),
    ],
  ]
  return (
    <Page title={trends ? '数据趋势' : '设置'} sub={names.join(' · ')}>
      {!trends && (
        <div className="modes">
          <b>使用模式</b>
          <div>
            <button aria-pressed={solo} onClick={() => changeMode(true)}>
              单人
            </button>
            <button aria-pressed={!solo} onClick={() => changeMode(false)}>
              双人
            </button>
          </div>
          <p>
            {solo
              ? '当前仅显示' + names[0] + '的记录，切回双人可查看两人的数据。'
              : '同时显示两人的记录，切换模式会保留所有数据。'}
          </p>
        </div>
      )}
      {!trends && <ShiftOptions />}
      {trends
        ? metrics
            .filter((m) => !metric || m[3] === metric)
            .map(([icon, tone, title, page, info]) =>
              people.map(({ db }, i) => (
                <Row
                  key={page + i}
                  icon={icon}
                  tone={tone}
                  title={names.length === 1 ? title : names[i] + ' · ' + title}
                  sub={info(db)}
                  onClick={() => push(page, { k: end || today }, i)}
                />
              )),
            )
        : options.map(([icon, tone, title, page, sub]) => (
            <Row
              key={page}
              icon={icon}
              tone={tone}
              title={title}
              sub={sub}
              onClick={() => push(page)}
            />
          ))}
      {!trends && (
        <>
          <h3>数据管理</h3>
          <Row
            icon={UsersRound}
            title={names.length === 1 ? '我的名称' : '成员名称'}
            sub={names.join(' · ')}
            onClick={() => push('members')}
          />
          {demo ? (
            <Row
              icon={Trash2}
              title="清空示例数据"
              sub="清除两人的示例和试用修改，返回个人记录"
              onClick={() =>
                ask(
                  { action: '清空' },
                  '清空示例数据？',
                  '示例模式中的记录、名称和模板修改会被清除，个人数据将保留。',
                  () => reset(false),
                )
              }
            />
          ) : (
            <Row
              icon={RotateCcw}
              title="生成示例数据"
              sub="进入独立示例模式，个人记录保持不变"
              onClick={() =>
                ask(
                  { action: '生成' },
                  '生成示例数据？',
                  '以今天为基准展示两人的示例。试用期间新增的记录会随示例一起清空。',
                  () => reset(true),
                )
              }
            />
          )}
          <small>
            无需账号，不联网同步。清除浏览器数据会同时删除本地记录。
          </small>
        </>
      )}
    </Page>
  )
}
const defaultNames = ['用户一', '用户二']
function readNames(sample) {
  const saved = load(sample ? 'yj-sample-names' : 'yj-names', () =>
    sample ? ['小夏', '阿川'] : defaultNames,
  )
  return Array.isArray(saved) &&
    saved.length === 2 &&
    saved.every(
      (name) => typeof name === 'string' && name.trim() && name.length <= 4,
    )
    ? saved
    : defaultNames
}
function Members() {
  const { names, saveNames, toast } = useApp()
  const [draft, edit] = useState(names)
  function save() {
    const next = draft.map((n) => n.trim())
    if (next.some((n) => !n || n === '示例' || n === '示例模式'))
      return toast('请输入有效的成员名称')
    if (next[0] === next[1]) return toast('请使用两个不同的名称')
    saveNames(next)
  }
  return (
    <Page title={names.length === 1 ? '我的名称' : '成员名称'}>
      <p>名称会显示在页面顶部，最多 4 个字。改名不会移动或清除记录。</p>
      <div className="member-editor">
        {draft.map((value, i) => (
          <div key={i}>
            <label>
              {names.length === 1 ? '名称' : '成员 ' + (i + 1)}
              <input
                value={value}
                maxLength={4}
                autoComplete="off"
                onChange={(e) =>
                  edit(draft.map((n, j) => (j === i ? e.target.value : n)))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) save()
                }}
              />
            </label>
          </div>
        ))}
        <button type="button" className="primary" onClick={save}>
          保存名称
        </button>
        <small>
          {names.length === 2
            ? '两人的训练、体重和饮食分别保存。左侧成员记录经期，纪念日共用。'
            : '修改名称不会影响已有记录。'}
        </small>
      </div>
    </Page>
  )
}
function Filter() {
  const { db, update } = useApp()
  return (
    <Page title="月历显示设置">
      {Object.entries(categories).map(([key, title]) => (
        <label className="row" key={key}>
          <b className="grow">{title}</b>
          <input
            type="checkbox"
            role="switch"
            checked={!!db.display[key]}
            onChange={() => update((d) => (d.display[key] = !d.display[key]))}
          />
        </label>
      ))}
    </Page>
  )
}
const views = {
  details: Details,
  pickperson: PickPerson,
  anniversary: Anniversary,
  quick: Quick,

  month: DatePicker,
  datePicker: DatePicker,
  filter: Filter,
  settings: SettingsPage,
  members: Members,
  period: Period,
  day: ({ k }) => (
    <Page
      title={md(k) + ' · ' + week(k)}
      sub={k.slice(0, 4) + '年 · ' + chinese(k).full}
    >
      <DayInfo k={k} />
    </Page>
  ),
  weight: WeightPage,
  weightgoal: GoalPage,
  foods: FoodSettings,
  food: FoodPage,
  mealEdit: MealEdit,

  cycle: Shifts,
  templates: Templates,
  choose: (props) => <Templates {...props} choose />,
  stats: Stats,
  workout: Workout,
  editor: TemplateEdit,
  exercise: Exercise,
}
const actionIcons = {
  生成: RotateCcw,
  更新: RotateCcw,
  加载: ArrowLeftRight,
  重置: RotateCcw,
  停用: Power,
  撤销: Undo2,
}
function Confirmation({ request, dismiss }) {
  const { action, tone, title, text, ok } = request
  const Icon = actionIcons[action] ?? Trash2
  return (
    <Modal alert onClose={dismiss}>
      <div className={'body confirmation ' + tone}>
        <div className="confirm-head">
          <span>
            <Icon size={23} />
          </span>
          <h2 id="confirm-title">{title}</h2>
        </div>
        <p id="confirm-message">{text}</p>
        <div className="confirm-actions">
          <button className="confirm-cancel" onClick={dismiss}>
            {action === '更新' ? '保留原模板' : '取消'}
          </button>
          <button
            className="confirm-ok"
            onClick={() => {
              dismiss()
              ok()
            }}
          >
            确认{action}
          </button>
        </div>
      </div>
    </Modal>
  )
}
function Modal({ children, onClose, alert = false }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={alert ? 'alert' : ''}
      aria-labelledby={alert ? 'confirm-title' : undefined}
      aria-describedby={alert ? 'confirm-message' : undefined}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      {children}
    </dialog>
  )
}
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback()
  } catch {
    return fallback()
  }
}
function Root() {
  const [sample, setSample] = useState(
    () => load('yj-demo-active', () => false) === true,
  )
  return <App key={String(sample)} sample={sample} switchDemo={setSample} />
}
function App({ sample, switchDemo }) {
  const [compare, showCompare] = useState(false)
  const [trend, setTrend] = useState(() => {
    const saved = load('yj-trend', () => 'weight')
    return Object.hasOwn(trends, saved) ? saved : 'weight'
  })
  useEffect(() => {
    try {
      localStorage.setItem('yj-trend', JSON.stringify(trend))
    } catch {
      /* The switch also works without persistence. */
    }
  }, [trend])
  const [allNames, setNames] = useState(() => readNames(sample))
  useEffect(() => {
    function syncNames(event) {
      if (event.key === (sample ? 'yj-sample-names' : 'yj-names'))
        setNames(readNames(sample))
    }
    window.addEventListener('storage', syncNames)
    return () => window.removeEventListener('storage', syncNames)
  }, [])
  const { people: profiles, updateCatalog, failed } = useDuo(sample)
  const [solo, setSolo] = useState(
    () => load('yj-mode', () => 'solo') !== 'duo',
  )
  const people = solo ? profiles.slice(0, 1) : profiles
  const names = solo ? allNames.slice(0, 1) : allNames
  function changeMode(value) {
    setSolo(value)
    try {
      localStorage.setItem('yj-mode', JSON.stringify(value ? 'solo' : 'duo'))
    } catch {
      toast('本次切换仅在当前页面生效')
    }
  }
  const { db, demo, member, update } = people[0],
    err = failed || people.some((p) => p.err)
  const [real, setReal] = useState(() => dayKey(new Date()))
  const today = real
  const prevDay = useRef(today)
  const [dateKey, setDate] = useState(today),
    [month, setM] = useState(today.slice(0, 7)),
    [stack, nav] = useState([]),
    [message, msg] = useState(''),
    [confirm, setConfirm] = useState(null)
  const timeout = useRef()
  const toast = (s) => {
    msg(s)
    clearTimeout(timeout.current)
    timeout.current = setTimeout(() => msg(''), 2300)
  }
  useEffect(() => {
    function refresh() {
      setReal(dayKey(new Date()))
    }
    const id = setInterval(refresh, 10000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  useEffect(() => {
    document.body.style.overflow = stack.length ? 'hidden' : ''
  }, [stack.length])
  useEffect(() => {
    if (dateKey === prevDay.current && today !== prevDay.current) pick(today)
    prevDay.current = today
  }, [today])
  function pick(k) {
    setDate(k)
    setM(k.slice(0, 7))
  }
  function setMonth(m) {
    if (m < '1901-01' || m > '2099-12') return toast('已到日历边界')
    pick(m === today.slice(0, 7) ? today : m + '-01')
  }
  const push = (name, props = {}, owner = 0) =>
    nav((p) => [...p, { name, props, owner }])
  const pop = () => nav((p) => p.slice(0, -1)),
    close = () => nav([])
  const ask = ({ action, tone = '' }, title, text, ok) =>
    setConfirm({ action, tone, title, text, ok })
  function saveNames(next) {
    if (solo) {
      if (next[0] === allNames[1]) return toast('这个名称已被另一位成员使用')
      next = [next[0], allNames[1]]
    }
    setNames(next)
    pop()
    try {
      const value = JSON.stringify(next)
      localStorage.setItem(sample ? 'yj-sample-names' : 'yj-names', value)
      if (
        localStorage.getItem(sample ? 'yj-sample-names' : 'yj-names') !== value
      )
        throw new Error()
      toast('成员名称已保存')
    } catch {
      toast('名称仅在本页生效，未能保存到本机')
    }
  }
  function reset(next) {
    try {
      if (
        next &&
        profiles.some((p) =>
          Object.values(p.db.drafts).some((d) => d && !d.past),
        )
      ) {
        toast('请先结束正在进行的训练')
        return
      }
      localStorage.setItem('yj-demo-active', JSON.stringify(next))
      if (!next)
        for (const key of [
          'yj-sample-0',
          'yj-sample-1',
          'yj-sample-catalog',
          'yj-sample-names',
        ])
          localStorage.removeItem(key)
      switchDemo(next)
    } catch {
      toast('本机存储不可用，请检查浏览器设置')
    }
  }
  function selectDay(k) {
    pick(k)
    if (matchMedia('(max-width: 900px)').matches) push('day', { k })
  }
  const ctx = {
    trend,
    setTrend,
    db,
    update,
    err,
    dateKey,
    month,
    setMonth,
    today,
    selectDay,
    pick,
    push,
    pop,
    close,
    ask,
    toast,
    demo,
    member,
    names,
    solo,
    changeMode,
    saveNames,
    people,
    updateCatalog,
    reset,
  }
  const scoped = (owner, page) => ({
    ...ctx,
    member: owner,
    db: people[owner].db,
    update: people[owner].update,
    push: (name, props = {}, who = owner) => push(name, props, who),
    page,
  })
  const notice = message && (
    <div className="toast" role="status">
      {message}
    </div>
  )
  return (
    <AppContext.Provider value={ctx}>
      {people.map((_, i) => (
        <AppContext.Provider key={i} value={scoped(i)}>
          <ActiveWorkout home={!compare && !stack.length} />
        </AppContext.Provider>
      ))}
      <header className={solo ? 'top solo' : 'top'}>
        <div className="wrap bar">
          <nav>
            <button
              className={compare ? '' : 'active'}
              onClick={() => {
                showCompare(false)
                if (!compare) pick(today)
              }}
            >
              <CalendarDays />
              月历
            </button>
            <button
              className={compare ? 'active' : ''}
              onClick={() => showCompare(true)}
            >
              <ChartNoAxesCombined />
              数据趋势
            </button>
          </nav>
          <button className="duoNames" onClick={() => push('members')}>
            <span>
              {demo && <small style={{ color: '#2069d9' }}>示例</small>}
              {names[0]}
            </span>
            {!solo && <span>{names[1]}</span>}
          </button>
          <button
            className="settings icon"
            aria-label="设置"
            onClick={() => push('settings')}
          >
            <Settings size={21} />
          </button>
          {!compare && (
            <button
              className="primary quick"
              onClick={() => {
                pick(today)
                push('quick', { k: today })
              }}
            >
              <Plus size={19} />
              快速记录
            </button>
          )}
        </div>
      </header>
      {compare ? (
        <Compare />
      ) : (
        <>
          <main className="wrap">
            <Calendar />
            <Side />
          </main>
          <footer className="wrap">
            <span>
              <LockKeyhole size={14} />
              {err
                ? '无法写入本机，当前改动可能在刷新后丢失'
                : demo
                  ? '示例模式'
                  : '数据仅保存在本机'}{' '}
              · 经期预测仅供参考
            </span>
            {
              <button onClick={() => push('settings')}>
                v1.6.15 · {solo ? '单人' : '双人'}模式
              </button>
            }
          </footer>
        </>
      )}
      {stack.length > 0 ? (
        <Modal onClose={pop}>
          {stack.map(({ name, props, owner }, i) => {
            const View = views[name]
            return (
              <AppContext.Provider
                key={i + name}
                value={{ ...scoped(owner, name), depth: i + 1 }}
              >
                <div hidden={i < stack.length - 1}>
                  <View {...props} />
                </div>
              </AppContext.Provider>
            )
          })}
          {notice}
        </Modal>
      ) : (
        notice
      )}
      {confirm && (
        <Confirmation request={confirm} dismiss={() => setConfirm(null)} />
      )}
    </AppContext.Provider>
  )
}
createRoot(document.getElementById('root')).render(<Root />)
