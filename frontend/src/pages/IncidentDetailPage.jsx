import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useLogin } from '../context/AuthContext';

const IncidentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useLogin();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('');
  const [feedback, setFeedback] = useState('');

  const [developers, setDevelopers] = useState([]);
  const [selectedDeveloper, setSelectedDeveloper] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [devError, setDevError] = useState('');

  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState('');

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState('');

  const isAdmin = user?.role === 'Admin';

  // The single next status the logged-in user may move to, mirroring the
  // backend matrix. null = read-only (controls hidden).
  //   Open -> Investigating, Investigating -> Resolved : Admin or Developer
  //   Resolved -> Closed, Closed -> Open               : Admin only
  const nextStatus = useMemo(() => {
    if (!incident) return null;
    switch (incident.status) {
      case 'Open':
        return 'Investigating';
      case 'Investigating':
        return 'Resolved';
      case 'Resolved':
        return isAdmin ? 'Closed' : null;
      case 'Closed':
        return isAdmin ? 'Open' : null;
      default:
        return null;
    }
  }, [incident, isAdmin]);

  // Assignment controls are only shown to Admins for active incidents.
  const canAssign =
    isAdmin && (incident?.status === 'Open' || incident?.status === 'Investigating');

  const canModify = useMemo(() => {
    if (!incident || !user) return false;
    if (isAdmin) return true;
    const userId = user.id || user._id;
    const createdById = incident.createdBy?._id || incident.createdBy;
    const assignedToId = incident.assignedTo?._id || incident.assignedTo;
    return createdById === userId || assignedToId === userId;
  }, [incident, user, isAdmin]);

  const fetchIncidentFromList = async () => {
    const response = await api.get('/incidents');
    const all = response.incidents || [];
    const found = all.find((inc) => inc._id === id);
    if (!found) throw new Error('Incident not found.');
    return found;
  };

  useEffect(() => {
    let cancelled = false;

    const loadAll = async () => {
      setLoading(true);
      setError('');
      try {
        const found = await fetchIncidentFromList();
        if (cancelled) return;
        setIncident(found);
        setTitle(found.title || '');
        setDescription(found.description || '');
        setSeverity(found.severity || 'Medium');
        setStatus(found.status || 'Open');
        setComments(found.comments || []);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load incident.');
      } finally {
        if (!cancelled) setLoading(false);
      }

      // Activity history (separate loading so incident still shows if activities fail)
      try {
        const actResp = await api.get(`/activities/${id}`);
        if (!cancelled) {
          setActivities(actResp.activities || []);
        }
      } catch (err) {
        if (!cancelled) setActivitiesError(err.message || 'Unable to load activity history.');
      } finally {
        if (!cancelled) setActivitiesLoading(false);
      }

      if (isAdmin) {
        try {
          const devResp = await api.get('/users/developers');
          if (!cancelled) setDevelopers(devResp.developers || []);
        } catch (err) {
          if (!cancelled) setDevError(err.message || 'Failed to load developers.');
        }
      }
    };

    loadAll();
    return () => { cancelled = true; };
  }, [id, isAdmin]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const response = await api.patch(`/incidents/${id}`, { title, description, severity });
      const updated = response.incident || (await fetchIncidentFromList());
      setIncident(updated);
      setFeedback('Incident updated successfully.');
      // Refresh comments/activity silently
      setComments(updated.comments || []);
      try {
        const actResp = await api.get(`/activities/${id}`);
        setActivities(actResp.activities || []);
      } catch (_) {}
    } catch (err) {
      setFeedback(err.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (e) => {
    e.preventDefault();
    if (!nextStatus || status === incident.status) return;

    const confirmMessage =
      status === 'Closed'
        ? 'Close this incident?'
        : status === 'Open' && incident.status === 'Closed'
          ? 'Reopen this incident?'
          : `Change status from ${incident.status} to ${status}?`;
    if (!window.confirm(confirmMessage)) return;

    setStatusSaving(true);
    setFeedback('');
    try {
      const response = await api.patch(`/incidents/${id}`, { status });
      const updated = response.incident || (await fetchIncidentFromList());
      setIncident(updated);
      setStatus(updated.status);
      setFeedback(`Status changed to ${updated.status}.`);
      setComments(updated.comments || []);
      try {
        const actResp = await api.get(`/activities/${id}`);
        setActivities(actResp.activities || []);
      } catch (_) {}
    } catch (err) {
      setFeedback(err.message || 'Status update failed.');
      setStatus(incident.status);
    } finally {
      setStatusSaving(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedDeveloper) return;
    setAssigning(true);
    setFeedback('');
    try {
      const response = await api.patch(`/incidents/${id}/assign`, { developerId: selectedDeveloper });
      const updated = response.incident || (await fetchIncidentFromList());
      setIncident(updated);
      setFeedback('Incident assigned successfully.');
      try {
        const actResp = await api.get(`/activities/${id}`);
        setActivities(actResp.activities || []);
      } catch (_) {}
    } catch (err) {
      setFeedback(err.message || 'Assignment failed.');
    } finally {
      setAssigning(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this incident? This cannot be undone.')) return;
    try {
      await api.delete(`/incidents/${id}`);
      navigate('/incidents');
    } catch (err) {
      setFeedback(err.message || 'Delete failed.');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setPostingComment(true);
    setCommentError('');
    try {
      const response = await api.post(`/incidents/${id}/comments`, { message: newComment.trim() });
      if (response.comments) {
        setComments(response.comments);
      } else {
        const fresh = await fetchIncidentFromList();
        setComments(fresh.comments || []);
        setIncident(fresh);
      }
      setNewComment('');
      try {
        const actResp = await api.get(`/activities/${id}`);
        setActivities(actResp.activities || []);
      } catch (_) {}
    } catch (err) {
      setCommentError(err.message || 'Failed to post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) return <div className="page"><p>Loading incident...</p></div>;
  if (error) return <div className="page"><div className="error">{error}</div><Link to="/incidents" className="btn-secondary">Back to Incidents</Link></div>;
  if (!incident) return <div className="page"><p>Incident not found.</p></div>;

  return (
    <div className="page incident-detail-page">
      <div className="detail-header">
        <h1>{incident.title}</h1>
        <Link to="/incidents" className="btn-secondary">Back to Incidents</Link>
      </div>

      {feedback && <div className="status-message">{feedback}</div>}

      <div className="detail-grid">
        <div className="detail-field"><strong>Severity</strong>{incident.severity}</div>
        <div className="detail-field"><strong>Status</strong><span className={`status-${incident.status?.toLowerCase()}`}>{incident.status}</span></div>
        <div className="detail-field"><strong>Created By</strong>{incident.createdBy?.name || 'Unknown'}</div>
        <div className="detail-field"><strong>Assigned To</strong>{incident.assignedTo ? `${incident.assignedTo.name || 'Unknown'} (${incident.assignedTo.email || ''})` : 'Unassigned'}</div>
        <div className="detail-field"><strong>Created</strong>{incident.createdAt ? new Date(incident.createdAt).toLocaleString() : '-'}</div>
        <div className="detail-field"><strong>Updated</strong>{incident.updatedAt ? new Date(incident.updatedAt).toLocaleString() : '-'}</div>
      </div>

      <h2>Status</h2>
      {nextStatus ? (
        <form onSubmit={handleStatusChange} className="status-form">
          <div className="form-group">
            <label htmlFor="status-select">Current status: <strong>{incident.status}</strong></label>
            <select id="status-select" value={status} onChange={(e) => setStatus(e.target.value)} disabled={!canModify}>
              <option value={incident.status}>{incident.status} (current)</option>
              <option value={nextStatus}>{nextStatus}</option>
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={statusSaving || !canModify || status === incident.status}>
            {statusSaving ? 'Updating...' : 'Update Status'}
          </button>
          {!canModify && <p className="muted" style={{ marginTop: '0.5rem' }}>You can only change the status of incidents you created or are assigned to.</p>}
        </form>
      ) : (
        <div className="status-form">
          <p style={{ margin: 0 }}>Current status: <span className={`status-${incident.status?.toLowerCase()}`}>{incident.status}</span></p>
          <p className="muted" style={{ marginTop: '0.5rem' }}>
            {isAdmin
              ? 'This incident cannot be moved to another status.'
              : 'Only an Admin can close or reopen this incident.'}
          </p>
        </div>
      )}

      <h2>Edit Incident</h2>
      <form onSubmit={handleSave} className="edit-form">
        <div className="form-group">
          <label htmlFor="title">Title</label>
          <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!canModify} required />
        </div>
        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} disabled={!canModify} required />
        </div>
        <div className="form-group">
          <label htmlFor="severity">Severity</label>
          <select id="severity" value={severity} onChange={(e) => setSeverity(e.target.value)} disabled={!canModify}>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        </div>
        <button type="submit" className="btn-primary" disabled={saving || !canModify}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
        {!canModify && <p className="muted" style={{ marginTop: '0.5rem' }}>You can only edit incidents you created or are assigned to.</p>}
      </form>

      {isAdmin && (
        <>
          {canAssign && (
            <>
              <h3>Assign Developer (Admin only)</h3>
              {devError && <div className="error">{devError}</div>}
              <div className="assign-form" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <select value={selectedDeveloper} onChange={(e) => setSelectedDeveloper(e.target.value)} style={{ flex: 1, minWidth: '220px' }}>
                  <option value="">Select a developer</option>
                  {developers.map((dev) => (
                    <option key={dev._id} value={dev._id}>{dev.name} ({dev.email})</option>
                  ))}
                </select>
                <button className="btn-primary" onClick={handleAssign} disabled={assigning || !selectedDeveloper}>
                  {assigning ? 'Assigning...' : 'Assign'}
                </button>
              </div>
            </>
          )}

          <h3>Danger Zone</h3>
          <button className="btn-danger" onClick={handleDelete}>Delete Incident</button>
        </>
      )}

      <h2 style={{ marginTop: '2rem' }}>Comments</h2>
      <form onSubmit={handlePostComment} className="comment-form">
        <div className="form-group">
          <label htmlFor="comment">Add a comment</label>
          <textarea id="comment" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write an investigation update..." disabled={!canModify} required />
        </div>
        {commentError && <div className="error">{commentError}</div>}
        <button type="submit" className="btn-primary" disabled={postingComment || !canModify}>
          {postingComment ? 'Posting...' : 'Post Comment'}
        </button>
      </form>
      <ul className="comment-list">
        {comments.length === 0 ? (
          <li>No comments yet.</li>
        ) : (
          comments.map((c, idx) => (
            <li key={c._id || idx}>
              <p style={{ margin: '0 0 0.25rem' }}>{c.message}</p>
              <small className="muted">{c.user?.name || 'Unknown'} — {c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}</small>
            </li>
          ))
        )}
      </ul>

      <h2 style={{ marginTop: '2rem' }}>Activity History</h2>
      {activitiesLoading && <p>Loading activity history...</p>}
      {activitiesError && <div className="error">{activitiesError}</div>}
      {!activitiesLoading && !activitiesError && (
        <ul className="activity-list">
          {activities.length === 0 ? (
            <li className="empty-state">No activities recorded.</li>
          ) : (
            activities.map((activity) => (
              <li key={activity._id}>
                <span className="activity-action">{activity.action}</span>
                {activity.details ? ` — ${activity.details}` : ''}
                <div className="muted" style={{ fontSize: '0.85rem' }}>
                  {activity.performedBy?.name || 'System'} • {activity.createdAt ? new Date(activity.createdAt).toLocaleString() : ''}
                </div>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

export default IncidentDetailPage;
