import * as mod from '../index.js'

let projection = null
let tool = null
const ctx = {
  sessionProjections: {
    register: async (spec) => {
      projection = spec
      return { stateOf: (session) => session.state }
    },
  },
  tools: { register: (t) => { tool = t } },
}
await mod.apply(ctx)
console.log('tool:', tool.name, 'projection:', projection.key)

const session = { records: [], state: null }
const exec = { agent: { session } }
const run = async (args) => {
  const res = await tool.execute(args, exec)
  const rec = session.records[session.records.length - 1]
  session.state = projection.apply(session.state, { type: rec.type, data: rec.data })
  return res
}
const expect = (cond, label) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + label)
  if (!cond) process.exitCode = 1
}

let r = await run({ action: 'start', target: '重构模块 X', objective: '拆分大文件', steps: ['读取代码', '拆分模块', '运行测试'] })
console.log('start:', r.message, '| type:', session.records[0].type, '| status:', r.status)
r = await run({ action: 'step', id: 's1', status: 'completed' })
console.log('step:', r.message)
r = await run({ action: 'step', title: '补充文档', status: 'in_progress' })
console.log('step-new:', r.message, '| total:', r.totalSteps)
r = await run({ action: 'finding', title: '发现重复逻辑', severity: 'medium', detail: 'utils.ts 与 helpers.ts 重复', location: 'src/utils.ts' })
console.log('finding:', r.message)
r = await run({ action: 'note', text: '开始拆分前先备份' })
console.log('note:', r.message)
r = await run({ action: 'finish', summary: '拆分完成，测试通过' })
console.log('finish:', r.message, '| status:', r.status)
r = await run({ action: 'get' })
console.log('get:', r.message)
console.log('snapshot:\n' + r.snapshot)
r = await run({ action: 'step', id: 's3', status: 'in_progress' })
console.log('reopen:', r.message, '| status:', r.status, '| summary:', session.state.summary, '| completedAt:', session.state.completedAt)
r = await run({ action: 'step', id: 's3', status: 'completed' })
r = await run({ action: 'finish', summary: '再次完成' })
console.log('finish2:', r.message, '| status:', r.status)
console.log('records:', session.records.length, '| all type ok:', session.records.every((x) => x.type === 'plugin:dsh-test-progress/update'))
console.log('get empty-state:', (await tool.execute({ action: 'get' }, { agent: { session: { records: [], state: null } } })).message)

// --- 1.2.0 additions ---

// finish: pending -> skipped, in_progress -> completed, progress reaches 100%
{
  const s = { records: [], state: null }
  const ex = { agent: { session: s } }
  const call = async (args) => {
    const res = await tool.execute(args, ex)
    const rec = s.records[s.records.length - 1]
    s.state = projection.apply(s.state, { type: rec.type, data: rec.data })
    return res
  }
  await call({ action: 'start', target: 'finish 语义', steps: ['a', 'b', 'c'] })
  await call({ action: 'step', id: 's1', status: 'completed' })
  const fin = await call({ action: 'finish', summary: '收尾' })
  const statuses = s.state.steps.map((x) => x.status).join(',')
  expect(statuses === 'completed,skipped,skipped', 'finish 把 pending 标为 skipped: ' + statuses)
  expect(fin.completedSteps === 3 && fin.totalSteps === 3, 'finish 后 completedSteps==totalSteps')
  expect(s.state.summary === '收尾' && s.state.completedAt, 'finish 写入 summary/completedAt')
}

// truncation of long text
{
  const s = { records: [], state: null }
  const ex = { agent: { session: s } }
  const call = async (args) => {
    const res = await tool.execute(args, ex)
    const rec = s.records[s.records.length - 1]
    s.state = projection.apply(s.state, { type: rec.type, data: rec.data })
    return res
  }
  await call({ action: 'start', target: 'T'.repeat(300), objective: 'O'.repeat(900), steps: ['步骤'.repeat(150)] })
  await call({ action: 'finding', title: 'F'.repeat(300), severity: 'high', detail: 'D'.repeat(3000), evidence: 'E'.repeat(6000), location: 'L'.repeat(400) })
  const st = s.state
  expect(st.target.length <= 200 + 20 && st.target.includes('已截断'), 'target 截断: ' + st.target.length)
  expect(st.objective.length <= 500 + 20 && st.objective.includes('已截断'), 'objective 截断: ' + st.objective.length)
  expect(st.steps[0].title.length <= 200 + 20 && st.steps[0].title.includes('已截断'), 'step title 截断: ' + st.steps[0].title.length)
  const f = st.findings[0]
  expect(f.detail.length <= 2000 + 20 && f.detail.includes('已截断'), 'detail 截断: ' + f.detail.length)
  expect(f.evidence.length <= 4000 + 20 && f.evidence.includes('已截断'), 'evidence 截断: ' + f.evidence.length)
  expect(f.location.length <= 300 + 20 && f.location.includes('已截断'), 'location 截断: ' + f.location.length)
}

// previous summary kept on next start
{
  const s = { records: [], state: null }
  const ex = { agent: { session: s } }
  const call = async (args) => {
    const res = await tool.execute(args, ex)
    const rec = s.records[s.records.length - 1]
    s.state = projection.apply(s.state, { type: rec.type, data: rec.data })
    return res
  }
  await call({ action: 'start', target: '第一轮', steps: ['a'] })
  await call({ action: 'finish', summary: '第一轮总结' })
  await call({ action: 'start', target: '第二轮', steps: ['b'] })
  expect(s.state.previous && s.state.previous.summary === '第一轮总结', 'start 保留上一轮 summary: ' + JSON.stringify(s.state.previous))
  const snap = (await call({ action: 'get' })).snapshot
  expect(snap.includes('上一轮：第一轮总结'), 'snapshot 含上一轮')
}

// legacy event type replay
{
  const progress = { runId: 'r-legacy', target: '旧事件', status: 'completed', steps: [], findings: [], notes: [] }
  const out = projection.apply(null, { type: 'test-progress/update', data: { progress } })
  expect(out === progress, '旧事件类型 test-progress/update 仍被投影读取')
  const out2 = projection.apply(null, { type: 'plugin:dsh-test-progress/update', data: { progress } })
  expect(out2 === progress, '新事件类型 plugin:dsh-test-progress/update 被投影读取')
  const out3 = projection.apply('keep', { type: 'other/event', data: { progress } })
  expect(out3 === 'keep', '无关事件不改变投影')
}

// step / finding / note caps
{
  const s = { records: [], state: null }
  const ex = { agent: { session: s } }
  const call = async (args) => {
    const res = await tool.execute(args, ex)
    const rec = s.records[s.records.length - 1]
    s.state = projection.apply(s.state, { type: rec.type, data: rec.data })
    return res
  }
  const many = Array.from({ length: 60 }, (_, i) => 'step-' + i)
  await call({ action: 'start', target: '上限', steps: many })
  expect(s.state.steps.length === 50, 'start 步骤上限 50: ' + s.state.steps.length)
  let threw = ''
  try { await call({ action: 'step', title: '新步骤', status: 'pending' }) } catch (e) { threw = String(e && e.message) }
  expect(threw.includes('上限'), '新增步骤超过 50 报错: ' + threw)

  const s2 = { records: [], state: null }
  const ex2 = { agent: { session: s2 } }
  const call2 = async (args) => {
    const res = await tool.execute(args, ex2)
    const rec = s2.records[s2.records.length - 1]
    s2.state = projection.apply(s2.state, { type: rec.type, data: rec.data })
    return res
  }
  await call2({ action: 'start', target: '上限2', steps: ['a'] })
  let lastFinding = null
  for (let i = 0; i < 101; i++) lastFinding = await call2({ action: 'finding', title: 'f-' + i, severity: 'info' })
  expect(s2.state.findings.length === 100, 'findings 上限 100: ' + s2.state.findings.length)
  expect(lastFinding.message.includes('移出面板'), '第 101 条 finding 提示移出: ' + lastFinding.message)
  expect(s2.state.findings[0].title === 'f-1', '移出的是最早一条: ' + s2.state.findings[0].title)

  const s3 = { records: [], state: null }
  const ex3 = { agent: { session: s3 } }
  const call3 = async (args) => {
    const res = await tool.execute(args, ex3)
    const rec = s3.records[s3.records.length - 1]
    s3.state = projection.apply(s3.state, { type: rec.type, data: rec.data })
    return res
  }
  await call3({ action: 'start', target: '上限3', steps: ['a'] })
  let lastNote = null
  for (let i = 0; i < 51; i++) lastNote = await call3({ action: 'note', text: 'note-' + i })
  expect(s3.state.notes.length === 50, 'notes 上限 50: ' + s3.state.notes.length)
  expect(s3.state.notes[0].text === 'note-1', '保留最近 50 条: ' + s3.state.notes[0].text)
  expect(lastNote.message.includes('仅保留最近 50 条'), '第 51 条 note 提示: ' + lastNote.message)
}

console.log('done')
