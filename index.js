import { appendPluginRecord } from '@deepseek-ai/dsh-session-store'

export const name = 'dsh-test-progress'
export const inject = ['tools', 'sessionProjections']

const PROJECTION_KEY = 'testProgress'
const EVENT_TYPE = 'plugin:dsh-test-progress/update'
const LEGACY_EVENT_TYPE = 'test-progress/update'
const STEP_STATUSES = ['pending', 'in_progress', 'completed', 'blocked', 'skipped']
const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info']
const MAX_STEPS = 50
const MAX_FINDINGS = 100
const MAX_NOTES = 50
const LIMITS = {
  target: 200,
  objective: 500,
  title: 200,
  note: 1000,
  detail: 2000,
  evidence: 4000,
  location: 300,
  summary: 2000,
  text: 1000,
}

/** Lossless pass-through schema: the runtime only calls `.parse`. */
const passthrough = { parse: (value) => value }

const GUIDANCE = `## 任务进度实时面板（test_progress）
任何会话、任何多步骤任务（渗透测试、漏洞扫描、信息收集、CTF、批量验证、编码改造、文档撰写、调研分析、运维排障等）都可以用 \`test_progress\` 工具（工具名沿用，不限测试任务）把进度实时同步到右侧「任务进度」面板：
1. 任务开始时先调用 action:"start"，给出 target（任务对象：域名、URL、IP、系统名、代码模块或任务名）、objective 和完整 steps（3~8 步，动词开头），面板会自动打开。
2. 每进入下一步立即调用 action:"step"，用 id（s1、s2…）或 title 指定步骤并把 status 设为 in_progress；完成、阻塞或跳过时同样立即更新。
3. 每获得一个关键发现或阶段成果（漏洞、可用凭据、接口数据、关键情报、定位到的根因、完成的改动）立刻调用 action:"finding"，写清 title、severity（critical/high/medium/low/info）、detail、evidence、location；不要攒到最后。
4. 关键过程节点用 action:"note" 记录。
5. 全部结束时调用 action:"finish"，写 summary。
6. start 之后必须持续推进到收尾：每完成一步立即 step，全部结束（完成、被阻塞或放弃）时务必 finish，不要只 start 一次就再也不更新。上下文被压缩或隔了几轮之后，若进度仍是 active，先 get 看一眼并补上 step / finish，别让面板停在第一步。
步骤与发现要具体、可读，使用用户的语言。单步问答或一句话就能完成的事不用调用。
避免写入超长文本：evidence 最多 4000 字符、detail 2000 字符、note 1000 字符、summary 2000 字符，超出会被截断并标注；notes 只保留最近 50 条，findings 上限 100 条，步骤上限 50 条。`

function nowIso() {
  return new Date().toISOString()
}

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function clamp(value, max) {
  const s = text(value)
  if (s.length <= max) return s
  return s.slice(0, max) + '…（已截断，原 ' + s.length + ' 字符）'
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function nextId(prefix, items) {
  const used = new Set(items.map((item) => item.id))
  let n = items.length + 1
  while (used.has(prefix + n)) n += 1
  return prefix + n
}

function makeStep(id, title, status) {
  const step = { id, title, status }
  if (status === 'in_progress') step.startedAt = nowIso()
  return step
}

function countSteps(state) {
  const steps = state.steps || []
  const completed = steps.filter((s) => s.status === 'completed' || s.status === 'skipped').length
  return { completed, total: steps.length }
}

function currentStep(state) {
  const steps = state.steps || []
  return steps.find((s) => s.id === state.currentStepId) || steps.find((s) => s.status === 'in_progress') || null
}

function buildSnapshot(state) {
  const counts = countSteps(state)
  const lines = []
  lines.push('目标：' + (state.target || '未命名目标') + (state.objective ? '（' + state.objective + '）' : ''))
  lines.push('状态：' + state.status + '，步骤 ' + counts.completed + '/' + counts.total + '，收获 ' + (state.findings || []).length + ' 条')
  if (state.summary) lines.push('总结：' + state.summary)
  if (state.previous && state.previous.summary) lines.push('上一轮：' + state.previous.summary)
  const steps = state.steps || []
  if (steps.length > 0) {
    lines.push('步骤：')
    for (const step of steps) {
      lines.push('- ' + step.id + ' [' + step.status + '] ' + step.title + (step.note ? ' — ' + step.note : ''))
    }
  }
  const findings = state.findings || []
  if (findings.length > 0) {
    lines.push('收获：')
    for (const finding of findings) {
      lines.push('- ' + finding.id + ' [' + finding.severity + '] ' + finding.title + (finding.location ? ' @ ' + finding.location : ''))
    }
  }
  const notes = state.notes || []
  if (notes.length > 0) {
    lines.push('最近备注：')
    for (const note of notes.slice(-5)) lines.push('- ' + note.text)
  }
  return lines.join('\n')
}

function buildStart(args, prev) {
  const now = nowIso()
  const target = clamp(args.target, LIMITS.target) || (prev && prev.target) || '未命名目标'
  const objective = clamp(args.objective, LIMITS.objective)
  const rawSteps = Array.isArray(args.steps) ? args.steps : []
  const titles = rawSteps
    .map((entry) => (typeof entry === 'string' ? entry.trim() : entry && typeof entry.title === 'string' ? entry.title.trim() : ''))
    .filter(Boolean)
    .slice(0, MAX_STEPS)
    .map((title) => clamp(title, LIMITS.title))
  const steps = titles.map((title, index) => makeStep('s' + (index + 1), title, index === 0 ? 'in_progress' : 'pending'))
  const state = {
    runId: 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    target,
    objective,
    status: 'active',
    startedAt: now,
    updatedAt: now,
    steps,
    findings: [],
    notes: [],
  }
  if (prev && prev.summary) {
    state.previous = {
      runId: prev.runId,
      target: prev.target || '',
      summary: clamp(prev.summary, LIMITS.summary),
      status: prev.status || '',
      completedAt: prev.completedAt || prev.updatedAt || '',
    }
  }
  if (steps.length > 0) state.currentStepId = steps[0].id
  return state
}

function applyStep(base, args) {
  const now = nowIso()
  const steps = Array.isArray(base.steps) ? base.steps : []
  const statusArg = text(args.status)
  if (statusArg && !STEP_STATUSES.includes(statusArg)) {
    throw new Error('status 必须是 ' + STEP_STATUSES.join(' / ') + ' 之一')
  }
  let target = null
  let created = false
  if (text(args.id)) {
    target = steps.find((s) => s.id === text(args.id)) || null
    if (!target) throw new Error('未找到步骤 ' + text(args.id) + '，现有步骤：' + (steps.map((s) => s.id).join('、') || '无'))
  } else if (text(args.title)) {
    const wanted = text(args.title)
    target = steps.find((s) => s.title === wanted) || steps.find((s) => s.title.toLowerCase() === wanted.toLowerCase()) || null
    if (!target) {
      if (steps.length >= MAX_STEPS) {
        throw new Error('步骤数量已达上限 ' + MAX_STEPS + ' 条，请复用现有步骤或重新规划')
      }
      target = makeStep(nextId('s', steps), clamp(wanted, LIMITS.title), 'pending')
      steps.push(target)
      created = true
    }
  } else {
    target = steps.find((s) => s.id === base.currentStepId) || steps.find((s) => s.status === 'in_progress') || steps[steps.length - 1] || null
  }
  if (!target) {
    throw new Error('当前没有步骤：请传入 title 新增步骤，或先用 action:"start" 规划步骤')
  }
  const nextStatus = statusArg || (created ? 'in_progress' : target.status)
  if (nextStatus === 'in_progress') {
    for (const step of steps) {
      if (step.id !== target.id && step.status === 'in_progress') step.status = 'pending'
    }
    if (!target.startedAt) target.startedAt = now
    delete target.completedAt
    base.currentStepId = target.id
  } else {
    if (nextStatus === 'completed' || nextStatus === 'skipped') target.completedAt = now
    else delete target.completedAt
    if (nextStatus === 'pending') delete target.startedAt
    if (base.currentStepId === target.id) {
      const active = steps.find((s) => s.status === 'in_progress')
      base.currentStepId = active ? active.id : undefined
    }
  }
  target.status = nextStatus
  const note = clamp(args.note, LIMITS.note)
  if (note) target.note = note
  base.steps = steps
  base.updatedAt = now
  const counts = countSteps(base)
  const message = '步骤「' + target.title + '」→ ' + nextStatus + '（已完成 ' + counts.completed + '/' + counts.total + '）'
  return message
}

function applyFinding(base, args) {
  const now = nowIso()
  const title = clamp(args.title, LIMITS.title)
  if (!title) throw new Error('finding 需要 title')
  const findings = Array.isArray(base.findings) ? base.findings : []
  let target = text(args.id) ? findings.find((f) => f.id === text(args.id)) || null : findings.find((f) => f.title === title) || null
  const sevArg = text(args.severity)
  if (sevArg && !SEVERITIES.includes(sevArg)) {
    throw new Error('severity 必须是 ' + SEVERITIES.join(' / ') + ' 之一')
  }
  let created = false
  let dropped = ''
  if (!target) {
    if (findings.length >= MAX_FINDINGS) {
      const removed = findings.shift()
      dropped = '（收获已达上限 ' + MAX_FINDINGS + ' 条，最早一条 ' + removed.id + ' 已移出面板）'
    }
    target = { id: nextId('f', findings), title, severity: sevArg || 'info', at: now }
    findings.push(target)
    created = true
  } else {
    target.title = title
    if (sevArg) target.severity = sevArg
  }
  for (const key of ['detail', 'evidence', 'location']) {
    if (args[key] !== undefined) {
      const value = clamp(args[key], LIMITS[key])
      if (value) target[key] = value
      else delete target[key]
    }
  }
  base.findings = findings
  base.updatedAt = now
  return (created ? '已记录新收获' : '已更新收获') + '「' + title + '」[' + target.severity + ']，当前共 ' + findings.length + ' 条' + dropped
}

function applyNote(base, args) {
  const content = clamp(args.text, LIMITS.text)
  if (!content) throw new Error('note 需要 text')
  const now = nowIso()
  let notes = Array.isArray(base.notes) ? base.notes : []
  notes.push({ id: nextId('n', notes), text: content, at: now })
  let trimmed = ''
  if (notes.length > MAX_NOTES) {
    notes = notes.slice(-MAX_NOTES)
    trimmed = '，仅保留最近 ' + MAX_NOTES + ' 条'
  }
  base.notes = notes
  base.updatedAt = now
  return '已记录过程备注（共 ' + notes.length + ' 条' + trimmed + '）'
}

function applyFinish(base, args) {
  const now = nowIso()
  for (const step of Array.isArray(base.steps) ? base.steps : []) {
    if (step.status === 'in_progress') {
      step.status = 'completed'
      step.completedAt = now
    } else if (step.status === 'pending') {
      step.status = 'skipped'
      step.completedAt = now
    }
  }
  delete base.currentStepId
  base.status = 'completed'
  base.completedAt = now
  base.updatedAt = now
  const summary = clamp(args.summary, LIMITS.summary)
  if (summary) base.summary = summary
  else delete base.summary
  const counts = countSteps(base)
  return '任务已结束：完成 ' + counts.completed + '/' + counts.total + ' 步，共记录 ' + (base.findings || []).length + ' 条收获'
}

export async function apply(ctx) {
  const handle = await ctx.sessionProjections.register({
    key: PROJECTION_KEY,
    stateSchema: passthrough,
    init: () => null,
    apply: (state, event) => {
      if (event && (event.type === EVENT_TYPE || event.type === LEGACY_EVENT_TYPE) && event.data && event.data.progress !== undefined) {
        return event.data.progress
      }
      return state
    },
    wire: {
      viewSchema: passthrough,
      view: (state) => state,
      summary: false,
    },
    stateVersion: 1,
  })

  const tool = {
    name: 'test_progress',
    description:
      '实时维护当前会话的任务进度面板（右侧边栏「任务进度」）。任何会话的任何多步骤任务都可以使用（渗透测试、漏洞扫描、信息收集、CTF、编码改造、文档撰写、调研分析、运维排障等）；工具名沿用 test_progress，不限测试任务：' +
      'action=start 开始并规划步骤；action=step 推进/更新步骤（status: pending/in_progress/completed/blocked/skipped，可带 note）；' +
      'action=finding 记录当前收获（title、severity、detail、evidence、location）；action=note 记录过程备注；' +
      'action=finish 结束并写 summary；action=get 查看当前进度。每次调用都会立即刷新侧边栏。' +
      'start 之后要持续用 step 更新步骤，全部结束（含被阻塞或放弃）时务必调用 finish 收尾；上下文压缩或隔轮后进度仍为 active 时先 get 再补收尾。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        action: {
          type: 'string',
          enum: ['start', 'step', 'finding', 'note', 'finish', 'get'],
          description: '操作类型：start 开始新一轮任务；step 更新步骤；finding 记录收获；note 记录备注；finish 结束；get 读取当前进度。',
        },
        target: { type: 'string', description: 'start：任务对象（域名、URL、IP、系统名、代码模块或任务名）。' },
        objective: { type: 'string', description: 'start：任务目标/范围的一句话说明。' },
        steps: {
          type: 'array',
          items: { type: 'string' },
          description: 'start：完整步骤列表（3~8 条，按执行顺序），第一条自动置为 in_progress。',
        },
        id: { type: 'string', description: 'step：步骤 id（如 s1）；finding：收获 id（如 f1，可选）。' },
        title: { type: 'string', description: 'step：步骤标题（不存在时自动追加）；finding：发现标题。' },
        status: {
          type: 'string',
          enum: STEP_STATUSES,
          description: 'step：新状态 pending / in_progress / completed / blocked / skipped。',
        },
        note: { type: 'string', description: 'step：该步骤的简短进展说明或结果。' },
        severity: {
          type: 'string',
          enum: SEVERITIES,
          description: 'finding：严重程度 critical / high / medium / low / info。',
        },
        detail: { type: 'string', description: 'finding：发现说明（影响、条件、复现要点）。' },
        evidence: { type: 'string', description: 'finding：关键证据（请求/响应片段、返回数据、命令输出摘要）。' },
        location: { type: 'string', description: 'finding：位置（URL、接口、文件、参数）。' },
        text: { type: 'string', description: 'note：备注正文。' },
        summary: { type: 'string', description: 'finish：本次任务的总结。' },
      },
      required: ['action'],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean' },
          message: { type: 'string' },
          snapshot: { type: 'string' },
          runId: { type: 'string' },
          status: { type: 'string' },
          completedSteps: { type: 'number' },
          totalSteps: { type: 'number' },
          findings: { type: 'number' },
        },
        required: ['ok', 'message'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message }],
    },
    guidance: {
      order: 'TOOL_REPORT',
      section: 'tool:test_progress',
      text: GUIDANCE,
    },
    presentCall: (args) => ({
      card: 'generic',
      title: '任务进度',
      kind: args && args.action === 'get' ? 'read' : 'other',
      rawInput: args,
    }),
    host: 'independent',
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      const session = exec && exec.agent && exec.agent.session
      if (!session) throw new Error('test_progress 只能在助手会话中调用')
      const current = handle.stateOf(session)
      let next = null
      let message = ''

      if (args.action === 'get') {
        if (!current) {
          message = '当前还没有任务进度。'
        } else {
          const counts = countSteps(current)
          const step = currentStep(current)
          message = '当前进度：目标「' + current.target + '」，' + counts.completed + '/' + counts.total + ' 步，' +
            (step ? '当前步骤「' + step.title + '」，' : '') + '收获 ' + (current.findings || []).length + ' 条，状态 ' + current.status + '。'
        }
        return {
          ok: true,
          message,
          snapshot: current ? buildSnapshot(current) : '',
          runId: current ? current.runId : '',
          status: current ? current.status : 'idle',
        }
      }

      if (args.action === 'start') {
        next = buildStart(args, current)
        message = '任务进度已开始：目标「' + next.target + '」，共 ' + next.steps.length + ' 步' +
          (next.steps.length > 0 ? '，当前步骤「' + next.steps[0].title + '」。' : '，等待规划步骤。')
      } else {
        if (!current) throw new Error('尚未开始任务进度跟踪：请先调用 test_progress 且 action:"start"')
        next = clone(current)
        if (!Array.isArray(next.steps)) next.steps = []
        if (!Array.isArray(next.findings)) next.findings = []
        if (!Array.isArray(next.notes)) next.notes = []
        let reopened = false
        if (next.status !== 'active') {
          next.status = 'active'
          delete next.completedAt
          delete next.summary
          reopened = true
        }
        if (args.action === 'step') message = applyStep(next, args)
        else if (args.action === 'finding') message = applyFinding(next, args)
        else if (args.action === 'note') message = applyNote(next, args)
        else if (args.action === 'finish') message = applyFinish(next, args)
        else throw new Error('未知 action：' + String(args.action))
        if (reopened && args.action !== 'finish') message += '（已重新激活本轮任务）'
      }

      appendPluginRecord(session, EVENT_TYPE, { progress: next })
      const counts = countSteps(next)
      return {
        ok: true,
        message,
        runId: next.runId,
        status: next.status,
        completedSteps: counts.completed,
        totalSteps: counts.total,
        findings: (next.findings || []).length,
      }
    },
  }

  ctx.tools.register(tool)
}
