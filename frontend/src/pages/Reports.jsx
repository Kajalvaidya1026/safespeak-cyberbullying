import React, { useState, useEffect } from 'react';
import { reportApi } from '../api/reportApi';
import LoadingSpinner from '../components/LoadingSpinner';
import { CheckCircle, XCircle } from 'lucide-react';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await reportApi.getAllReports();
      setReports(response.data);
    } catch (err) {
      setError('Failed to fetch reports. Ensure you have Moderator/Admin privileges.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await reportApi.updateReportStatus(id, status);
      // Optimistically update UI
      setReports(reports.map(r => r.id === id ? { ...r, status: status } : r));
    } catch (err) {
      alert('Failed to update report status.');
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'OPEN': return <span className="badge badge-medium">OPEN</span>;
      case 'IN_REVIEW': return <span className="badge badge-low">IN REVIEW</span>;
      case 'RESOLVED': return <span className="badge badge-low" style={{background: 'rgba(16,185,129,0.2)', color: '#10b981'}}>RESOLVED</span>;
      case 'REJECTED': return <span className="badge badge-unknown">REJECTED</span>;
      default: return <span className="badge badge-unknown">{status}</span>;
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="history-container fade-in">
      <h1 className="page-title">Moderation Reports</h1>
      
      {error && <div className="error-message">{error}</div>}

      <div className="glass-panel table-container">
        {reports.length === 0 ? (
          <p className="empty-state">No reports submitted yet.</p>
        ) : (
          <table className="history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Content Snippet</th>
                <th>Reason</th>
                <th>Reported By</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map(report => (
                <tr key={report.id}>
                  <td>{new Date(report.createdAt).toLocaleDateString()}</td>
                  <td className="text-truncate" title={report.submissionText}>
                    {report.submissionText?.substring(0, 40)}...
                  </td>
                  <td>{report.reason}</td>
                  <td>{report.reportedByEmail}</td>
                  <td>{getStatusBadge(report.status)}</td>
                  <td>
                    {report.status !== 'RESOLVED' && report.status !== 'REJECTED' && (
                      <div className="action-buttons">
                        <button 
                          className="icon-btn resolve-btn"
                          onClick={() => handleUpdateStatus(report.id, 'RESOLVED')}
                          title="Mark as Resolved"
                        >
                          <CheckCircle size={18} />
                        </button>
                        <button 
                          className="icon-btn reject-btn"
                          onClick={() => handleUpdateStatus(report.id, 'REJECTED')}
                          title="Mark as Rejected"
                        >
                          <XCircle size={18} />
                        </button>
                      </div>
                    )}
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

export default Reports;
