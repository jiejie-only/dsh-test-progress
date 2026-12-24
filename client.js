window.__ModuleLoader__.load({
  id: 'dsh-test-progress',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect } = React

    const TAB_TYPE = 'test-progress:panel'
    const PROJECTION_KEY = 'testProgress'
    const STYLE_ID = 'dsh-test-progress-style'
    const I18N_NS = 'dsh-test-progress'

    const STEP_TONES = { pending: 'pending', in_progress: 'active', completed: 'completed', blocked: 'blocked', skipped: 'skipped' }
    const SEVERITY_TONES = { critical: 'critical', high: 'high', medium: 'medium', low: 'low', info: 'info' }

    const ZH = {
      'tab.title': '任务进度',
      'tab.description': '实时查看当前任务进行到哪一步，以及已经获得的收获',
      'header.title': '任务进度',
      'status.active': '进行中',
      'status.completed': '已完成',
      'empty.title': '暂无任务进度',
      'empty.text': '开始多步骤任务时，进度、当前步骤和收获会自动显示在这里。',
      'target.unnamed': '未命名目标',
      'meta.started': '开始 {time}',
      'meta.updated': '更新 {time}',
      'elapsed': '用时 {duration}',
      'duration.hours': '{hours} 小时 {minutes} 分',
      'duration.minutes': '{minutes} 分 {seconds} 秒',
      'duration.seconds': '{seconds} 秒',
      'progress.label': '总体进度',
      'progress.count': '{done} / {total} 步 · {percent}%',
      'progress.hint': '尚未规划步骤，下一步操作会实时显示在这里。',
      'current.label': '当前步骤',
      'summary.label': '任务总结',
      'previous.label': '上一轮',
      'steps.label': '步骤',
      'steps.empty': '暂无步骤',
      'findings.label': '当前收获',
      'findings.empty': '暂无收获，发现后会实时出现在这里。',
      'notes.label': '过程记录',
      'footer.live': '实时同步中',
      'footer.synced': '已同步',
      'stale.hint': '会话当前未在运行，进度仍为「进行中」（最后更新 {time}）——可能未收尾。',
      'update.button': '更新',
      'update.sending': '更新中…',
      'update.done': '已更新',
      'update.failed': '更新失败',
      'update.hint': '重新读取任务进度并刷新面板显示',
      'copy.button': '复制进度',
      'copy.done': '已复制',
      'copy.failed': '复制失败',
      'step.pending': '待开始',
      'step.in_progress': '进行中',
      'step.completed': '已完成',
      'step.blocked': '已阻塞',
      'step.skipped': '已跳过',
      'severity.critical': '关键',
      'severity.high': '高',
      'severity.medium': '中',
      'severity.low': '低',
      'severity.info': '信息',
      'copy.target': '目标：{target}',
      'copy.objective': '目标说明：{objective}',
      'copy.status': '状态：{status}，步骤 {done}/{total}，收获 {count} 条',
      'copy.summary': '总结：{summary}',
      'copy.previous': '上一轮：{summary}',
      'copy.steps': '步骤：',
      'copy.step': '- {id} [{status}] {title}{note}',
      'copy.step.note': ' — {note}',
      'copy.findings': '收获：',
      'copy.finding': '- {id} [{severity}] {title}{location}',
      'copy.finding.location': ' @ {location}',
      'copy.notes': '最近备注：',
      'copy.note': '- {text}',
    }

    const EN = {
      'tab.title': 'Task progress',
      'tab.description': 'Live view of the current task step and findings so far',
      'header.title': 'Task progress',
      'status.active': 'In progress',
      'status.completed': 'Completed',
      'empty.title': 'No task progress yet',
      'empty.text': 'When a multi-step task starts, its progress, current step and findings appear here automatically.',
      'target.unnamed': 'Untitled target',
      'meta.started': 'Started {time}',
      'meta.updated': 'Updated {time}',
      'elapsed': 'Elapsed {duration}',
      'duration.hours': '{hours} h {minutes} min',
      'duration.minutes': '{minutes} min {seconds} s',
      'duration.seconds': '{seconds} s',
      'progress.label': 'Overall progress',
      'progress.count': '{done} / {total} steps · {percent}%',
      'progress.hint': 'No steps planned yet; the next update appears here.',
      'current.label': 'Current step',
      'summary.label': 'Summary',
      'previous.label': 'Previous run',
      'steps.label': 'Steps',
      'steps.empty': 'No steps',
      'findings.label': 'Findings',
      'findings.empty': 'No findings yet; they appear here as they are recorded.',
      'notes.label': 'Notes',
      'footer.live': 'Syncing live',
      'footer.synced': 'Synced',
      'stale.hint': 'This session is not running and the progress is still "In progress" (last update {time}) — it may not have been finalized.',
      'update.button': 'Update',
      'update.sending': 'Updating…',
      'update.done': 'Updated',
      'update.failed': 'Update failed',
      'update.hint': 'Re-read the task progress and refresh the panel display',
      'copy.button': 'Copy progress',
      'copy.done': 'Copied',
      'copy.failed': 'Copy failed',
      'step.pending': 'Pending',
      'step.in_progress': 'In progress',
      'step.completed': 'Completed',
      'step.blocked': 'Blocked',
      'step.skipped': 'Skipped',
      'severity.critical': 'Critical',
      'severity.high': 'High',
      'severity.medium': 'Medium',
      'severity.low': 'Low',
      'severity.info': 'Info',
      'copy.target': 'Target: {target}',
      'copy.objective': 'Objective: {objective}',
      'copy.status': 'Status: {status}, steps {done}/{total}, findings {count}',
      'copy.summary': 'Summary: {summary}',
      'copy.previous': 'Previous run: {summary}',
      'copy.steps': 'Steps:',
      'copy.step': '- {id} [{status}] {title}{note}',
      'copy.step.note': ' — {note}',
      'copy.findings': 'Findings:',
      'copy.finding': '- {id} [{severity}] {title}{location}',
      'copy.finding.location': ' @ {location}',
      'copy.notes': 'Recent notes:',
      'copy.note': '- {text}',
    }

    const DICTS = { zh: ZH, en: EN }

    // runIds of completed runs the user has already looked at in the panel;
    // used by the tab badge to flag a finished run that was never opened.
    const seenRuns = new Set()

    function interpolate(template, params) {
      if (!params) return template
      return template.replace(/\{(\w+)\}/g, function (match, name) {
        return name in params ? String(params[name]) : match
      })
    }

    function localeOf(ctx) {
      if (!ctx) return null
      try {
        if (typeof ctx.get === 'function') return ctx.get('locale') || null
        return ctx.locale || null
      } catch (error) {
        return null
      }
    }

    function makeT(locale) {
      if (locale && typeof locale.bind === 'function') {
        try {
          const bound = locale.bind(I18N_NS)
          return function (key, params) {
            return bound(key, params)
          }
        } catch (error) {
          // fall through to the built-in dictionary
        }
      }
      return function (key, params) {
        const template = ZH[key] !== undefined ? ZH[key] : key
        return interpolate(template, params)
      }
    }

    function localeTag(locale) {
      try {
        const snap = locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot() : null
        const active = snap && snap.active
        if (!active) return 'zh-CN'
        return active === 'zh' ? 'zh-CN' : active
      } catch (error) {
        return 'zh-CN'
      }
    }

    const CSS = `
.dtp-root{--dtp-text:var(--dsw-alias-label-primary,#1f2328);--dtp-muted:var(--dsw-alias-label-secondary,#6b7280);--dtp-dim:var(--dsw-alias-label-tertiary,#8b949e);--dtp-border:var(--dsw-alias-border-l2,rgba(127,127,127,.22));--dtp-card:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.08));--dtp-card-3:var(--dsw-alias-bg-layer-3,rgba(127,127,127,.13));--dtp-brand:var(--dsw-alias-brand-primary,#3b82f6);--dtp-link:var(--dsw-alias-link,#3b82f6);height:100%;overflow-y:auto;padding:14px 14px 28px;box-sizing:border-box;font-family:inherit;font-size:13px;line-height:1.5;color:var(--dtp-text);background:transparent}
.dtp-root *{box-sizing:border-box}
.dtp-header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.dtp-title{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:650;letter-spacing:.2px}
.dtp-title-dot{width:8px;height:8px;border-radius:50%;background:var(--dtp-brand);flex:none}
.dtp-title-dot.active{animation:dtp-pulse 1.5s ease-in-out infinite}
@keyframes dtp-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.75)}}
.dtp-header-right{display:flex;align-items:center;gap:6px;flex:none}
.dtp-badge{font-size:11px;line-height:18px;padding:0 8px;border-radius:999px;font-weight:600;white-space:nowrap}
.dtp-badge-active{color:#3b82f6;background:rgba(59,130,246,.14)}
.dtp-badge-completed{color:#22c55e;background:rgba(34,197,94,.14)}
.dtp-copy,.dtp-update{font:inherit;font-size:11px;line-height:18px;padding:1px 8px;border-radius:999px;border:1px solid var(--dtp-border);background:var(--dtp-card);color:var(--dtp-muted);cursor:pointer}
.dtp-copy:hover,.dtp-update:hover{color:var(--dtp-text);border-color:var(--dtp-brand)}
.dtp-copy:focus-visible,.dtp-update:focus-visible{outline:2px solid var(--dtp-brand);outline-offset:1px}
.dtp-update{color:var(--dtp-brand);border-color:var(--dtp-brand)}
.dtp-update:hover{background:rgba(59,130,246,.12)}
.dtp-update:disabled{opacity:.55;cursor:default}
.dtp-stale{border:1px solid rgba(245,158,11,.45);background:rgba(245,158,11,.12);color:#b45309;border-radius:10px;padding:8px 12px;margin-bottom:12px;font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.dtp-target-card{border:1px solid var(--dtp-border);background:var(--dtp-card);border-radius:10px;padding:10px 12px;margin-bottom:12px}
.dtp-target-row{display:flex;align-items:center;gap:7px;min-width:0}
.dtp-target-icon{color:var(--dtp-brand);display:flex;flex:none}
.dtp-target-name{font-size:14px;font-weight:650;overflow-wrap:anywhere}
.dtp-objective{margin-top:4px;color:var(--dtp-muted);font-size:12px;overflow-wrap:anywhere}
.dtp-meta{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:7px;font-size:11px;color:var(--dtp-dim)}
.dtp-progress-block{margin-bottom:12px}
.dtp-progress-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.dtp-progress-label{font-size:12px;font-weight:600;color:var(--dtp-muted)}
.dtp-progress-count{font-size:12px;font-weight:650;color:var(--dtp-text);font-variant-numeric:tabular-nums}
.dtp-bar{height:7px;border-radius:999px;background:var(--dtp-card-3);overflow:hidden}
.dtp-bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#3b82f6,#60a5fa);transition:width .35s ease}
.dtp-bar-fill-done{background:linear-gradient(90deg,#22c55e,#4ade80)}
.dtp-hint{margin-top:6px;font-size:11.5px;color:var(--dtp-dim)}
.dtp-current{border:1px solid rgba(59,130,246,.35);background:rgba(59,130,246,.10);border-radius:10px;padding:10px 12px;margin-bottom:12px}
.dtp-current-label{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:650;color:#3b82f6;letter-spacing:.3px}
.dtp-pulse-dot{width:6px;height:6px;border-radius:50%;background:#3b82f6;animation:dtp-pulse 1.5s ease-in-out infinite}
.dtp-current-title{margin-top:4px;font-size:13.5px;font-weight:650;overflow-wrap:anywhere}
.dtp-current-note{margin-top:4px;font-size:12px;color:var(--dtp-muted);white-space:pre-wrap;overflow-wrap:anywhere}
.dtp-summary{border:1px solid rgba(34,197,94,.35);background:rgba(34,197,94,.10);border-radius:10px;padding:10px 12px;margin-bottom:12px}
.dtp-summary-label{font-size:11px;font-weight:650;color:#22c55e;letter-spacing:.3px}
.dtp-summary-text{margin-top:4px;font-size:12.5px;white-space:pre-wrap;overflow-wrap:anywhere}
.dtp-previous{border:1px dashed var(--dtp-border);border-radius:10px;padding:8px 12px;margin-bottom:12px}
.dtp-previous-label{font-size:11px;font-weight:650;color:var(--dtp-dim);letter-spacing:.3px}
.dtp-previous-text{margin-top:3px;font-size:12px;color:var(--dtp-muted);white-space:pre-wrap;overflow-wrap:anywhere}
.dtp-section{margin-bottom:14px}
.dtp-section-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px}
.dtp-section-title{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:650;color:var(--dtp-muted);letter-spacing:.3px}
.dtp-count{font-size:11px;min-width:20px;text-align:center;padding:0 6px;line-height:18px;border-radius:999px;background:var(--dtp-card-3);color:var(--dtp-muted);font-variant-numeric:tabular-nums}
.dtp-count-accent{background:rgba(59,130,246,.15);color:#3b82f6}
.dtp-empty-inline{font-size:12px;color:var(--dtp-dim);padding:8px 10px;border:1px dashed var(--dtp-border);border-radius:8px}
.dtp-steps{display:flex;flex-direction:column;gap:2px}
.dtp-step{display:flex;align-items:flex-start;gap:8px;padding:7px 8px;border-radius:8px;border-left:2px solid transparent}
.dtp-step-active{background:rgba(59,130,246,.08);border-left-color:#3b82f6}
.dtp-step-done .dtp-step-title{color:var(--dtp-muted)}
.dtp-step-icon{flex:none;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-top:1px}
.dtp-step-icon-done{background:rgba(34,197,94,.16);color:#22c55e}
.dtp-step-icon-active{background:rgba(59,130,246,.16);color:#3b82f6}
.dtp-step-icon-blocked{background:rgba(239,68,68,.16);color:#ef4444}
.dtp-step-icon-skipped{background:rgba(127,127,127,.14);color:var(--dtp-dim)}
.dtp-step-icon-pending{border:1.6px solid var(--dtp-border)}
.dtp-spinner{width:10px;height:10px;border-radius:50%;border:2px solid rgba(59,130,246,.28);border-top-color:#3b82f6;animation:dtp-spin .8s linear infinite;display:block}
@keyframes dtp-spin{to{transform:rotate(360deg)}}
.dtp-step-body{flex:1;min-width:0}
.dtp-step-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.dtp-step-title{font-size:12.5px;font-weight:550;overflow-wrap:anywhere}
.dtp-step-note{margin-top:3px;font-size:11.5px;color:var(--dtp-muted);white-space:pre-wrap;overflow-wrap:anywhere}
.dtp-pill{flex:none;font-size:10.5px;line-height:17px;padding:0 6px;border-radius:999px;font-weight:600;white-space:nowrap}
.dtp-pill-active{color:#3b82f6;background:rgba(59,130,246,.14)}
.dtp-pill-completed{color:#22c55e;background:rgba(34,197,94,.14)}
.dtp-pill-blocked,.dtp-pill-critical{color:#ef4444;background:rgba(239,68,68,.15)}
.dtp-pill-high{color:#f97316;background:rgba(249,115,22,.14)}
.dtp-pill-medium{color:#d97706;background:rgba(245,158,11,.16)}
.dtp-pill-low{color:#3b82f6;background:rgba(59,130,246,.12)}
.dtp-pill-info,.dtp-pill-pending,.dtp-pill-skipped{color:var(--dtp-muted);background:rgba(127,127,127,.14)}
.dtp-findings{display:flex;flex-direction:column;gap:8px}
.dtp-finding{border:1px solid var(--dtp-border);background:var(--dtp-card);border-radius:10px;padding:9px 10px}
.dtp-finding-head{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.dtp-finding-title{font-size:12.5px;font-weight:650;overflow-wrap:anywhere;flex:1 1 120px}
.dtp-finding-time{font-size:10.5px;color:var(--dtp-dim);font-variant-numeric:tabular-nums}
.dtp-finding-location{margin-top:4px;font-size:11.5px;color:var(--dtp-link);overflow-wrap:anywhere;word-break:break-all}
.dtp-finding-detail{margin-top:4px;font-size:12px;color:var(--dtp-muted);white-space:pre-wrap;overflow-wrap:anywhere}
.dtp-evidence{margin:6px 0 0;padding:7px 8px;border-radius:7px;background:rgba(127,127,127,.12);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-all;max-height:180px;overflow-y:auto;color:var(--dtp-text)}
.dtp-notes{display:flex;flex-direction:column;gap:5px}
.dtp-note{display:flex;gap:8px;font-size:11.5px;color:var(--dtp-muted)}
.dtp-note-time{flex:none;color:var(--dtp-dim);font-variant-numeric:tabular-nums}
.dtp-note-text{overflow-wrap:anywhere;white-space:pre-wrap}
.dtp-footer{display:flex;align-items:center;gap:6px;margin-top:16px;font-size:11px;color:var(--dtp-dim)}
.dtp-sync-dot{width:6px;height:6px;border-radius:50%;background:var(--dtp-dim)}
.dtp-sync-dot-active{background:#22c55e;animation:dtp-pulse 1.8s ease-in-out infinite}
.dtp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:48px 16px;gap:8px}
.dtp-empty-icon{width:52px;height:52px;border-radius:16px;display:flex;align-items:center;justify-content:center;color:var(--dtp-brand);background:var(--dtp-card);border:1px solid var(--dtp-border)}
.dtp-empty-title{font-size:14px;font-weight:650;margin-top:4px}
.dtp-empty-text{font-size:12px;color:var(--dtp-muted);max-width:240px}
`

    function ensureStyle() {
      try {
        if (typeof document === 'undefined') return
        const existing = document.getElementById(STYLE_ID)
        if (existing) {
          if (existing.textContent !== CSS) existing.textContent = CSS
          return
        }
        const el = document.createElement('style')
        el.id = STYLE_ID
        el.textContent = CSS
        document.head.appendChild(el)
      } catch (error) {
        // style injection is best-effort; layout still works without it
      }
    }

    function Icon(props) {
      const size = props.size || 16
      const children = props.children
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        children
      )
    }

    function TargetIcon(props) {
      return h(
        Icon,
        { size: props.size || 16 },
        h('circle', { cx: 12, cy: 12, r: 8 }),
        h('circle', { cx: 12, cy: 12, r: 3.5 }),
        h('circle', { cx: 12, cy: 12, r: 0.8, fill: 'currentColor', stroke: 'none' })
      )
    }

    function TabIcon(props) {
      return h(
        Icon,
        { size: props.size || 14 },
        h('circle', { cx: 12, cy: 12, r: 8 }),
        h('circle', { cx: 12, cy: 12, r: 3.2 }),
        h('path', { d: 'M12 4v2.2M12 17.8V20M4 12h2.2M17.8 12H20' })
      )
    }

    function FlagIcon(props) {
      return h(
        Icon,
        { size: props.size || 14 },
        h('path', { d: 'M5 21V4' }),
        h('path', { d: 'M5 5h11l-2 4 2 4H5' })
      )
    }

    function ListIcon(props) {
      return h(
        Icon,
        { size: props.size || 14 },
        h('path', { d: 'M8 6h12M8 12h12M8 18h12' }),
        h('circle', { cx: 4, cy: 6, r: 1, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 4, cy: 12, r: 1, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 4, cy: 18, r: 1, fill: 'currentColor', stroke: 'none' })
      )
    }

    function NoteIcon(props) {
      return h(
        Icon,
        { size: props.size || 14 },
        h('path', { d: 'M6 3h9l4 4v14H6z' }),
        h('path', { d: 'M14 3v5h5' }),
        h('path', { d: 'M9 13h7M9 17h5' })
      )
    }

    function StepIcon(props) {
      const status = props.status
      if (status === 'completed') {
        return h(
          'span',
          { className: 'dtp-step-icon dtp-step-icon-done' },
          h(Icon, { size: 12 }, h('path', { d: 'M5 12.5l4.2 4.2L19 7' }))
        )
      }
      if (status === 'in_progress') {
        return h('span', { className: 'dtp-step-icon dtp-step-icon-active' }, h('span', { className: 'dtp-spinner' }))
      }
      if (status === 'blocked') {
        return h(
          'span',
          { className: 'dtp-step-icon dtp-step-icon-blocked' },
          h(Icon, { size: 11 }, h('path', { d: 'M6 6l12 12M18 6L6 18' }))
        )
      }
      if (status === 'skipped') {
        return h(
          'span',
          { className: 'dtp-step-icon dtp-step-icon-skipped' },
          h(Icon, { size: 11 }, h('path', { d: 'M6 12h12' }))
        )
      }
      return h('span', { className: 'dtp-step-icon dtp-step-icon-pending' })
    }

    function formatTime(iso, tag) {
      if (!iso) return ''
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return ''
      const now = new Date()
      const sameDay =
        date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
      const time = date.toLocaleTimeString(tag || 'zh-CN', { hour12: false })
      if (sameDay) return time
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return month + '-' + day + ' ' + time
    }

    function formatDuration(ms, t) {
      const total = Math.max(0, Math.floor(ms / 1000))
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const seconds = total % 60
      if (hours > 0) return t('duration.hours', { hours: hours, minutes: String(minutes).padStart(2, '0') })
      if (minutes > 0) return t('duration.minutes', { minutes: minutes, seconds: String(seconds).padStart(2, '0') })
      return t('duration.seconds', { seconds: seconds })
    }

    function sessionsOf(ctx) {
      if (!ctx) return null
      try {
        if (typeof ctx.get === 'function') return ctx.get('sessions') || ctx.sessions || null
        return ctx.sessions || null
      } catch (error) {
        return null
      }
    }

    function readProgress(ctx, sessionId) {
      if (!ctx || !sessionId) return null
      const sessions = sessionsOf(ctx)
      if (!sessions) return null
      try {
        const snap = sessions.list && typeof sessions.list.getSnapshot === 'function' ? sessions.list.getSnapshot() : null
        const entry = snap && snap.projectionsBySession ? snap.projectionsBySession[sessionId] : null
        if (entry && entry.values && entry.values[PROJECTION_KEY] !== undefined) {
          return entry.values[PROJECTION_KEY] || null
        }
      } catch (error) {
        // fall through to the live binding face
      }
      try {
        const binding = typeof sessions.binding === 'function' ? sessions.binding(sessionId) : null
        const projections = binding && binding.session ? binding.session.projections : null
        const face = projections && typeof projections.faceOf === 'function' ? projections.faceOf(PROJECTION_KEY) : null
        const live = face && typeof face.getSnapshot === 'function' ? face.getSnapshot() : undefined
        return live || null
      } catch (error) {
        return null
      }
    }

    function faceOf(ctx, sessionId) {
      try {
        const sessions = sessionsOf(ctx)
        const binding = sessions && typeof sessions.binding === 'function' ? sessions.binding(sessionId) : null
        const projections = binding && binding.session ? binding.session.projections : null
        return projections && typeof projections.faceOf === 'function' ? projections.faceOf(PROJECTION_KEY) : null
      } catch (error) {
        return null
      }
    }

    function isSessionRunning(ctx, sessionId) {
      try {
        const sessions = sessionsOf(ctx)
        const snap = sessions && sessions.list && typeof sessions.list.getSnapshot === 'function' ? sessions.list.getSnapshot() : null
        const row = snap && snap.byId ? snap.byId[sessionId] : null
        if (row && typeof row.running === 'boolean') return row.running
      } catch (error) {
        // unknown running state: no hint shown
      }
      return null
    }

    function Elapsed(props) {
      const [now, setNow] = useState(function () {
        return Date.now()
      })
      const active = !!props.active
      useEffect(
        function () {
          if (!active) return undefined
          setNow(Date.now())
          const timer = setInterval(function () {
            setNow(Date.now())
          }, 1000)
          return function () {
            clearInterval(timer)
          }
        },
        [active]
      )
      const startMs = Date.parse(props.startedAt || '')
      const endMs = props.completedAt ? Date.parse(props.completedAt) : active ? now : Date.now()
      if (Number.isNaN(startMs) || Number.isNaN(endMs)) return null
      return h('span', null, props.t('elapsed', { duration: formatDuration(Math.max(0, endMs - startMs), props.t) }))
    }

    function useLocaleRevision(locale) {
      const [, setRevision] = useState(0)
      useEffect(
        function () {
          if (!locale || typeof locale.subscribe !== 'function') return undefined
          let off = null
          try {
            off = locale.subscribe(function () {
              setRevision(function (n) {
                return n + 1
              })
            })
          } catch (error) {
            off = null
          }
          return function () {
            if (typeof off === 'function') {
              try {
                off()
              } catch (error) {
                // ignore disposer errors
              }
            }
          }
        },
        [locale]
      )
    }

    function fallbackCopy(text) {
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = typeof document.execCommand === 'function' && document.execCommand('copy')
        document.body.removeChild(area)
        return !!ok
      } catch (error) {
        return false
      }
    }

    function copyToClipboard(text) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          return navigator.clipboard.writeText(text).then(
            function () {
              return true
            },
            function () {
              return fallbackCopy(text)
            }
          )
        }
      } catch (error) {
        // fall through to the textarea path
      }
      return Promise.resolve(fallbackCopy(text))
    }

    function buildCopyText(progress, t) {
      const steps = Array.isArray(progress.steps) ? progress.steps : []
      const findings = Array.isArray(progress.findings) ? progress.findings : []
      const notes = Array.isArray(progress.notes) ? progress.notes : []
      const done = steps.filter(function (s) {
        return s.status === 'completed' || s.status === 'skipped'
      }).length
      const lines = []
      lines.push(t('copy.target', { target: progress.target || t('target.unnamed') }))
      if (progress.objective) lines.push(t('copy.objective', { objective: progress.objective }))
      const statusKey = progress.status === 'completed' ? 'status.completed' : 'status.active'
      lines.push(t('copy.status', { status: t(statusKey), done: done, total: steps.length, count: findings.length }))
      if (progress.summary) lines.push(t('copy.summary', { summary: progress.summary }))
      if (progress.previous && progress.previous.summary) lines.push(t('copy.previous', { summary: progress.previous.summary }))
      if (steps.length > 0) {
        lines.push(t('copy.steps'))
        for (const step of steps) {
          lines.push(
            t('copy.step', {
              id: step.id,
              status: t('step.' + step.status),
              title: step.title,
              note: step.note ? t('copy.step.note', { note: step.note }) : '',
            })
          )
        }
      }
      if (findings.length > 0) {
        lines.push(t('copy.findings'))
        for (const finding of findings) {
          lines.push(
            t('copy.finding', {
              id: finding.id,
              severity: t('severity.' + finding.severity),
              title: finding.title,
              location: finding.location ? t('copy.finding.location', { location: finding.location }) : '',
            })
          )
        }
      }
      if (notes.length > 0) {
        lines.push(t('copy.notes'))
        for (const note of notes.slice(-10)) lines.push(t('copy.note', { text: note.text }))
      }
      return lines.join('\n')
    }

    function TestProgressPanel(props) {
      const ctx = props.ctx
      const sidebar = ctx && typeof ctx.get === 'function' ? ctx.get('betterSidebar') : null
      const scope = props.scope || {}
      const sessionId =
        scope.sessionId || (sidebar && typeof sidebar.getSnapshot === 'function' ? sidebar.getSnapshot().sessionId : undefined)
      const locale = localeOf(ctx)
      const t = makeT(locale)
      const tag = localeTag(locale)
      useLocaleRevision(locale)
      const [progress, setProgress] = useState(function () {
        return readProgress(ctx, sessionId)
      })
      const [running, setRunning] = useState(function () {
        return isSessionRunning(ctx, sessionId)
      })
      const [copyState, setCopyState] = useState('')
      const [updateState, setUpdateState] = useState('')

      const refreshFromStore = function () {
        setRunning(isSessionRunning(ctx, sessionId))
        const next = readProgress(ctx, sessionId)
        setProgress(function (prev) {
          if (prev === next) return prev
          if (prev && next && prev.runId === next.runId && prev.updatedAt === next.updatedAt && prev.status === next.status) {
            try {
              if (JSON.stringify(prev) === JSON.stringify(next)) return prev
            } catch (error) {
              // fall through to replace
            }
          }
          return next
        })
      }

      useEffect(
        function () {
          let alive = true
          const refresh = function () {
            if (!alive) return
            refreshFromStore()
          }
          refresh()
          let offList = null
          let offFace = null
          try {
            const sessions = sessionsOf(ctx)
            if (sessions && sessions.list && typeof sessions.list.subscribe === 'function') {
              offList = sessions.list.subscribe(refresh)
            }
          } catch (error) {
            // subscription is best-effort; initial read still renders
          }
          try {
            const face = faceOf(ctx, sessionId)
            if (face && typeof face.subscribe === 'function') offFace = face.subscribe(refresh)
          } catch (error) {
            // face subscription is best-effort
          }
          return function () {
            alive = false
            if (typeof offList === 'function') {
              try {
                offList()
              } catch (error) {
                // ignore disposer errors
              }
            }
            if (typeof offFace === 'function') {
              try {
                offFace()
              } catch (error) {
                // ignore disposer errors
              }
            }
          }
        },
        [ctx, sessionId]
      )

      useEffect(
        function () {
          if (progress && progress.runId) seenRuns.add(progress.runId)
        },
        [progress && progress.runId]
      )

      useEffect(
        function () {
          if (copyState === '') return undefined
          const timer = setTimeout(function () {
            setCopyState('')
          }, 1600)
          return function () {
            clearTimeout(timer)
          }
        },
        [copyState]
      )

      useEffect(
        function () {
          if (updateState !== 'ok' && updateState !== 'fail') return undefined
          const timer = setTimeout(function () {
            setUpdateState('')
          }, 1600)
          return function () {
            clearTimeout(timer)
          }
        },
        [updateState]
      )

      const active = !!(progress && progress.status === 'active')

      const handleCopy = function () {
        if (!progress) return
        copyToClipboard(buildCopyText(progress, t)).then(function (ok) {
          setCopyState(ok ? 'ok' : 'fail')
        })
      }

      const handleUpdate = function () {
        if (updateState === 'sending') return
        setUpdateState('sending')
        const tasks = []
        try {
          const sessions = sessionsOf(ctx)
          if (sessions) {
            if (typeof sessions.refresh === 'function') tasks.push(Promise.resolve(sessions.refresh()))
            if (typeof sessions.refreshProjections === 'function' && sessionId) {
              tasks.push(Promise.resolve(sessions.refreshProjections(sessionId)))
            }
          }
        } catch (error) {
          tasks.push(Promise.reject(error))
        }
        Promise.allSettled(tasks).then(function (results) {
          refreshFromStore()
          const failed = results.some(function (result) {
            return result.status === 'rejected'
          })
          setUpdateState(failed ? 'fail' : 'ok')
        })
      }

      const header = h(
        'div',
        { className: 'dtp-header' },
        h(
          'div',
          { className: 'dtp-title' },
          h('span', { className: 'dtp-title-dot' + (active ? ' active' : '') }),
          h('span', null, t('header.title'))
        ),
        h(
          'div',
          { className: 'dtp-header-right' },
          h(
            'button',
            {
              type: 'button',
              className: 'dtp-update',
              onClick: handleUpdate,
              disabled: updateState === 'sending',
              'aria-label': t('update.hint'),
              title: t('update.hint'),
            },
            updateState === 'sending'
              ? t('update.sending')
              : updateState === 'ok'
                ? t('update.done')
                : updateState === 'fail'
                  ? t('update.failed')
                  : t('update.button')
          ),
          progress
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'dtp-copy',
                  onClick: handleCopy,
                  'aria-label': t('copy.button'),
                  title: t('copy.button'),
                },
                copyState === 'ok' ? t('copy.done') : copyState === 'fail' ? t('copy.failed') : t('copy.button')
              )
            : null,
          progress
            ? h(
                'span',
                {
                  className: 'dtp-badge ' + (progress.status === 'completed' ? 'dtp-badge-completed' : 'dtp-badge-active'),
                  role: 'status',
                },
                progress.status === 'completed' ? t('status.completed') : t('status.active')
              )
            : null
        )
      )

      if (!progress) {
        return h(
          'div',
          { className: 'dtp-root', 'data-test-progress-root': 'empty' },
          header,
          h(
            'div',
            { className: 'dtp-empty' },
            h('div', { className: 'dtp-empty-icon' }, h(TargetIcon, { size: 26 })),
            h('div', { className: 'dtp-empty-title' }, t('empty.title')),
            h('div', { className: 'dtp-empty-text' }, t('empty.text'))
          )
        )
      }

      const steps = Array.isArray(progress.steps) ? progress.steps : []
      const findings = Array.isArray(progress.findings) ? progress.findings : []
      const notes = Array.isArray(progress.notes) ? progress.notes : []
      const done = steps.filter(function (step) {
        return step.status === 'completed' || step.status === 'skipped'
      }).length
      const total = steps.length
      const percent = progress.status === 'completed' ? 100 : total > 0 ? Math.round((done / total) * 100) : 0
      const current =
        steps.find(function (step) {
          return step.id === progress.currentStepId
        }) ||
        steps.find(function (step) {
          return step.status === 'in_progress'
        }) ||
        null
      const targetCard = h(
        'div',
        { className: 'dtp-target-card' },
        h(
          'div',
          { className: 'dtp-target-row' },
          h('span', { className: 'dtp-target-icon' }, h(TargetIcon, { size: 15 })),
          h('span', { className: 'dtp-target-name', title: progress.target || '' }, progress.target || t('target.unnamed'))
        ),
        progress.objective ? h('div', { className: 'dtp-objective' }, progress.objective) : null,
        h(
          'div',
          { className: 'dtp-meta' },
          h('span', null, t('meta.started', { time: formatTime(progress.startedAt, tag) })),
          h(Elapsed, { startedAt: progress.startedAt, completedAt: progress.completedAt, active: active, t: t }),
          progress.updatedAt ? h('span', null, t('meta.updated', { time: formatTime(progress.updatedAt, tag) })) : null
        )
      )

      const progressBlock = h(
        'div',
        { className: 'dtp-progress-block' },
        h(
          'div',
          { className: 'dtp-progress-head' },
          h('span', { className: 'dtp-progress-label' }, t('progress.label')),
          h('span', { className: 'dtp-progress-count' }, t('progress.count', { done: done, total: total, percent: percent }))
        ),
        h(
          'div',
          {
            className: 'dtp-bar',
            role: 'progressbar',
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': percent,
            'aria-label': t('progress.label'),
          },
          h('div', {
            className: 'dtp-bar-fill' + (progress.status === 'completed' ? ' dtp-bar-fill-done' : ''),
            style: { width: percent + '%' },
          })
        ),
        total === 0 ? h('div', { className: 'dtp-hint' }, t('progress.hint')) : null
      )

      const currentBox =
        current && active
          ? h(
              'div',
              { className: 'dtp-current', 'aria-live': 'polite' },
              h('div', { className: 'dtp-current-label' }, h('span', { className: 'dtp-pulse-dot' }), t('current.label')),
              h('div', { className: 'dtp-current-title' }, current.title),
              current.note ? h('div', { className: 'dtp-current-note' }, current.note) : null
            )
          : null

      const staleBox =
        active && running === false
          ? h(
              'div',
              { className: 'dtp-stale', role: 'note' },
              t('stale.hint', { time: formatTime(progress.updatedAt, tag) })
            )
          : null

      const summaryBox =
        progress.summary && progress.status === 'completed'
          ? h(
              'div',
              { className: 'dtp-summary' },
              h('div', { className: 'dtp-summary-label' }, t('summary.label')),
              h('div', { className: 'dtp-summary-text' }, progress.summary)
            )
          : null

      const previousBox =
        progress.previous && progress.previous.summary
          ? h(
              'div',
              { className: 'dtp-previous' },
              h('div', { className: 'dtp-previous-label' }, t('previous.label')),
              h('div', { className: 'dtp-previous-text' }, progress.previous.summary)
            )
          : null

      const stepsSection = h(
        'div',
        { className: 'dtp-section' },
        h(
          'div',
          { className: 'dtp-section-head' },
          h('div', { className: 'dtp-section-title' }, h(ListIcon, { size: 14 }), h('span', null, t('steps.label'))),
          h('span', { className: 'dtp-count' }, total)
        ),
        total === 0
          ? h('div', { className: 'dtp-empty-inline' }, t('steps.empty'))
          : h(
              'div',
              { className: 'dtp-steps' },
              steps.map(function (step) {
                return h(
                  'div',
                  {
                    key: step.id,
                    className:
                      'dtp-step' +
                      (step.status === 'in_progress' ? ' dtp-step-active' : '') +
                      (step.status === 'completed' ? ' dtp-step-done' : ''),
                  },
                  h(StepIcon, { status: step.status }),
                  h(
                    'div',
                    { className: 'dtp-step-body' },
                    h(
                      'div',
                      { className: 'dtp-step-title-row' },
                      h('span', { className: 'dtp-step-title' }, step.title),
                      h(
                        'span',
                        { className: 'dtp-pill dtp-pill-' + (STEP_TONES[step.status] || 'pending') },
                        t('step.' + step.status)
                      )
                    ),
                    step.note ? h('div', { className: 'dtp-step-note' }, step.note) : null
                  )
                )
              })
            )
      )

      const findingsSection = h(
        'div',
        { className: 'dtp-section' },
        h(
          'div',
          { className: 'dtp-section-head' },
          h('div', { className: 'dtp-section-title' }, h(FlagIcon, { size: 14 }), h('span', null, t('findings.label'))),
          h('span', { className: 'dtp-count' + (findings.length > 0 ? ' dtp-count-accent' : '') }, findings.length)
        ),
        findings.length === 0
          ? h('div', { className: 'dtp-empty-inline' }, t('findings.empty'))
          : h(
              'div',
              { className: 'dtp-findings' },
              findings
                .slice()
                .reverse()
                .map(function (finding) {
                  return h(
                    'div',
                    { key: finding.id, className: 'dtp-finding' },
                    h(
                      'div',
                      { className: 'dtp-finding-head' },
                      h(
                        'span',
                        {
                          className: 'dtp-pill dtp-pill-' + (SEVERITY_TONES[finding.severity] || 'info'),
                        },
                        t('severity.' + (SEVERITY_TONES[finding.severity] ? finding.severity : 'info'))
                      ),
                      h('span', { className: 'dtp-finding-title' }, finding.title),
                      finding.at ? h('span', { className: 'dtp-finding-time' }, formatTime(finding.at, tag)) : null
                    ),
                    finding.location ? h('div', { className: 'dtp-finding-location' }, finding.location) : null,
                    finding.detail ? h('div', { className: 'dtp-finding-detail' }, finding.detail) : null,
                    finding.evidence ? h('pre', { className: 'dtp-evidence' }, finding.evidence) : null
                  )
                })
            )
      )

      const notesSection =
        notes.length > 0
          ? h(
              'div',
              { className: 'dtp-section' },
              h(
                'div',
                { className: 'dtp-section-head' },
                h('div', { className: 'dtp-section-title' }, h(NoteIcon, { size: 14 }), h('span', null, t('notes.label'))),
                h('span', { className: 'dtp-count' }, notes.length)
              ),
              h(
                'div',
                { className: 'dtp-notes' },
                notes
                  .slice()
                  .reverse()
                  .map(function (note) {
                    return h(
                      'div',
                      { key: note.id, className: 'dtp-note' },
                      h('span', { className: 'dtp-note-time' }, formatTime(note.at, tag)),
                      h('span', { className: 'dtp-note-text' }, note.text)
                    )
                  })
              )
            )
          : null

      const footer = h(
        'div',
        { className: 'dtp-footer' },
        h('span', { className: 'dtp-sync-dot' + (active ? ' dtp-sync-dot-active' : '') }),
        h('span', null, active ? t('footer.live') : t('footer.synced'))
      )

      return h(
        'div',
        { className: 'dtp-root', 'data-test-progress-root': 'panel' },
        header,
        staleBox,
        targetCard,
        progressBlock,
        currentBox,
        summaryBox,
        previousBox,
        stepsSection,
        findingsSection,
        notesSection,
        footer
      )
    }

    function apply(ctx) {
      ensureStyle()
      ctx.inject(['betterSidebar', 'sessions', 'locale'], function (injected) {
        const sidebar = injected.get('betterSidebar')
        const sessions = injected.get('sessions')
        if (!sidebar || !sessions) return undefined
        const locale = (function () {
          try {
            return injected.get('locale') || null
          } catch (error) {
            return null
          }
        })()
        const t = makeT(locale)
        try {
          if (locale && typeof locale.register === 'function') {
            ctx.effect(function () {
              return locale.register(I18N_NS, DICTS)
            }, 'dsh-test-progress: dictionaries')
          }
        } catch (error) {
          // dictionary registration is best-effort; built-in zh fallback still works
        }

        const disposeTab = sidebar.registerTab({
          id: TAB_TYPE,
          title: function () {
            return t('tab.title')
          },
          description: function () {
            return t('tab.description')
          },
          icon: function (size) {
            return h(TabIcon, { size: size || 14 })
          },
          order: 20,
          component: TestProgressPanel,
          badge: function (_ctx, scope) {
            const sid = scope && scope.sessionId
            if (!sid) return null
            const progress = readProgress(injected, sid)
            if (!progress || !progress.runId) return null
            const steps = Array.isArray(progress.steps) ? progress.steps : []
            const done = steps.filter(function (s) {
              return s.status === 'completed' || s.status === 'skipped'
            }).length
            if (progress.status === 'active') return done + '/' + steps.length
            if (progress.status === 'completed' && !seenRuns.has(progress.runId)) return '✓'
            return null
          },
        })

        // HMR 换掉模块后，已打开的原生侧栏标签仍挂着旧组件（better-sidebar 的
        // NativeTabBody 只在记录变更等时机重渲染，而它重渲染时才重新读取
        // descriptor.component）。这里对每个已打开的「任务进度」原生标签做一次
        // 无副作用的 updateTab，触发记录通知 → NativeTabBody 重渲染 → 换用新组件。
        const refreshOpenTabBodies = function () {
          if (typeof sidebar.updateTab !== 'function') return
          let rows = []
          try {
            const right = typeof ctx.get === 'function' ? ctx.get('sidebarRight') : null
            const inventory = right && right.openTabs
            if (inventory && typeof inventory.getSnapshot === 'function') {
              rows = inventory.getSnapshot() || []
            }
          } catch (error) {
            rows = []
          }
          for (const row of rows) {
            if (!row || row.kind !== TAB_TYPE) continue
            try {
              sidebar.updateTab(row.tabId, { title: t('tab.title') }, row.sessionId)
            } catch (error) {
              // ignore
            }
          }
        }
        refreshOpenTabBodies()

        const lastOpened = new Map()
        let disposed = false
        let faceSid = null
        let offFace = null
        let bindingFace = false

        const unbindFace = function () {
          if (typeof offFace === 'function') {
            try {
              offFace()
            } catch (error) {
              // ignore
            }
          }
          offFace = null
          faceSid = null
        }

        const bindFace = function (sid) {
          if (!sid || bindingFace) return
          if (faceSid === sid && offFace) return
          if (faceSid !== sid) unbindFace()
          bindingFace = true
          try {
            const face = faceOf(injected, sid)
            if (face && typeof face.subscribe === 'function') {
              faceSid = sid
              offFace = face.subscribe(check)
            }
          } catch (error) {
            // binding may not be ready yet; retried on the next check
          } finally {
            bindingFace = false
          }
        }

        const check = function () {
          if (disposed) return
          let sid
          try {
            const snap = sidebar.getSnapshot()
            sid = snap && snap.sessionId
          } catch (error) {
            return
          }
          if (!sid) return
          bindFace(sid)
          const progress = readProgress(injected, sid)
          if (!progress || !progress.runId || progress.status !== 'active') return
          if (lastOpened.get(sid) === progress.runId) return
          lastOpened.set(sid, progress.runId)
          try {
            sidebar.openTab({ type: TAB_TYPE, id: TAB_TYPE, title: t('tab.title'), reveal: true }, { sessionId: sid })
          } catch (error) {
            if (typeof console !== 'undefined' && console.warn) {
              console.warn('[dsh-test-progress] 自动打开面板失败', error)
            }
          }
        }

        let offList = null
        let offState = null
        try {
          if (sessions.list && typeof sessions.list.subscribe === 'function') {
            offList = sessions.list.subscribe(check)
          }
        } catch (error) {
          // ignore subscription failure
        }
        try {
          if (typeof sidebar.subscribeState === 'function') {
            offState = sidebar.subscribeState(check)
          }
        } catch (error) {
          // ignore subscription failure
        }
        check()

        return function () {
          disposed = true
          if (typeof offList === 'function') {
            try {
              offList()
            } catch (error) {
              // ignore
            }
          }
          if (typeof offState === 'function') {
            try {
              offState()
            } catch (error) {
              // ignore
            }
          }
          unbindFace()
          try {
            disposeTab()
          } catch (error) {
            // ignore
          }
        }
      })
    }

    return { name: 'dsh-test-progress-client', apply }
  },
})
