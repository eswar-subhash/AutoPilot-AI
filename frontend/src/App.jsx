import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import Sidebar from './components/Sidebar'
import Navbar from './components/Navbar'
import TaskCard from './components/TaskCard'
import TimelineView from './components/TimelineView'
import ProcessingOverlay from './components/ProcessingOverlay'
import ToastStack from './components/ToastStack'
import AgentFlow from './components/AgentFlow'
import InsightsPanel from './components/InsightsPanel'
import AuditTrailPanel from './components/AuditTrailPanel'
import WorkflowHealthPanel from './components/WorkflowHealthPanel'
import LoginPage from './pages/LoginPage'
import {
  assignTask as assignTaskRequest,
  deleteTask as deleteTaskRequest,
  dispatchTasks as dispatchTasksRequest,
  extractTasks as extractTasksRequest,
  getLogs as getLogsRequest,
  getTasks as getTasksRequest,
  uploadMedia,
} from './api/client'
import {
  CalendarIcon,
  CheckCircleIcon,
  PlayIcon,
  SlackIcon,
  SparklesIcon,
  TicketIcon,
  UploadIcon,
} from './components/Icons'

const DEFAULT_USER = { name: 'Workspace User', email: 'team@autopilot.ai' }
const PROCESSING_STEPS = ['Understanding conversation...', 'Extracting tasks...', 'Assigning priorities...', 'Building workflow...']
const SAMPLE_TRANSCRIPT = `Priya will finalize the investor update by tomorrow morning.
Arjun should prepare the onboarding workflow for new hires by Friday.
Nina needs to sync with design and create the launch checklist before Wednesday.
Rahul must schedule the customer advisory call and share the agenda today.`
const PANELS = {
  integrations: { title: 'Integrations', description: 'Connected tools for task dispatch' },
  settings: { title: 'Settings', description: 'Workspace controls, model preferences, and operational configuration.' },
}

const safeArray = (value) => (Array.isArray(value) ? value : [])
const normalizeTask = (task) => ({ ...task, status: task?.status === 'Done' ? 'Completed' : task?.status || 'Pending' })
const isMissingValue = (value) => !value || ['unknown', 'tbd', 'unassigned', 'none'].includes(String(value).trim().toLowerCase())
const readStoredUser = () => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem('user') || 'null')
    return { name: parsed?.name || DEFAULT_USER.name, email: parsed?.email || DEFAULT_USER.email }
  } catch {
    return DEFAULT_USER
  }
}
const getUrgencyScore = (deadline) => {
  const value = String(deadline || '').toLowerCase()
  if (value.includes('today') || value.includes('24 hour') || value.includes('tomorrow morning')) return 3
  if (value.includes('tomorrow') || value.includes('urgent') || value.includes('asap')) return 2
  if (value.includes('friday') || value.includes('monday') || value.includes('wednesday')) return 1
  return 0
}

function SafeFallbackUI({ title, message }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#020617', color: '#f8fafc' }}>
      <div style={{ width: '100%', maxWidth: 720, padding: 32, borderRadius: 24, background: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(148, 163, 184, 0.18)' }}>
        <p style={{ margin: 0, color: '#7dd3fc', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: 12 }}>Safe Fallback UI</p>
        <h1 style={{ margin: '12px 0 8px', fontSize: 32 }}>{title}</h1>
        <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.7 }}>{message}</p>
      </div>
    </div>
  )
}

function App() {
  const [meetingText, setMeetingText] = useState('')
  const [tasks, setTasks] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [videoLoading, setVideoLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [expandedTask, setExpandedTask] = useState(null)
  const [transcript, setTranscript] = useState('')
  const [activePage, setActivePage] = useState('dashboard')
  const [taskView, setTaskView] = useState('list')
  const [processingStep, setProcessingStep] = useState(0)
  const [toasts, setToasts] = useState([])
  const [assigningTaskId, setAssigningTaskId] = useState(null)
  const [dispatchingAll, setDispatchingAll] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(window.localStorage.getItem('token')))
  const [currentUser, setCurrentUser] = useState(() => readStoredUser())
  const toastIdRef = useRef(1)
  const previousUnassignedRef = useRef(0)

  const pushToast = (title, message, tone = 'success') => {
    const id = toastIdRef.current++
    setToasts((current) => [...current, { id, title, message, tone }])
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3200)
  }

  const fetchTasks = async () => {
    const result = await getTasksRequest()
    if (result.success) setTasks(safeArray(result.data?.tasks || result.raw?.tasks || result.data).map(normalizeTask))
    else console.error('[App] fetchTasks failed', result.message)
  }

  const fetchLogs = async () => {
    const result = await getLogsRequest()
    if (result.success) setLogs(safeArray(result.data?.logs || result.raw?.logs || result.data))
    else console.error('[App] fetchLogs failed', result.message)
  }

  useEffect(() => {
    try {
      window.history.replaceState({}, '', isAuthenticated ? '/app' : '/login')
    } catch (error) {
      console.error('[App] history replace failed', error)
    }
    if (isAuthenticated) {
      fetchTasks()
      fetchLogs()
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!loading && !videoLoading) {
      setProcessingStep(0)
      return undefined
    }
    const interval = window.setInterval(() => setProcessingStep((current) => (current + 1) % PROCESSING_STEPS.length), 1100)
    return () => window.clearInterval(interval)
  }, [loading, videoLoading])

  const processMeeting = async (textToProcess = null) => {
    const textInput = (textToProcess || meetingText || '').trim()
    if (!textInput) {
      setError('Please enter a meeting transcript to process.')
      pushToast('Unable to extract', 'Please enter a conversation transcript first.', 'info')
      return
    }
    setLoading(true)
    setError('')
    setSuccess('')
    setTranscript('')
    try {
      const result = await extractTasksRequest(textInput)
      if (!result.success) {
        setError(result.message || 'Something went wrong. Please try again.')
        pushToast('Extraction failed', result.message || 'Something went wrong. Please try again.', 'info')
        return
      }
      const extractedTasks = safeArray(result.data?.tasks || result.raw?.tasks || result.data).map(normalizeTask)
      setTasks(extractedTasks)
      setTranscript(result.data?.transcript || result.raw?.transcript || textInput)
      setSuccess(result.message || 'Tasks extracted successfully.')
      setMeetingText(textInput)
      setActivePage('dashboard')
      await fetchLogs()
      pushToast('Tasks extracted', result.message || `${extractedTasks.length} tasks are ready for review.`)
    } catch (error) {
      console.error('[App] processMeeting failed', error)
      setError(`Failed to process meeting: ${error.message}`)
      pushToast('Extraction failed', 'Something went wrong. Please try again.', 'info')
    } finally {
      setLoading(false)
    }
  }

  const loadSampleWorkspace = async () => {
    setError('')
    setMeetingText(SAMPLE_TRANSCRIPT)
    setActivePage('dashboard')
    await processMeeting(SAMPLE_TRANSCRIPT)
  }

  const updateTaskOwner = (taskId, newOwner) => {
    setTasks((current) => current.map((item) => (item?.id === taskId ? { ...item, owner: newOwner || '' } : item)))
  }

  const assignTask = async (taskId) => {
    const task = safeArray(tasks).find((item) => item?.id === taskId)
    if (!task) return
    if (!task.owner) {
      pushToast('Owner required', 'Select an owner before assigning this task.', 'info')
      return
    }
    setAssigningTaskId(taskId)
    try {
      const result = await assignTaskRequest(taskId, task.owner)
      if (!result.success) {
        setError(result.message || 'Something went wrong. Please try again.')
        pushToast('Assignment failed', result.message || 'Something went wrong. Please try again.', 'info')
        return
      }
      const updatedTask = normalizeTask(result.data || result.raw?.task)
      setTasks((current) => current.map((item) => (item?.id === taskId ? updatedTask : item)))
      setSuccess(result.message || `Task assigned to ${task.owner}`)
      pushToast('Task assigned', `Task assigned to ${updatedTask.owner}`)
      await fetchLogs()
    } finally {
      setAssigningTaskId(null)
    }
  }

  const pushToTool = (taskId, actionType) => {
    const task = safeArray(tasks).find((item) => item?.id === taskId)
    if (!task?.owner) {
      pushToast('Owner required', 'Assign an owner before pushing this task to connected tools.', 'info')
      return
    }
    const actionMap = {
      slack: { title: 'Slack dispatch', message: `Slack notification prepared for ${task.owner}.` },
      jira: { title: 'Jira dispatch', message: `Jira ticket prepared for ${task.owner}.` },
      calendar: { title: 'Calendar dispatch', message: `Calendar event prepared for ${task.owner}.` },
    }
    const action = actionMap[actionType]
    if (!action) return
    pushToast(action.title, action.message)
    setSuccess(action.message)
  }

  const dispatchAllTasks = async () => {
    const availableTasks = safeArray(tasks).filter((task) => task?.status !== 'Completed')
    if (availableTasks.length === 0) {
      pushToast('All caught up', 'There are no tasks ready for dispatch right now.', 'info')
      return
    }
    if (availableTasks.some((task) => task?.is_unassigned)) {
      pushToast('Unassigned task detected', 'Assign owners before dispatching tasks to connected tools.', 'info')
      return
    }
    const confirmed = window.confirm('Tasks will be assigned to respective owners and pushed to connected tools')
    if (!confirmed) return
    setDispatchingAll(true)
    try {
      const result = await dispatchTasksRequest()
      if (!result.success) {
        setError(result.message || 'Something went wrong. Please try again.')
        pushToast('Dispatch failed', result.message || 'Something went wrong. Please try again.', 'info')
        return
      }
      const dispatchedTasks = safeArray(result.data?.tasks || result.raw?.tasks || result.data).map(normalizeTask)
      if (dispatchedTasks.length > 0) setTasks(dispatchedTasks)
      else setTasks((current) => current.map((task) => ({ ...task, status: task.status === 'Completed' ? task.status : 'Assigned' })))
      setSuccess(result.message || 'Tasks dispatched to connected tools')
      pushToast('Dispatch complete', 'Tasks dispatched to connected tools')
      await fetchLogs()
    } finally {
      setDispatchingAll(false)
    }
  }

  const deleteTask = async (taskId) => {
    const result = await deleteTaskRequest(taskId)
    if (!result.success) {
      setError(result.message || 'Something went wrong. Please try again.')
      pushToast('Delete failed', result.message || 'Something went wrong. Please try again.', 'info')
      return
    }
    setTasks((current) => current.filter((task) => task?.id !== taskId))
    pushToast('Task removed', result.message || 'The task was deleted from the workspace.')
  }

  const uploadVideo = async (event) => {
    const file = event?.target?.files?.[0]
    if (!file) return
    if (file.size > 500 * 1024 * 1024) {
      setError('File size exceeds the 500MB limit.')
      pushToast('Upload failed', 'Please upload a file smaller than 500MB.', 'info')
      return
    }
    setVideoLoading(true)
    setError('')
    setSuccess('')
    try {
      const result = await uploadMedia(file)

      if (!result.success) {
        setError(result.message || 'Something went wrong. Please try again.')
        pushToast('Upload failed', result.message || 'Something went wrong. Please try again.', 'info')
        return
      }
      setTranscript(result.data?.transcript || result.raw?.transcript || '')
      setTasks(safeArray(result.data?.tasks || result.raw?.tasks || result.data).map(normalizeTask))
      setSuccess(result.message || 'Video processed successfully.')
      await fetchLogs()
      pushToast('Video processed', result.message || 'Speech-to-workflow pipeline completed successfully.')
    } catch (error) {
      console.error('[App] uploadVideo failed', error)
      setError(`Failed to upload video: ${error.message}`)
      pushToast('Upload failed', 'Something went wrong. Please try again.', 'info')
    } finally {
      setVideoLoading(false)
      if (event?.target) event.target.value = ''
    }
  }

  const handleLoginSuccess = () => {
    setCurrentUser(readStoredUser())
    setIsAuthenticated(true)
    pushToast('Welcome back', 'AutoPilot AI is ready to orchestrate across your workspace.')
  }

  const handleLogout = () => {
    window.localStorage.removeItem('token')
    window.localStorage.removeItem('user')
    setIsAuthenticated(false)
    setCurrentUser(DEFAULT_USER)
  }

  const taskStats = useMemo(() => {
    const safeTasksList = safeArray(tasks)
    const completed = safeTasksList.filter((task) => task?.status === 'Completed').length
    const inProgress = safeTasksList.filter((task) => task?.status === 'In Progress').length
    const pending = safeTasksList.filter((task) => task?.status === 'Pending').length
    const assigned = safeTasksList.filter((task) => task?.status === 'Assigned').length
    const highPriority = safeTasksList.filter((task) => task?.priority === 'High').length
    const overdue = safeTasksList.filter((task) => task?.is_overdue).length
    const unassigned = safeTasksList.filter((task) => task?.is_unassigned).length
    return {
      total: safeTasksList.length,
      completed,
      inProgress,
      pending,
      assigned,
      highPriority,
      overdue,
      unassigned,
      readiness: safeTasksList.length
        ? Math.max(
            0,
            Math.round(
              ((assigned + completed + inProgress) / safeTasksList.length) * 100 -
                (overdue * 10 + unassigned * 12),
            ),
          )
        : 0,
      completionRate: safeTasksList.length ? Math.round(((completed + assigned) / safeTasksList.length) * 100) : 0,
    }
  }, [tasks])

  const insights = useMemo(() => {
    const safeTasksList = safeArray(tasks)
    const missingOwners = safeTasksList.filter((task) => isMissingValue(task?.owner)).length
    const missingDeadlines = safeTasksList.filter((task) => isMissingValue(task?.deadline)).length
    const dueSoon = safeTasksList.filter((task) => getUrgencyScore(task?.deadline) >= 2).length
    const overdueTasks = safeTasksList.filter((task) => task?.is_overdue).length
    const assignedOwners = safeTasksList.filter((task) => !isMissingValue(task?.owner))
    const uniqueOwners = new Set(assignedOwners.map((task) => task.owner)).size
    return [
      { title: 'Unassigned tasks', value: missingOwners === 0 ? 'All tasks assigned' : `${missingOwners} tasks need owners`, detail: `${missingDeadlines} tasks still need explicit deadlines.`, tone: missingOwners || missingDeadlines ? 'warning' : 'success' },
      { title: 'Overdue tasks', value: overdueTasks === 0 ? 'No overdue tasks' : `${overdueTasks} tasks due today`, detail: `${dueSoon} tasks require attention within 24 hours.`, tone: overdueTasks ? 'danger' : 'info' },
      { title: 'Workload distribution', value: uniqueOwners === 0 ? 'No assignments yet' : `${Math.round(assignedOwners.length / uniqueOwners)} tasks per owner`, detail: `${uniqueOwners} owners currently hold assigned work.`, tone: 'info' },
      { title: 'Execution readiness', value: missingOwners === 0 ? 'High' : 'Needs Review', detail: `${taskStats.assigned} tasks already assigned for execution.`, tone: 'success' },
      { title: 'Recommended Action', value: `${taskStats.pending} pending assignments`, detail: taskStats.highPriority > 0 ? 'Dispatch urgent work to Jira, Slack, and Calendar to align teams quickly.' : 'Review ownership and push coordinated work into connected tools.', tone: 'info' },
      { title: 'AI suggestion', value: missingOwners > 0 ? 'Assign owner to proceed' : overdueTasks > 0 ? 'Reschedule or escalate' : taskStats.highPriority > 0 ? 'Recommend immediate dispatch' : 'Monitor workflow health', detail: 'AutoPilot AI continuously monitors workflows, detects issues, and guides teams toward completion.', tone: missingOwners || overdueTasks ? 'warning' : 'success' },
    ]
  }, [tasks, taskStats])

  const orderedTasks = useMemo(() => safeArray(tasks).slice().sort((a, b) => getUrgencyScore(b?.deadline) - getUrgencyScore(a?.deadline) || (a?.id || 0) - (b?.id || 0)), [tasks])
  const agentStatuses = useMemo(() => {
    if (loading || videoLoading) {
      return PROCESSING_STEPS.map((_, index) => {
        if (index < processingStep) return 'completed'
        if (index === processingStep) return 'running'
        return 'idle'
      })
    }
    return tasks.length > 0 ? PROCESSING_STEPS.map(() => 'completed') : PROCESSING_STEPS.map(() => 'idle')
  }, [loading, videoLoading, processingStep, tasks.length])

  useEffect(() => {
    if (taskStats.unassigned > previousUnassignedRef.current) {
      pushToast('Unassigned task detected', `${taskStats.unassigned} task${taskStats.unassigned === 1 ? '' : 's'} need an owner.`, 'info')
    }
    previousUnassignedRef.current = taskStats.unassigned
  }, [taskStats.unassigned])

  const renderTasksShell = () => (
    <section className="glass-panel tasks-shell">
      <div className="panel-heading">
        <div><p className="panel-eyebrow">Orchestration layer</p><h2>Tasks prepared for delegation and tool dispatch</h2></div>
        <div className="panel-actions">
          <div className="view-toggle">
            <button className={taskView === 'list' ? 'toggle-active' : ''} onClick={() => setTaskView('list')}>List</button>
            <button className={taskView === 'timeline' ? 'toggle-active' : ''} onClick={() => setTaskView('timeline')}>Timeline</button>
          </div>
          <button className="primary-button" onClick={dispatchAllTasks} disabled={dispatchingAll || loading || videoLoading || taskStats.unassigned > 0}><CheckCircleIcon /><span>{dispatchingAll ? 'Dispatching...' : 'Dispatch Tasks'}</span></button>
        </div>
      </div>
      <p className="dispatch-helper">Push assigned tasks to Slack, Jira, and Calendar.</p>
      {taskStats.unassigned > 0 && <p className="alert-inline">Resolve unassigned tasks before dispatching workflow actions.</p>}

      {taskView === 'list' ? (
        <div className="task-list">
          {orderedTasks.length > 0 ? orderedTasks.map((task) => (
            <TaskCard key={task.id} task={task} expanded={expandedTask === task.id} onToggle={() => setExpandedTask((current) => (current === task.id ? null : task.id))} onAssign={() => assignTask(task.id)} onOwnerChange={updateTaskOwner} onSlack={() => pushToTool(task.id, 'slack')} onJira={() => pushToTool(task.id, 'jira')} onCalendar={() => pushToTool(task.id, 'calendar')} onDelete={() => deleteTask(task.id)} isAssigning={assigningTaskId === task.id} isBusy={loading || videoLoading || dispatchingAll || assigningTaskId === task.id} />
          )) : <div className="empty-state"><SparklesIcon /><h3>No workflows yet</h3><p>Run extraction or load the sample workflow to populate the workspace.</p></div>}
        </div>
      ) : (
        <TimelineView tasks={orderedTasks} />
      )}
    </section>
  )

  const renderDashboardPage = () => (
    <>
      <section className="hero-strip">
        <div className="hero-copy">
          <div className="eyebrow"><SparklesIcon /><span>Workflow orchestration platform</span></div>
          <h1>Turn conversations into accountable, assigned work - instantly.</h1>
          <p>AutoPilot AI extracts tasks, assigns ownership, prioritizes work, and dispatches it across your tools.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => processMeeting()} disabled={loading || videoLoading}><PlayIcon /><span>{loading ? 'Extracting...' : 'Extract Tasks'}</span></button>
            <button className="secondary-button" onClick={loadSampleWorkspace} disabled={loading || videoLoading}><SparklesIcon /><span>Preview Workspace</span></button>
          </div>
          <p className="hero-trust">Built for managers, team leads, and operations teams.</p>
          <p className="hero-note">AutoPilot AI orchestrates execution across teams and tools - it does not execute tasks directly.</p>
          <p className="hero-note hero-note-secondary">AutoPilot AI continuously monitors workflows, detects issues, and guides teams toward completion.</p>
        </div>
        <div className="hero-metrics">
          <div className="metric-card"><span className="metric-label">Tasks</span><strong>{taskStats.total}</strong><small>Structured from conversation</small></div>
          <div className="metric-card"><span className="metric-label">Assigned</span><strong>{taskStats.assigned}</strong><small>Ready for team execution</small></div>
          <div className="metric-card"><span className="metric-label">Completion</span><strong>{taskStats.completionRate}%</strong><small>Operational progress</small></div>
        </div>
      </section>

      <section className="workspace-grid">
        <div className="workspace-column">
          <div className="glass-panel transcript-panel">
            <div className="panel-heading">
              <div><p className="panel-eyebrow">Input</p><h2>Transcript or meeting recording</h2></div>
              <button className="ghost-button" onClick={loadSampleWorkspace} disabled={loading || videoLoading}>Load Example Workflow</button>
            </div>
            <textarea className="transcript-input" value={meetingText} onChange={(event) => setMeetingText(event.target.value)} placeholder="Paste transcript here. AutoPilot AI will identify owners, deadlines, priorities, and execution pathways." />
            <div className="input-toolbar">
              <button className="primary-button" onClick={() => processMeeting()} disabled={loading || videoLoading}><PlayIcon /><span>{loading ? 'Analyzing...' : 'Extract Tasks'}</span></button>
              <label className="upload-button"><UploadIcon /><span>{videoLoading ? 'Processing video...' : 'Upload Video / Audio'}</span><input type="file" accept="video/*,audio/*" onChange={uploadVideo} hidden disabled={loading || videoLoading} /></label>
            </div>
            <div className="tip-grid">
              <div className="tip-card"><strong>Best input pattern</strong><p>Use clear owner + action + deadline phrases to get stronger workflow output.</p></div>
              <div className="tip-card"><strong>Quick Start</strong><p>Load an example workflow to preview task orchestration, ownership, and dispatch patterns.</p></div>
            </div>
          </div>
          <AgentFlow statuses={agentStatuses} />
        </div>

        <div className="workspace-column">
          <InsightsPanel insights={safeArray(insights)} />
          <WorkflowHealthPanel stats={{ total: taskStats.total, assigned: taskStats.assigned, pending: taskStats.pending, overdue: taskStats.overdue, readiness: taskStats.readiness }} />
          <div className="glass-panel transcript-preview">
            <div className="panel-heading">
              <div><p className="panel-eyebrow">Transcript intelligence</p><h2>AI context window</h2></div>
              <button className="ghost-button" onClick={() => { if (!transcript || !navigator?.clipboard) return; navigator.clipboard.writeText(transcript); pushToast('Copied', 'Transcript copied to clipboard.') }}>Copy</button>
            </div>
            <p>{transcript || 'Processed transcript will appear here so teams can connect source conversations to structured workflow orchestration.'}</p>
          </div>
        </div>
      </section>
    </>
  )

  const renderTasksPage = () => (
    <>
      <WorkflowHealthPanel stats={{ total: taskStats.total, assigned: taskStats.assigned, pending: taskStats.pending, overdue: taskStats.overdue, readiness: taskStats.readiness }} />
      {renderTasksShell()}
    </>
  )

  const renderWorkflowsPage = () => (
    <section className="workflow-monitor-grid">
      <div className="workspace-column">
        <AgentFlow statuses={agentStatuses} />
        <WorkflowHealthPanel stats={{ total: taskStats.total, assigned: taskStats.assigned, pending: taskStats.pending, overdue: taskStats.overdue, readiness: taskStats.readiness }} />
      </div>
      <div className="workspace-column">
        <AuditTrailPanel logs={logs} />
      </div>
    </section>
  )

  const renderAuxiliaryPanel = (key) => {
    const panel = PANELS[key]
    if (!panel) return <section className="glass-panel auxiliary-panel"><div className="empty-state"><h3>Unknown panel</h3><p>The selected navigation target does not have content yet.</p></div></section>
    const cards = key === 'integrations'
      ? [
          { title: 'Slack handoff', copy: 'Notify teams instantly when ownership is assigned.', icon: <SlackIcon /> },
          { title: 'Jira sync', copy: 'Turn prioritized tasks into trackable delivery tickets.', icon: <TicketIcon /> },
          { title: 'Calendar scheduling', copy: 'Coordinate deadlines and planning checkpoints across teams.', icon: <CalendarIcon /> },
        ]
      : [
          { title: 'Workspace token', copy: 'Simple auth is active with local token storage and guarded dashboard entry.', icon: <CheckCircleIcon /> },
          { title: 'Preview Workspace', copy: 'A structured sample workflow lets teams explore the platform immediately.', icon: <SparklesIcon /> },
          { title: 'Processing UX', copy: 'Animated agent steps reinforce strong AI perception during extraction.', icon: <PlayIcon /> },
        ]
    return (
      <section className="glass-panel auxiliary-panel">
        <div className="panel-heading"><div><p className="panel-eyebrow">{panel.title}</p><h2>{panel.description}</h2></div></div>
        {key === 'integrations' && <p className="integration-note">AutoPilot AI does not execute work - it coordinates teams and tools.</p>}
        <div className="integration-grid">
          {cards.map((card) => <article key={card.title} className="integration-card"><div className="integration-icon">{card.icon}</div><h3>{card.title}</h3><p>{card.copy}</p></article>)}
        </div>
      </section>
    )
  }

  if (!isAuthenticated) return <div style={{ minHeight: '100vh', width: '100%', background: '#020617' }}><LoginPage onLogin={handleLoginSuccess} /></div>

  try {
    return (
      <div className="app-shell" style={{ minHeight: '100vh', width: '100%', background: '#020617' }}>
        <Sidebar activeNav={activePage || 'dashboard'} onNavChange={setActivePage} />
        <div className="main-stage">
          <Navbar user={currentUser || DEFAULT_USER} notificationsCount={taskStats.highPriority + taskStats.pending} onLogout={handleLogout} />
          <main className="dashboard-content" style={{ width: '100%', minHeight: 'calc(100vh - 80px)', padding: '28px', display: 'grid', gap: '24px' }}>
            {(error || success) && <div className={`banner ${error ? 'banner-error' : 'banner-success'}`}><span>{error || success}</span><button onClick={() => { setError(''); setSuccess('') }}>Dismiss</button></div>}
            {activePage === 'dashboard' && renderDashboardPage()}
            {activePage === 'tasks' && renderTasksPage()}
            {activePage === 'workflows' && renderWorkflowsPage()}
            {(activePage === 'integrations' || activePage === 'settings') && renderAuxiliaryPanel(activePage)}
            {!['dashboard', 'tasks', 'workflows', 'integrations', 'settings'].includes(activePage) && renderAuxiliaryPanel(activePage)}
          </main>
        </div>
        {(loading || videoLoading) && <ProcessingOverlay steps={PROCESSING_STEPS} activeStep={processingStep} title={videoLoading ? 'Converting media into workflow...' : 'Analyzing conversation...'} />}
        <ToastStack toasts={safeArray(toasts)} />
      </div>
    )
  } catch (error) {
    console.error('[App] return render failed', error)
    return <SafeFallbackUI title="App failed to render" message="Open the browser console and check the last [App] log line." />
  }
}

export default App
