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
Object.defineProperty(globalThis, 'navigator', {
  value: { clipboard: { writeText: () => Promise.resolve() } },
  configurable: true,
})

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
let refreshCalls = 0
let refreshProjectionsCalls = []
const sessions = {
  list: { getSnapshot: () => store, subscribe: () => () => {} },
  binding: () => null,
  refresh() { refreshCalls += 1; return Promise.resolve() },
  refreshProjections(sessionId) { refreshProjectionsCalls.push(sessionId); return Promise.resolve() },
}
const sidebar = {
  registerTab(d) { tab = d; return () => {} },
  getSnapshot: () => ({ sessionId: 's1' }),
  subscribeState: () => () => {},
  openTab() { return true },
  updatedTabs: [],
  updateTab(tabId, patch, sessionId) { sidebar.updatedTabs.push({ tabId, patch, sessionId }); return true },
}
const locale = {
  register(ns, dicts) { console.log('locale register:', ns, Object.keys(dicts)); return () => {} },
  bind() { return (key, params) => {
    const tpl = {
      'tab.title': '任务进度', 'tab.description': '描述', 'header.title': '任务进度',
      'update.button': '更新', 'update.sending': '更新中…', 'update.done': '已更新', 'update.failed': '更新失败',
      'update.hint': '重新读取任务进度并刷新面板显示',
    }[key] || key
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
    if (name === 'sidebarRight') return {
      openTabs: {
        getSnapshot: () => [
          { sessionId: 's1', tabId: 'test-progress:panel', kind: 'test-progress:panel', contentId: 'c1' },
          { sessionId: 's1', tabId: 'other-tab', kind: 'other:panel', contentId: 'c2' },
        ],
      },
    }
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
console.log('stale tab body refreshed:', sidebar.updatedTabs.length === 1
  && sidebar.updatedTabs[0].tabId === 'test-progress:panel'
  && sidebar.updatedTabs[0].sessionId === 's1'
  && sidebar.updatedTabs[0].patch.title === '任务进度')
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

// stale hint: active progress but the session is not running
store = {
  byId: { s1: { running: false } },
  projectionsBySession: { s1: { values: { testProgress: progress } } },
}
resetHooks(); hooks = []; cleanups = []
const stale = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('stale hint shown:', JSON.stringify(stale).includes('dtp-stale'))
store = {
  byId: { s1: { running: true } },
  projectionsBySession: { s1: { values: { testProgress: progress } } },
}
resetHooks(); hooks = []; cleanups = []
const live = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('stale hint hidden while running:', !JSON.stringify(live).includes('dtp-stale'))

// update button: refreshes the panel display without sending anything into the session
function findButton(node, className) {
  if (!node || typeof node !== 'object') return null
  if (node.type === 'button' && node.props && node.props.className === className) return node
  for (const child of node.children || []) {
    const hit = findButton(child, className)
    if (hit) return hit
  }
  return null
}
let promptCalls = []
sessions.binding = () => ({
  session: {
    prompt(content, mode) {
      promptCalls.push({ content, mode })
      return Promise.resolve({ ok: true })
    },
  },
})
refreshCalls = 0
refreshProjectionsCalls = []
resetHooks(); hooks = []; cleanups = []
const withUpdate = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
const updateBtn = findButton(withUpdate, 'dtp-update')
console.log('update button shown:', !!updateBtn, '| label:', updateBtn && updateBtn.children[0])
updateBtn.props.onClick()
await new Promise((resolve) => setTimeout(resolve, 0))
resetHooks()
const afterUpdate = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('refresh called:', refreshCalls === 1, '| refreshProjections called:',
  JSON.stringify(refreshProjectionsCalls) === JSON.stringify(['s1']))
console.log('no prompt sent:', promptCalls.length === 0)
console.log('update button done label:', JSON.stringify(afterUpdate).includes('已更新'))

// update failure when the host refresh rejects
sessions.refresh = () => Promise.reject(new Error('offline'))
resetHooks(); hooks = []; cleanups = []
const failTree = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
findButton(failTree, 'dtp-update').props.onClick()
await new Promise((resolve) => setTimeout(resolve, 0))
resetHooks()
const failAfter = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('update failure label:', JSON.stringify(failAfter).includes('更新失败'))
sessions.refresh = () => { refreshCalls += 1; return Promise.resolve() }

// update button still available once the progress is completed
store = { projectionsBySession: { s1: { values: { testProgress: { ...progress, runId: 'r3', status: 'completed' } } } } }
resetHooks(); hooks = []; cleanups = []
const completedTree = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
const completedUpdateBtn = findButton(completedTree, 'dtp-update')
console.log('update button shown when completed:', !!completedUpdateBtn,
  '| label:', completedUpdateBtn && completedUpdateBtn.children[0])

// empty state
store = { projectionsBySession: {} }
resetHooks(); hooks = []; cleanups = []
const empty = tab.component({ ctx: injectedCtx, scope: { sessionId: 's1' } })
console.log('empty state root:', empty.props.className, '| children:', empty.children.length)

// cleanup
for (const c of cleanups) { try { c() } catch (e) { console.log('cleanup err', e.message) } }
console.log('done')
