import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import IncidentTable from '../components/IncidentTable.jsx';

const IncidentListPage = () => {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  useEffect(() => {
    const fetchIncidents = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/incidents');
        const all = response.incidents || [];
        let filtered = all;

        if (search.trim()) {
          const q = search.toLowerCase();
          filtered = filtered.filter(
            (i) => i.title?.toLowerCase().includes(q) || i.description?.toLowerCase().includes(q)
          );
        }
        if (statusFilter) {
          filtered = filtered.filter((i) => i.status === statusFilter);
        }
        if (severityFilter) {
          filtered = filtered.filter((i) => i.severity === severityFilter);
        }

        setIncidents(filtered);
      } catch (err) {
        console.error('Incident fetch error:', err);
        setError(err.message || 'Unable to load incidents.');
      } finally {
        setLoading(false);
      }
    };
    fetchIncidents();
  }, [search, statusFilter, severityFilter]);

  return (
    <div className="page incident-list-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h1>Incidents</h1>
        <Link to="/incidents/new" className="btn-primary">Create Incident</Link>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Search incidents..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: '200px' }}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Investigating">Investigating</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="">All Severities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>
      </div>

      {loading && <p>Loading incidents...</p>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && (
        <div className="table-container">
          <IncidentTable incidents={incidents} showLink />
        </div>
      )}
    </div>
  );
};

export default IncidentListPage;
