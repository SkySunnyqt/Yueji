import lunar from 'lunar-javascript'
export const pad = (n) => String(n).padStart(2, '0')
export const dayKey = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export const date = (k) => new Date(k + 'T12:00:00')
export function add(k, n) {
  const d = date(k)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}
export const diff = (a, b) => Math.round((date(a) - date(b)) / 86400000)
export const md = (k) =>
  date(k).getMonth() + 1 + '月' + date(k).getDate() + '日'
export const week = (k) => '星期' + '日一二三四五六'[date(k).getDay()]
export const range = (k) => md(k) + ' – ' + md(add(k, 4))
export function move(m, n) {
  let d = date(m + '-01')
  d.setMonth(d.getMonth() + n)
  return dayKey(d).slice(0, 7)
}
export const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
export function grid(m) {
  const start = m + '-01',
    offset = (date(start).getDay() + 6) % 7
  return times(
    Math.ceil((offset + diff(move(m, 1) + '-01', start)) / 7) * 7,
    (i) => add(start, i - offset),
  )
}
const cache = new Map()
export function chinese(k) {
  if (!cache.has(k)) {
    const d = date(k),
      l = lunar.Solar.fromYmd(
        d.getFullYear(),
        d.getMonth() + 1,
        d.getDate(),
      ).getLunar()
    const month = l.getMonthInChinese() + '月',
      day = l.getDayInChinese()
    const holiday = lunar.HolidayUtil.getHoliday(k)
    const fest =
      holiday && !holiday.isWork()
        ? holiday.getName().split('节')[0]
        : { '01-01': '元旦', '05-01': '劳动节', '10-01': '国庆节' }[
            k.slice(5)
          ] ||
          l.getFestivals()[0] ||
          l.getJieQi()
    cache.set(k, {
      full: '农历' + month + day,
      small: fest || (day === '初一' ? month : day),
      fest,
    })
  }
  return cache.get(k)
}
export const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0)
export const round = (n) => Math.round(n * 10) / 10
export const num = (n) => round(n).toLocaleString('zh-CN')
export const kcals = (arr) => round(sum(arr || [], (x) => x.kcal))
export const calories = (f, q) =>
  round(
    (f.energy * q) /
      (f.method === 'portion' ? 1 : 100) /
      (f.method === 'kj' ? 4.184 : 1),
  )
export const within = (k, start) => !!start && k >= start && k <= add(start, 4)
// Only intervals from 21 to 45 days contribute to the median.
function medianCycle(list) {
  const gaps = list
    .slice(1)
    .map((d, i) => diff(d, list[i]))
    .filter((n) => n >= 21 && n <= 45)
    .slice(-6)
    .sort((a, b) => a - b)
  const n = gaps.length
  return n
    ? Math.round((gaps[Math.floor(n / 2)] + gaps[Math.floor((n - 1) / 2)]) / 2)
    : 28
}
export function prediction(list) {
  if (!list.length) return null
  let next
  for (let i = 0; i < list.length; i++) {
    next = add(
      list[i],
      next && list[i] < next ? 28 : medianCycle(list.slice(0, i + 1)),
    )
  }
  return next
}
export const shifts = ['早班', '中班', '夜班', '休息', '学习班']
export const sample = [
  [1, 1, 0, 0, 2, 3, 3, 3],
  [4, 3],
]
export function shiftAt(s, k) {
  if (!s?.enabled) return null
  const n = s.rounds.flat().length
  if (!n) return null
  const index = (((diff(k, s.anchor) + s.offset) % n) + n) % n
  let pos = index
  for (const [r, arr] of s.rounds.entries()) {
    if (pos < arr.length) return { r, pos, index, type: arr[pos] }
    pos -= arr.length
  }
}
export const palette = [
  '#427ce8',
  '#149e96',
  '#3f9863',
  '#d28c35',
  '#d85681',
  '#8b69db',
]
export const single = () => ({ kg: 0, reps: 10, rest: 60, done: false })
export function summary(w) {
  const sets = w.moves.flatMap((m) => m.sets),
    checked = sets.filter((s) => s.done)
  return {
    done: checked.length,
    total: sets.length,
    volume: round(sum(checked, (s) => s.kg * s.reps)),
    moves: w.moves.filter((m) => m.sets.every((s) => s.done)).length,
  }
}
export const elapsed = (w) =>
  w.seconds +
  (w.start ? Math.max(0, Math.floor((Date.now() - w.start) / 1000)) : 0)
export const clock = (n) =>
  (n >= 3600 ? pad(Math.floor(n / 3600)) + ':' : '') +
  pad(Math.floor(n / 60) % 60) +
  ':' +
  pad(n % 60)
export const demoDay = '2026-12-19'
// The calendar uses one tile per template. Individual sessions stay in the day log.
export function trainingTiles(workouts) {
  return [...new Map(workouts.map((w) => [w.id, w])).values()]
}
export function initial(demo, today = demoDay, member = 0) {
  const db = {
    periods: [],
    weights: {},
    meals: {},
    logs: {},
    drafts: {},
    templates: [],
    foods: [],
    display: {
      lunar: true,
      weight: true,
      period: true,
      anniversary: true,
      shift: true,
      training: true,
      diet: true,
    },
  }
  if (!demo) return db
  if (!member) db.anniversaries = [
    { id: 'demo-together', name: '在一起', date: add(today, -562), pinned: true },
    { id: 'demo-trip', name: '第一次旅行', date: add(today, -283) },
    { id: 'demo-home', name: '搬进新家', date: add(today, 9) },
  ]
  db.shift = { anchor: today, offset: 8, rounds: sample, enabled: true }
  db.periods = [-74, -46, -18].map((offset) => add(today, offset))
  db.weightGoal = 71
  db.goal = 1800
  db.foods = [
    ['鸡蛋', '个', 70],
    ['米饭', 'g', 116],
    ['燕麦', 'g', 23.9],
    ['鸡腿', '个', 200],
    ['牛奶', '杯', 130],
    ['香蕉', '根', 93],
  ].map(([name, unit, energy]) => ({
    name,
    unit,
    energy,
    method: unit === 'g' ? 'gram' : 'portion',
  }))
  db.templates = [
    ['背部', '窄距引体向上（辅助）', '绳索直臂下压'],
    ['臀腿', '杠铃深蹲', '罗马尼亚硬拉'],
    ['腹部', '卷腹', '负重转体'],
  ].map(([name, ...moves], i) => ({
    id: 'demo' + i,
    name,
    color: palette[[0, 5, 1][i]],
    moves: moves.map((name, j) => ({
      name,
      sets: [20, 25, 30, 30].map((kg, a) => ({
        kg: i === 2 ? 5 : kg,
        reps: a > 1 ? 6 : 8,
        rest: j ? 90 : [60, 90, 120, 120][a],
        done: false,
      })),
    })),
  }))
  ;[
    72.9, 73.2, 73, 72.7, 73.1, 72.8, 72.7, 73, 72.5, 72.8, 72.6, 72.9, 72.7,
    72.4,
  ].forEach((v, i) => (db.weights[add(today, i - 13)] = v))
  ;[
    1530, 1640, 1450, 1560, 1910, 1480, 1720, 1580, 1900, 1650, 1600, 1720,
    1850, 1540, 1760, 1640, 1680, 1500,
  ].forEach(
    (kcal, i) =>
      (db.meals[add(today, i - 18)] = [
        { name: '全天饮食', q: 1, unit: '份', kcal },
      ]),
  )
  db.meals[today] = [3, 300, 200, 2].map((q, i) => ({
    ...db.foods[i],
    q,
    kcal: calories(db.foods[i], q),
  }))
  ;[
    0, 3, 5, 8, 10, 13, 16, 18, 23, 33, 37, 48, 55, 63, 92, 99, 122, 128, 140,
    0,
  ].forEach((ago, i) => {
    const t = structuredClone(db.templates[i % 3])
    t.seconds = 2110 + i * 35
    t.moves.forEach((m) => m.sets.forEach((s) => (s.done = true)))
    ;(db.logs[add(today, -ago)] ??= []).push(t)
  })
  db.logs[today] = [db.logs[today][0]]
  if (member === 1) {
    db.goal = 2100
    db.weightGoal = 64
    db.shift.offset = 2
    db.shift.enabled = false
    for (const k of Object.keys(db.meals))
      if (k !== today) db.meals[k][0].kcal += 216
    const recent = Object.values(db.logs).flat()
    db.logs = {}
    ;[
      0, 1, 3, 6, 7, 10, 11, 14, 16, 18, 23, 33, 37, 48, 55, 63, 92, 99, 122,
      128, 140,
    ].forEach((ago, i) => {
      db.logs[add(today, -ago)] = [structuredClone(recent[(i + 1) % 3])]
    })
    db.periods = db.periods.map((k) => add(k, -5))
    for (const k of Object.keys(db.weights))
      db.weights[k] = round(db.weights[k] - 7)
    db.meals[today].push({ ...db.foods[4], q: 1, kcal: 130 })
  }
  return db
}

export function weekSeries(db, today, metric) {
  return times(7, (i) => {
    const k = add(today, i - 6)
    if (metric === 'weight') return [k, db.weights[k] ?? null]
    if (metric === 'food')
      return [k, db.meals[k]?.length ? kcals(db.meals[k]) : null]
    return [
      k,
      db.logs[k]?.length ? sum(db.logs[k], (w) => summary(w).done) : null,
    ]
  })
}

// Accept pasted display values (e.g. 1,800), full-width digits and mobile decimal keyboards.
export function goalNumber(raw, max, precision = 1) {
  const text = String(raw).normalize('NFKC').trim()
  const grouped = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)
  const normalized = grouped ? text.replaceAll(',', '') : text.replace(',', '.')
  if (
    !(precision === 2 ? /^\d+(?:\.\d{0,2})?$/ : /^\d+(?:\.\d?0*)?$/).test(
      normalized,
    )
  )
    return null
  const n = Number(normalized)
  return n >= 0.1 && n <= max ? n : null
}

// Label energy is expressed per 100 g or per 100 mL. Density is g/mL.
export function labelCalories({
  amount,
  basis,
  measure,
  density,
  energy,
  unit,
}) {
  if (!(amount > 0 && amount <= 100000 && energy > 0 && energy <= 100000))
    return 0
  if (measure !== basis && !(density > 0 && density <= 100)) return 0
  const size =
    measure === basis
      ? +amount
      : measure === 'ml'
        ? amount * density
        : amount / density
  return round((size * energy) / 100 / (unit === 'kJ' ? 4.184 : 1))
}
export function portionFood(food) {
  if (food.method === 'portion') return food
  return {
    ...food,
    method: 'portion',
    energy: calories(food, 100),
    unit: '份',
    size: '100 g',
  }
}
export function barScale(goal, values) {
  return goal > 0 ? +goal : Math.max(1, ...values)
}

// Keep exact seconds in storage. The chart uses minutes for both daily and monthly totals.
export function trainingPoint(key, logs = [], duration = true) {
  const strength = logs.filter((w) => !w.cardio)
  if (!duration)
    return [key, strength.length ? sum(strength, (w) => summary(w).done) : null]
  const seconds = (w) => (Number(w.seconds) > 0 ? Number(w.seconds) : 0)
  const cardio = sum(
    logs.filter((w) => w.cardio),
    seconds,
  )
  const total = cardio + sum(strength, seconds)
  return [
    key,
    total ? total / 60 : null,
    cardio / 60,
    strength.some((w) => !seconds(w)),
  ]
}
export function parseCardio(parts) {
  if (parts.length !== 3 || parts.some((v) => !/^\d{0,2}$/.test(v))) return 0
  const [h, m, s] = parts.map(Number)
  return h < 24 && m < 60 && s < 60 ? h * 3600 + m * 60 + s : 0
}
