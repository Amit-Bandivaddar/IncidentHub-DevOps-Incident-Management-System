import React from 'react';
import { Link } from 'react-router-dom';

const IncidentTable = ({ incidents, showLink = false }) => {
  if (!incidents || incidents.length === 0) {
    return <div className="empty-state">No incidents found.</div>;
  }

  return (
    <table className="incidents-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Severity</th>
          <th>Status</th>
          <th>Assigned Developer</th>
          <th>Created</th>
          {showLink && <th>Action</th>}
        </tr>
      </thead>
      <tbody>
        {incidents.map((incident) => (
          <tr key={incident._id}>
            <td>
              {showLink ? <Link to={`/incidents/${incident._id}`}>{incident.title}</Link> : incident.title}
            </td>
            <td>
              <span className={`severity-${incident.severity?.toLowerCase()}`}>{incident.severity}</span>
            </td>
            <td>
              <span className={`status-${incident.status?.toLowerCase()}`}>{incident.status}</span>
            </td>
            <td>{incident.assignedTo?.name || 'Unassigned'}</td>
            <td>{incident.createdAt ? new Date(incident.createdAt).toLocaleDateString() : '-'}</td>
            {showLink && (
              <td>
                <Link to={`/incidents/${incident._id}`} className="btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}>
                  View
                </Link>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default IncidentTable;
