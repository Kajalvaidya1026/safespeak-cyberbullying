import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useContext(AuthContext);

  return (
    <div className="dashboard-container">
      <h1 className="page-title">Dashboard</h1>
      <div className="glass-panel welcome-panel">
        <h2>Welcome, {user?.name}!</h2>
        <p>Your role is: <strong>{user?.role}</strong></p>
        <p>Welcome to SafeSpeak. Your MVP is fully complete through Phase 7!</p>
        <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>
          Get started by navigating to the <strong>Analyze</strong> tab above to test the cyberbullying model, or check out the <strong>History</strong> tab to view your past submissions.
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
