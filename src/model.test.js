import test from 'node:test'
import assert from 'node:assert/strict'
import {
  add,
  grid,
  move,
  initial,
  shiftAt,
  calories,
  kcals,
  summary,
  within,
  prediction,
  chinese,
  demoDay,
  goalNumber,
  weekSeries,
  trainingTiles,
} from './model.js'
test('日历按周一到周日排齐，闰年与跨年', () => {
  assert.equal(grid('2026-12')[0], '2026-11-30')
  assert.equal(grid('2026-12').at(-1), '2027-01-03')
  assert.equal(add('2024-02-28', 1), '2024-02-29')
  assert.equal(move('2026-12', 1), '2027-01')
  assert.equal(chinese(demoDay).full, '农历冬月十一')
})
test('五天区间含起始日、预测不根据今日顺延', () => {
  assert.equal(within('2027-01-02', '2026-12-29'), true)
  assert.equal(within('2027-01-03', '2026-12-29'), false)
  assert.equal(prediction([]), null)
  assert.equal(prediction([demoDay]), '2027-01-16')
  assert.equal(
    prediction(['2026-11-01', '2026-12-01', '2026-12-27']),
    '2027-01-24',
  )
})
test('周期取最近六次中位数', () => {
  const list = ['2025-01-01']
  for (const interval of [29, 30, 31, 32, 33, 34, 35])
    list.push(add(list.at(-1), interval))
  assert.equal(prediction(list), add(list.at(-1), 33))
})
test('倒班跨轮、向前推算、停用再启用', () => {
  const { shift } = initial(true)
  assert.equal(shiftAt(shift, demoDay).type, 4)
  assert.equal(shiftAt(shift, add(demoDay, -11)).type, 3)
  assert.equal(shiftAt(shift, add(demoDay, 2)).type, 1)
  assert.equal(shiftAt({ ...shift, enabled: false }, demoDay), null)
  assert.equal(shiftAt(shift, add(demoDay, 10)).type, 4)
})
test('千焦、克重、份量与当天合计', () => {
  assert.equal(calories({ method: 'kj', energy: 418.4 }, 150), 150)
  assert.equal(calories({ method: 'gram', energy: 116 }, 300), 348)
  assert.equal(calories({ method: 'portion', energy: 70 }, 3), 210)
  assert.equal(kcals(initial(true).meals[demoDay]), 1005.8)
})
test('训练快照不影响模板，容量只计算已完成组', () => {
  const { templates, logs } = initial(true)
  const w = logs[demoDay][0]
  w.moves[0].sets[0].done = false
  assert.equal(summary(w).done, 7)
  assert.equal(summary(w).volume, 1280)
  assert.equal(summary(templates[0]).done, 0)
  assert.equal(initial(false).templates.length, 0)
})

test('月历按模板显示独立色块，多次使用同一模板保留每次记录', () => {
  const a = { id: 'a', name: '腹部', color: '#aa4466' }
  const b = { id: 'b', name: '背部', color: '#2266aa' }
  const c = { id: 'c', name: '肩部', color: '#228866' }
  const logs = [a, b, c, { ...a }]
  assert.deepEqual(trainingTiles(logs), [a, b, c])
  assert.equal(logs.length, 4)
  assert.deepEqual(trainingTiles([]), [])
})

test('近七天按日期排列，未记录日留空，训练累加当天各次的已完成组', () => {
  const db = initial(true)
  const weight = weekSeries(db, demoDay, 'weight')
  assert.equal(weight.length, 7)
  assert.deepEqual(weight[0], ['2026-12-13', 73])
  assert.deepEqual(weight[6], [demoDay, 72.4])
  assert.equal(weekSeries(db, demoDay, 'food')[6][1], 1005.8)
  db.logs[demoDay].push(structuredClone(db.logs[demoDay][0]))
  const sets = weekSeries(db, demoDay, 'stats')
  assert.equal(sets[5][1], null)
  assert.equal(sets[6][1], 16)
  for (const metric of ['weight', 'food', 'stats'])
    assert.ok(
      weekSeries(initial(false), demoDay, metric).every(
        ([, value]) => value === null,
      ),
    )
})

import { mergeChanges, profileKey } from './records.js'
test('热量和体重目标支持数字、千位分隔和一位小数', () => {
  assert.equal(goalNumber('2,150', 100000), 2150)
  assert.equal(goalNumber('２２００', 100000), 2200)
  assert.equal(goalNumber(' 68.5 ', 999), 68.5)
  assert.equal(goalNumber('68,5', 999), 68.5)
  for (const raw of ['', '0', '-5', '1000', '69.55', 'abc', '1e2'])
    assert.equal(goalNumber(raw, 999), null)
})
test('另一页面修改月历设置或目标后，保存不会覆盖其他字段', () => {
  const before = initial(true)
  const stored = { ...before, goal: 2250, weightGoal: 68.5 }
  const after = mergeChanges(
    before,
    { ...before, display: { ...before.display, lunar: false } },
    stored,
  )
  assert.equal(after.goal, 2250)
  assert.equal(after.weightGoal, 68.5)
  assert.equal(after.display.lunar, false)
  const edited = mergeChanges(
    before,
    { ...before, weightGoal: 69.5 },
    after,
    'weightGoal',
  )
  assert.equal(edited.goal, 2250)
  assert.equal(edited.weightGoal, 69.5)
  assert.equal(edited.display.lunar, false)
  const cleared = { ...before }
  delete cleared.goal
  assert.equal('goal' in mergeChanges(before, cleared, edited, 'goal'), false)
})

test('正式版兼容旧 APK 个人记录，第二位和示例使用独立存储', () => {
  assert.equal(profileKey(false, 0), 'yj-personal')
  assert.equal(profileKey(false, 1), 'yj-personal-2')
  assert.notEqual(profileKey(true, 0), profileKey(true, 1))
  assert.notEqual(profileKey(true, 1), profileKey(false, 1))
  assert.equal(
    new Set([profileKey(false, 0), profileKey(false, 1), profileKey(true, 0)])
      .size,
    3,
  )
})
test('个人空白档案不含调试数据或其他成员记录', () => {
  const first = initial(false)
  const second = initial(false)
  first.weights[demoDay] = 65
  first.templates.push({ name: '背部' })
  first.display.lunar = false
  first.drafts[demoDay] = { name: '背部' }
  assert.deepEqual(second, initial(false))
  assert.ok(!second.goal && !second.weightGoal)
  assert.deepEqual(second.templates, [])
})

test('两人的调试记录随本地日期生成，互不影响', () => {
  const today = '2027-01-03'
  const a = initial(true, today, 0),
    b = initial(true, today, 1)
  assert.equal(a.weights[today], 72.4)
  assert.equal(b.weights[today], 65.4)
  assert.notEqual(kcals(a.meals[today]), kcals(b.meals[today]))
  a.foods.pop()
  assert.equal(b.foods.length, 6)
})

import { labelCalories, portionFood, barScale } from './model.js'
test('每份换算与密度', () => {
  const milk = {
    energy: 150,
    unit: 'kJ',
    amount: 250,
    measure: 'ml',
    basis: 'g',
    density: 1,
  }
  assert.equal(labelCalories(milk), 89.6)
  assert.equal(labelCalories({ ...milk, density: 1.03 }), 92.3)
  assert.equal(labelCalories({ ...milk, basis: 'ml', density: 1.03 }), 89.6)
  assert.equal(labelCalories({ ...milk, density: '' }), 0)
  assert.equal(labelCalories({ ...milk, measure: 'g', unit: '大卡' }), 375)
  assert.equal(portionFood({ method: 'kj', energy: 418.4 }).energy, 100)
  assert.equal(portionFood({ method: 'gram', energy: 116 }).energy, 116)
})
test('饮食图固定以目标为满格，无目标时按最高值', () => {
  assert.equal(barScale(1800, [900]), 1800)
  assert.equal(barScale(1800, [2100]), 1800)
  assert.equal(barScale(null, [900, 1000]), 1000)
})

import { parseCardio, trainingPoint } from './model.js'
test('cardio input and mixed sessions', () => {
  assert.equal(parseCardio(['', '35', '12']), 2112)
  for (const p of [
    ['00', '00', '00'],
    ['', '60', ''],
    ['', '', '60'],
    ['24', '', ''],
    ['', '-1', ''],
  ])
    assert.equal(parseCardio(p), 0)
  const logs = [
    { seconds: 0, moves: [{ sets: [{ done: true, kg: 10, reps: 5 }] }] },
  ]
  assert.deepEqual(trainingPoint('d', logs), ['d', null, 0, true])
  logs.push(
    { cardio: true, seconds: 1200 },
    { cardio: true, seconds: 900 },
    { seconds: 1800, moves: [] },
  )
  assert.deepEqual(trainingPoint('d', logs), ['d', 65, 35, true])
  assert.deepEqual(trainingPoint('d', logs, false), ['d', 1])
})
