import { readFileSync } from 'node:fs'

// ---- minimal React hook runtime for a single render pass ----
let hookIndex = 0
let hooks = []
let cleanups = []
function resetHooks() { hookIndex = 0 }
function useState(init) {
  const i = hookIndex++
  if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init
  return [hooks[i], (v) => { hooks[i] = typeof v === 'function' ? v(hooks[i]) : v }]
}
function useEffect(fn) {
  const i = hookIndex++
  if (!(i in hooks)) {
    hooks[i] = true
    const c = fn()
    if (typeof c === 'function') cleanups.push(c)
  }
}
const ReactStub = {
  createElement(type, props, ...children) { return { type, props: props || {}, children } },
  useState,
  useEffect,
}

// ---- minimal browser stubs ----
let styleEl = null
const documentStub = {
  getElementById() { return styleEl },
  createElement() { return { style: {}, setAttribute() {}, select() {}, textContent: '' } },
  head: { appendChild(el) { styleEl = el } },
  body: { appendChild() {}, removeChild() {} },
  execCommand() { return true },
}
globalThis.document = documentStub
globalThis.navigator = { clipboard: { writeText: () => Promise.resolve() } }

// ---- load client bundle ----
let def = null
const windowStub = { __ModuleLoader__: { load(d) { def = d } } }
const code = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
new Function('window', code)(windowStub)
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
console.log('client module id:', def.id, '| matches package name:', def.id === pkg.name)
const mod = def.factory((name) => {
  if (name === 'react') return ReactStub
  throw new Error('unexpected require: ' + name)
})
console.log('client module:', mod.name)

// ---- service stubs ----
let tab = null
const progress = {
  runId: 'r1', target: '目标', objective: '说明', status: 'active',
  startedAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  steps: [
    { id: 's1', title: '第一步', status: 'completed', at: new Date().toISOString() },
    { id: 's2', title: '第二步', status: 'in_progress', at: new Date().toISOString() },
  ],
  findings: [{ id: 'f1', title: '发现', severity: 'high', detail: '细节', evidence: '证据', location: 'loc' }],
  notes: [{ id: 'n1', text: '备注', at: new Date().toISOString() }],
  currentStepId: 's2',
}
let store = { projectionsBySession: { s1: { values: { testProgress: progress } } } }
const sessions = {
  list: { getSnapshot: () => store, subscribe: () => () => {} },
  binding: () => null,
}
const sidebar = {
  registerTab(d) { tab = d; return () => {} },
  getSnapshot: () => ({ sessionId: 's1' }),
  subscribeState: () => () => {},
  openTab() { return true },
}
const locale = {
  register(ns, dicts) { console.log('locale register:', ns, Object.keys(dicts)); return () => {} },
  bind() { return (key, params) => {
    const tpl = { 'tab.title': '任务进度', 'tab.description': '描述', 'header.title': '任务进度' }[key] || key
    return tpl.replace(/\{(\w+)\}/g, (m, n) => (params && n in params ? String(params[n]) : m))
  } },
  subscribe: () => () => {},
  getSnapshot: () => ({ active: 'zh' }),
}
const injectedCtx = {
  get(name) {
    if (name === 'betterSidebar') return sidebar
    if (name === 'sessions') return sessions
    if (name === 'locale') return locale
    return null
  },
}
const ctx = {
  inject(deps, cb) { return cb(injectedCtx) },
  effect(fn) { const c = fn(); return c },
  get(name) { return injectedCtx.get(name) },
}
mod.apply(ctx)
console.log('tab id:', tab.id, '| title:', tab.title(), '| desc:', tab.description())
console.log('badge active:', tab.badge(ctx, { sessionId: 's1' }))

// render panel
resetHooks(); hooks = []; cleanups = []
const tree = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('panel root:', tree.type, tree.props.className, '| children:', tree.children.length)
const text = JSON.stringify(tree)
console.log('renders 任务进度:', text.includes('任务进度'), '| renders 复制:', text.includes('复制') || text.includes('copy'))
console.log('aria progressbar:', text.includes('progressbar'), '| aria-live:', text.includes('aria-live'))

// completed badge
store = { projectionsBySession: { s1: { values: { testProgress: { ...progress, runId: 'r2', status: 'completed' } } } } }
console.log('badge completed (unseen):', tab.badge(ctx, { sessionId: 's1' }))
resetHooks(); hooks = []; cleanups = []
tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('badge completed (seen):', tab.badge(ctx, { sessionId: 's1' }))

// empty state
store = { projectionsBySession: {} }
resetHooks(); hooks = []; cleanups = []
const empty = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('empty state root:', empty.props.className, '| children:', empty.children.length)

// cleanup
for (const c of cleanups) { try { c() } catch (e) { console.log('cleanup err', e.message) } }
console.log('done')
