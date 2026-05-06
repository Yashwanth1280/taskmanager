import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['todo', 'in_progress', 'done'];
const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };
const STATUS_BADGE = { todo: 'badge-todo', in_progress: 'badge-inprogress', done: 'badge-done' };
const PRIORITY_BADGE = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high' };

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myRole, setMyRole] = useState('member');
  const [activeTab, setActiveTab] = useState('tasks');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', dueDate: '', priority: 'medium', assigneeId: '' });
  const [memberEmail, setMemberEmail] = useState('');
  const [error, setError] = useState('');
  const [editingTask, setEditingTask] = useState(null);

  const fetch = async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/tasks`)
      ]);
      setProject(projRes.data);
      setMyRole(projRes.data.myRole);
      setTasks(taskRes.data);
    } catch (e) {
      if (e.response?.status === 403) navigate('/projects');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [id]);

  const createTask = async e => {
    e.preventDefault(); setError('');
    try {
      await api.post(`/projects/${id}/tasks`, taskForm);
      setShowTaskForm(false);
      setTaskForm({ title: '', description: '', dueDate: '', priority: 'medium', assigneeId: '' });
      fetch();
    } catch (err) { setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Error'); }
  };

  const updateStatus = async (taskId, status) => {
    try {
      await api.put(`/projects/${id}/tasks/${taskId}`, { status });
      setTasks(ts => ts.map(t => t.id === taskId ? { ...t, status } : t));
    } catch (e) { console.error(e); }
  };

  const deleteTask = async taskId => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/projects/${id}/tasks/${taskId}`);
      setTasks(ts => ts.filter(t => t.id !== taskId));
    } catch (e) { console.error(e); }
  };

  const addMember = async e => {
    e.preventDefault(); setError('');
    try {
      await api.post(`/projects/${id}/members`, { email: memberEmail });
      setMemberEmail(''); setShowMemberForm(false);
      fetch();
    } catch (err) { setError(err.response?.data?.message || 'Error adding member'); }
  };

  const removeMember = async userId => {
    if (!confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      fetch();
    } catch (e) { console.error(e); }
  };

  const openEdit = task => {
    setEditingTask(task.id);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      dueDate: task.dueDate || '',
      priority: task.priority,
      assigneeId: task.assigneeId || ''
    });
    setError('');
  };

  const cancelEdit = () => {
    setEditingTask(null);
    setTaskForm({ title: '', description: '', dueDate: '', priority: 'medium', assigneeId: '' });
    setError('');
  };

  const saveEdit = async (e, taskId) => {
    e.preventDefault(); setError('');
    try {
      await api.put(`/projects/${id}/tasks/${taskId}`, taskForm);
      setEditingTask(null);
      setTaskForm({ title: '', description: '', dueDate: '', priority: 'medium', assigneeId: '' });
      fetch();
    } catch (err) { setError(err.response?.data?.message || 'Error saving task'); }
  };

  const isOverdue = task =>
    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  if (loading) return <div style={{ padding: 40, color: 'var(--text2)' }}>Loading...</div>;
  if (!project) return null;

  const groupedTasks = STATUSES.reduce((acc, s) => {
    acc[s] = tasks.filter(t => t.status === s);
    return acc;
  }, {});

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <Link to="/projects" style={{ fontSize: 13, color: 'var(--text3)' }}>← Projects</Link>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <div>
            <h2 style={{ fontSize: 28, fontWeight: 800 }}>{project.name}</h2>
            {project.description && <p style={{ color: 'var(--text2)', marginTop: 4 }}>{project.description}</p>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link to={`/projects/${id}/dashboard`}>
              <button className="btn-ghost">Dashboard</button>
            </Link>
            {myRole === 'admin' && (
              <button className="btn-primary" onClick={() => setShowTaskForm(true)}>+ Task</button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid var(--border)' }}>
        {['tasks', 'members'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '8px 16px', background: 'transparent', border: 'none',
            borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
            color: activeTab === tab ? 'var(--text)' : 'var(--text2)',
            fontWeight: activeTab === tab ? 500 : 400, cursor: 'pointer',
            textTransform: 'capitalize', fontSize: 14
          }}>{tab}</button>
        ))}
      </div>

      {/* Create Task Form */}
      {showTaskForm && myRole === 'admin' && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16, fontWeight: 700 }}>New Task</h3>
          <form onSubmit={createTask} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <input style={{ gridColumn: '1/-1' }} value={taskForm.title} onChange={e => setTaskForm(f=>({...f,title:e.target.value}))} placeholder="Task title" required />
            <textarea style={{ gridColumn: '1/-1' }} value={taskForm.description} onChange={e => setTaskForm(f=>({...f,description:e.target.value}))} placeholder="Description" rows={2} />
            <div>
              <label style={{ fontSize:12, color:'var(--text2)', display:'block', marginBottom:4 }}>Due Date</label>
              <input type="date" value={taskForm.dueDate} onChange={e => setTaskForm(f=>({...f,dueDate:e.target.value}))} />
            </div>
            <div>
              <label style={{ fontSize:12, color:'var(--text2)', display:'block', marginBottom:4 }}>Priority</label>
              <select value={taskForm.priority} onChange={e => setTaskForm(f=>({...f,priority:e.target.value}))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={{ fontSize:12, color:'var(--text2)', display:'block', marginBottom:4 }}>Assignee</label>
              <select value={taskForm.assigneeId} onChange={e => setTaskForm(f=>({...f,assigneeId:e.target.value}))}>
                <option value="">Unassigned</option>
                {project.members?.map(m => (
                  <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                ))}
              </select>
            </div>
            {error && <p className="error-msg" style={{ gridColumn: '1/-1' }}>{error}</p>}
            <div style={{ gridColumn: '1/-1', display: 'flex', gap: 8 }}>
              <button type="submit" className="btn-primary">Create Task</button>
              <button type="button" className="btn-ghost" onClick={() => setShowTaskForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Tasks Tab - Kanban */}
      {activeTab === 'tasks' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {STATUSES.map(status => (
            <div key={status}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:12 }}>
                <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABELS[status]}</span>
                <span style={{ fontSize:12, color:'var(--text3)' }}>{groupedTasks[status].length}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {groupedTasks[status].map(task => (
                  <div key={task.id} className="card" style={{
                    padding: 14, borderLeft: isOverdue(task) ? '3px solid var(--danger)' : '3px solid transparent'
                  }}>
                    {editingTask === task.id ? (
                      <form onSubmit={e => saveEdit(e, task.id)} style={{ display:'flex', flexDirection:'column', gap:8 }}>
                        <input value={taskForm.title} onChange={e => setTaskForm(f=>({...f,title:e.target.value}))} placeholder="Task title" required />
                        <textarea value={taskForm.description} onChange={e => setTaskForm(f=>({...f,description:e.target.value}))} placeholder="Description" rows={2} />
                        <input type="date" value={taskForm.dueDate} onChange={e => setTaskForm(f=>({...f,dueDate:e.target.value}))} />
                        <select value={taskForm.priority} onChange={e => setTaskForm(f=>({...f,priority:e.target.value}))}>
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                        <select value={taskForm.assigneeId} onChange={e => setTaskForm(f=>({...f,assigneeId:e.target.value}))}>
                          <option value="">Unassigned</option>
                          {project.members?.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                        {error && <p className="error-msg">{error}</p>}
                        <div style={{ display:'flex', gap:6 }}>
                          <button type="submit" className="btn-primary" style={{fontSize:12,padding:'5px 12px'}}>Save</button>
                          <button type="button" className="btn-ghost" style={{fontSize:12,padding:'5px 12px'}} onClick={cancelEdit}>Cancel</button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8 }}>
                          <p style={{ fontWeight:500, fontSize:14, lineHeight:1.4 }}>{task.title}</p>
                          <span className={`badge ${PRIORITY_BADGE[task.priority]}`} style={{flexShrink:0}}>{task.priority}</span>
                        </div>
                        {task.description && <p style={{ color:'var(--text2)', fontSize:12, marginTop:6 }}>{task.description}</p>}
                        {task.assignee && (
                          <p style={{ fontSize:12, color:'var(--text3)', marginTop:8 }}>👤 {task.assignee.name}</p>
                        )}
                        {task.dueDate && (
                          <p style={{ fontSize:12, color: isOverdue(task) ? 'var(--danger)' : 'var(--text3)', marginTop:4 }}>
                            {isOverdue(task) ? '⚠ Overdue · ' : '📅 '}{task.dueDate}
                          </p>
                        )}
                        <div style={{ display:'flex', gap:6, marginTop:10, flexWrap:'wrap' }}>
                          {STATUSES.filter(s => s !== status).map(s => (
                            <button key={s} onClick={() => updateStatus(task.id, s)} style={{
                              fontSize:11, padding:'3px 8px', background:'var(--bg3)', color:'var(--text2)',
                              border:'1px solid var(--border)', borderRadius:6, cursor:'pointer'
                            }}>→ {STATUS_LABELS[s]}</button>
                          ))}
                          {myRole === 'admin' && (
                            <>
                              <button style={{fontSize:11,padding:'3px 8px',background:'var(--bg3)',color:'var(--accent)',border:'1px solid var(--border)',borderRadius:6,cursor:'pointer'}} onClick={() => openEdit(task)}>Edit</button>
                              <button className="btn-danger" style={{fontSize:11,padding:'3px 8px'}} onClick={() => deleteTask(task.id)}>Delete</button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {groupedTasks[status].length === 0 && (
                  <div style={{ padding:'20px 0', textAlign:'center', color:'var(--text3)', fontSize:13 }}>No tasks</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Members Tab */}
      {activeTab === 'members' && (
        <div style={{ maxWidth: 600 }}>
          {myRole === 'admin' && (
            <div style={{ marginBottom: 20 }}>
              {showMemberForm ? (
                <div className="card">
                  <form onSubmit={addMember} style={{ display:'flex', gap:8 }}>
                    <input type="email" value={memberEmail} onChange={e => setMemberEmail(e.target.value)} placeholder="Member email" required />
                    <button type="submit" className="btn-primary" style={{flexShrink:0}}>Add</button>
                    <button type="button" className="btn-ghost" onClick={() => setShowMemberForm(false)}>Cancel</button>
                  </form>
                  {error && <p className="error-msg" style={{marginTop:8}}>{error}</p>}
                </div>
              ) : (
                <button className="btn-primary" onClick={() => setShowMemberForm(true)}>+ Add Member</button>
              )}
            </div>
          )}
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {project.members?.map(m => (
              <div key={m.id} className="card" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <p style={{ fontWeight:500 }}>{m.name}</p>
                  <p style={{ fontSize:13, color:'var(--text2)' }}>{m.email}</p>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <span className={`badge badge-${m.ProjectMember?.role}`}>{m.ProjectMember?.role}</span>
                  {myRole === 'admin' && m.id !== user.id && (
                    <button className="btn-danger" onClick={() => removeMember(m.id)}>Remove</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
