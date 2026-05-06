import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';

const Stat = ({ label, value, color }) => (
  <div className="card" style={{ textAlign: 'center' }}>
    <p style={{ fontSize: 36, fontWeight: 800, color: color || 'var(--text)', fontFamily: 'Syne, sans-serif' }}>{value}</p>
    <p style={{ color: 'var(--text2)', fontSize: 13, marginTop: 4 }}>{label}</p>
  </div>
);

const Bar = ({ label, value, max, color }) => (
  <div style={{ marginBottom: 12 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
      <span style={{ textTransform: 'capitalize' }}>{label.replace('_', ' ')}</span>
      <span style={{ color: 'var(--text2)' }}>{value}</span>
    </div>
    <div style={{ height: 8, background: 'var(--bg3)', borderRadius: 4, overflow: 'hidden' }}>
      <div style={{
        height: '100%', width: `${max > 0 ? (value / max) * 100 : 0}%`,
        background: color || 'var(--accent)', borderRadius: 4,
        transition: 'width 0.6s ease'
      }} />
    </div>
  </div>
);

export default function Dashboard() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/projects/${id}/dashboard`),
      api.get(`/projects/${id}`)
    ]).then(([dash, proj]) => {
      setData(dash.data);
      setProject(proj.data);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ padding: 40, color: 'var(--text2)' }}>Loading dashboard...</div>;
  if (!data) return null;

  const statusColors = { todo: 'var(--text3)', in_progress: 'var(--accent)', done: 'var(--success)' };
  const maxByStatus = Math.max(...Object.values(data.byStatus));
  const maxByUser = Math.max(...(data.byUser.map(u => u.count) || [1]));

  return (
    <div style={{ padding: '32px 40px', maxWidth: 900 }}>
      <div style={{ marginBottom: 28 }}>
        <Link to={`/projects/${id}`} style={{ fontSize: 13, color: 'var(--text3)' }}>← {project?.name}</Link>
        <h2 style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>Dashboard</h2>
        <p style={{ color: 'var(--text2)', marginTop: 4 }}>Project overview and task analytics</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
        <Stat label="Total Tasks" value={data.total} />
        <Stat label="To Do" value={data.byStatus.todo || 0} color="var(--text2)" />
        <Stat label="In Progress" value={data.byStatus.in_progress || 0} color="var(--accent)" />
        <Stat label="Done" value={data.byStatus.done || 0} color="var(--success)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Status chart */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 20, fontSize: 16 }}>Tasks by Status</h3>
          {Object.entries(data.byStatus).length === 0 ? (
            <p style={{ color: 'var(--text3)', fontSize: 13 }}>No tasks yet</p>
          ) : (
            Object.entries(data.byStatus).map(([status, count]) => (
              <Bar key={status} label={status} value={count} max={maxByStatus} color={statusColors[status]} />
            ))
          )}
        </div>

        {/* Overdue */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 20, fontSize: 16 }}>Overdue Tasks</h3>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 100 }}>
            <p style={{ fontSize: 52, fontWeight: 800, color: data.overdue > 0 ? 'var(--danger)' : 'var(--success)', fontFamily: 'Syne, sans-serif' }}>
              {data.overdue}
            </p>
            <p style={{ color: 'var(--text2)', fontSize: 13 }}>
              {data.overdue === 0 ? 'All tasks on track!' : `task${data.overdue !== 1 ? 's' : ''} past due date`}
            </p>
          </div>
        </div>

        {/* Tasks per user */}
        <div className="card" style={{ gridColumn: '1/-1' }}>
          <h3 style={{ fontWeight: 700, marginBottom: 20, fontSize: 16 }}>Tasks per Member</h3>
          {data.byUser.length === 0 ? (
            <p style={{ color: 'var(--text3)', fontSize: 13 }}>No assigned tasks yet</p>
          ) : (
            data.byUser.map(({ user, count }) => (
              <Bar key={user?.id} label={user?.name || 'Unknown'} value={count} max={maxByUser} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
