import { useEffect, useRef, useState } from 'react'
import { initial, dayKey } from './model.js'

// Member 0 keeps the original key so upgrades do not need to copy records.
export function profileKey(demo, member = 0) {
  if (demo) return 'yj-sample-' + member
  return member === 1 ? 'yj-personal-2' : 'yj-personal'
}
const goals = ['goal', 'weightGoal']

function readProfile(key) {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved !== null && (!saved || typeof saved !== 'object' || !saved.display))
    throw new Error('无法读取记录')
  // Ignore the retired calendar display flag in older profiles.
  if (saved) {
    delete saved.display.expanded
    saved.display.anniversary ??= true
    saved.display.weight ??= true
  }
  return saved
}
function hasSample(member) {
  try {
    const personal = readProfile(profileKey(false, member))
    return (
      !!readProfile(profileKey(true, member)) ||
      !personal ||
      JSON.stringify(personal) === JSON.stringify(initial(false))
    )
  } catch {
    return false
  }
}
function seed(member) {
  return initial(true, dayKey(new Date()), member)
}
function loadProfile(demo, member) {
  try {
    return (
      readProfile(profileKey(demo, member)) ??
      (demo ? seed(member) : initial(false))
    )
  } catch {
    return initial(false)
  }
}

// Keep edits from a stale tab from overwriting unrelated fields in a newer save.
export function mergeChanges(previous, next, stored, explicitKey) {
  if (!stored) return next
  const merged = { ...stored }
  for (const field of new Set([
    ...Object.keys(previous),
    ...Object.keys(next),
  ])) {
    if (
      field !== explicitKey &&
      JSON.stringify(previous[field]) === JSON.stringify(next[field])
    )
      continue
    if (field in next) merged[field] = next[field]
    else delete merged[field]
  }
  return merged
}

export function useRecords(startMember, sample) {
  const [member, setMember] = useState(startMember)
  const [demo, setDemo] = useState(sample)
  const choices = useRef(new Map([[member, demo]]))
  const [db, setDb] = useState(() => loadProfile(demo, member))
  const [err, setErr] = useState(false)
  const current = useRef(db)
  const pending = useRef(new Map())
  const key = profileKey(demo, member)
  const activeKey = useRef(key)

  function show(value, failed) {
    current.current = value
    setDb(value)
    setErr(failed)
  }

  // Writes happen in the user action, before displaying a success message.
  function commit(next, explicitKey, replace = false) {
    if (activeKey.current !== key) return false
    const previous = pending.current.get(key)?.previous ?? current.current
    let merged = next
    try {
      if (!replace)
        merged = mergeChanges(previous, next, readProfile(key), explicitKey)
      const data = JSON.stringify(merged)
      localStorage.setItem(key, data)
      if (localStorage.getItem(key) !== data) throw new Error('未能核实写入')
      pending.current.delete(key)
      show(merged, false)
      return true
    } catch {
      pending.current.set(key, { previous, value: next })
      show(next, true)
      return false
    }
  }
  function update(fn, explicitKey) {
    const next = JSON.parse(JSON.stringify(current.current))
    fn(next)
    return commit(next, explicitKey)
  }
  function switchProfile(
    nextMember,
    nextDemo = choices.current.get(nextMember) ?? hasSample(nextMember),
  ) {
    choices.current.set(nextMember, nextDemo)
    const target = profileKey(nextDemo, nextMember)
    activeKey.current = target
    const unsaved = pending.current.get(target)
    show(unsaved?.value ?? loadProfile(nextDemo, nextMember), Boolean(unsaved))
    setMember(nextMember)
    setDemo(nextDemo)
  }

  useEffect(() => {
    if (activeKey.current !== key) return
    try {
      if (!readProfile(key))
        localStorage.setItem(key, JSON.stringify(current.current))
    } catch {
      setErr(true)
    }

    function syncGoals(event) {
      if (
        activeKey.current !== key ||
        event.key !== key ||
        pending.current.has(key)
      )
        return
      try {
        const fresh = readProfile(key)
        if (
          !fresh ||
          goals.every((field) => fresh[field] === current.current[field])
        )
          return
        const next = { ...current.current }
        for (const field of goals) {
          if (field in fresh) next[field] = fresh[field]
          else delete next[field]
        }
        current.current = next
        setDb(next)
      } catch {
        setErr(true)
      }
    }
    window.addEventListener('storage', syncGoals)
    return () => window.removeEventListener('storage', syncGoals)
  }, [demo, member, key])

  return {
    db,
    demo,
    member,
    update,
    err,
    switchProfile,
    resetDemo: () => demo && commit(seed(member), null, true),
    toggleSample() {
      if (demo) {
        try {
          const personalKey = profileKey(false, member)
          const personal = readProfile(personalKey)
          // Remember explicit opt-out even when the personal calendar is empty.
          if (
            !personal ||
            JSON.stringify(personal) === JSON.stringify(initial(false))
          ) {
            localStorage.setItem(
              personalKey,
              JSON.stringify({ ...initial(false), personal: true }),
            )
          }
          localStorage.removeItem(key)
        } catch {
          return false
        }
        pending.current.delete(key)
      }
      switchProfile(member, !demo)
      return true
    },
  }
}

// Keep one catalog for both people. Import older per-person presets once.
function mergeCatalog(a, b) {
  const templates = [...a.templates],
    foods = [...a.foods]
  for (const t of b.templates) {
    const found = templates.find((x) => x.id === t.id)
    if (!found) templates.push(t)
    else if (JSON.stringify(found) !== JSON.stringify(t)) {
      templates.push({ ...t, id: 'second-' + t.id, name: t.name + '（副本）' })
    }
  }
  for (const f of b.foods) {
    if (!foods.some((x) => JSON.stringify(x) === JSON.stringify(f)))
      foods.push(f)
  }
  return { templates, foods }
}
export function useDuo(sample) {
  const left = useRecords(0, sample),
    right = useRecords(1, sample)
  const key = sample ? 'yj-sample-catalog' : 'yj-catalog'
  const [catalog, setCatalog] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      if (Array.isArray(saved?.templates) && Array.isArray(saved?.foods))
        return saved
    } catch {}
    return mergeCatalog(left.db, right.db)
  })
  const current = useRef(catalog)
  const [failed, setFailed] = useState(false)
  function persist(next) {
    try {
      const raw = JSON.stringify(next)
      localStorage.setItem(key, raw)
      if (localStorage.getItem(key) !== raw) throw Error()
      setFailed(false)
      return true
    } catch {
      setFailed(true)
      return false
    }
  }
  useEffect(() => {
    persist(current.current)
  }, [])
  function updateCatalog(fn) {
    const next = structuredClone(current.current)
    fn(next)
    current.current = next
    setCatalog(next)
    return persist(next)
  }
  function resetCatalog() {
    const { templates, foods } = seed(0)
    return updateCatalog((d) => Object.assign(d, { templates, foods }))
  }
  return {
    people: [left, right].map((p) => ({ ...p, db: { ...p.db, ...catalog } })),
    updateCatalog,
    resetCatalog,
    failed,
  }
}
