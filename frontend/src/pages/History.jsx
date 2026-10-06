import React, { useState, useEffect } from 'react';
import { moderationApi } from '../api/moderationApi';
import LoadingSpinner from '../components/LoadingSpinner';

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await moderationApi.getMyHistory();
      setHistory(response.data);
    } catch (err) {
      setError('Failed to fetch submission history.');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityBadge = (severity) => {
    if (!severity) return <span className="badge badge-unknown">PENDING</span>;
    switch(severity) {
      case 'LOW': return <span className="badge badge-low">SAFE</span>;
      case 'MEDIUM': return <span className="badge badge-medium">REVIEW</span>;
      case 'HIGH': return <span className="badge badge-high">HARMFUL</span>;
      default: return <span className="badge badge-unknown">{severity}</span>;
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="history-container fade-in">
      <h1 className="page-title">My Submissions</h1>
      
      {error && <div className="error-message">{error}</div>}

      <div className="glass-panel table-container">
        {history.length === 0 ? (
          <p className="empty-state">You haven't submitted any text for analysis yet.</p>
        ) : (
          <table className="history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Text Snapshot</th>
                <th>Language</th>
                <th>Prediction</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map(sub => (
                <tr key={sub.id}>
                  <td>{new Date(sub.submittedAt).toLocaleDateString()}</td>
                  <td className="text-truncate" title={sub.originalText}>
                    {sub.originalText.length > 50 ? sub.originalText.substring(0, 50) + '...' : sub.originalText}
                  </td>
                  <td>{sub.detectedLanguage || '-'}</td>
                  <td>
                    {sub.label ? (
                      <div className="prediction-cell">
                        <span className="label-text">{sub.label}</span>
                        <span className="conf-text">({(sub.confidenceScore * 100).toFixed(0)}%)</span>
                      </div>
                    ) : '-'}
                  </td>
                  <td>
                    {getSeverityBadge(sub.severity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default History;
