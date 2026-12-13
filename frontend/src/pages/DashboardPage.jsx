import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLogin } from '../context/AuthContext';
import api from '../services/api';
import StatCard from '../components/StatCard.jsx';
import IncidentTable from '../components/IncidentTable.jsx';

const DashboardPage = () => {
  const { user } = useLogin();
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [statsResponse, incidentsResponse] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/incidents'),
        ]);
        // api interceptor returns response.data directly: { success, stats } and { success, incidents }
        setStats(statsResponse.stats || { total: 0, open: 0, investigating: 0, resolved: 0, critical: 0 });
        const allIncidents = incidentsResponse.incidents || [];
        setIncidents(Array.isArray(allIncidents) ? allIncidents.slice(0, 5) : []);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
        setError(err.message || 'Unable to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <div className="page"><p>Loading dashboard...</p></div>;
  if (error) return <div className="page"><div className="error">{error}</div></div>;

  return (
    <div className="dashboard">
      <h2>Welcome, {user?.role || 'User'}</h2>
      <p className="muted">Role: {user?.role}</p>

      <div className="stats-grid">
        <StatCard label="Total Incidents" value={stats?.total ?? 0} />
        <StatCard label="Open" value={stats?.open ?? 0} />
        <StatCard label="Investigating" value={stats?.investigating ?? 0} />
        <StatCard label="Resolved" value={stats?.resolved ?? 0} />
        <StatCard label="Critical" value={stats?.critical ?? 0} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Recent Incidents</h2>
        <Link to="/incidents" className="btn-secondary">View All</Link>
      </div>

      <div className="table-container">
        <IncidentTable incidents={incidents} showLink />
      </div>
    </div>
  );
};

export default DashboardPage;
