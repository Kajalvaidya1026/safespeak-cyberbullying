import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  FileText,
  Globe,
  MessageSquare,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AuthContext } from '../context/AuthContext';
import { moderationApi } from '../api/moderationApi';
import LanguageSelector from '../components/LanguageSelector';
import LoadingSpinner from '../components/LoadingSpinner';
import PredictionCard from '../components/PredictionCard';

const CATEGORY_COLORS = {
  SAFE: '#10b981',
  OFFENSIVE: '#f59e0b',
  BULLYING: '#ef4444'
};

const LANGUAGE_NAMES = {
  auto: 'Auto Detect',
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  bn: 'Bengali',
  ta: 'Tamil',
  te: 'Telugu'
};

const Dashboard = () => {
  const { user } = useContext(AuthContext);

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const [quickText, setQuickText] = useState('');
  const [quickLang, setQuickLang] = useState('auto');
  const [analyzing, setAnalyzing] = useState(false);
  const [quickResult, setQuickResult] = useState(null);
  const [quickError, setQuickError] = useState('');

  const fetchHistory = async () => {
    try {
      const response = await moderationApi.getMyHistory();
      setHistory(Array.isArray(response.data) ? response.data : []);
      setHistoryError('');
    } catch {
      setHistoryError('Could not load your recent submissions.');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    let active = true;
    moderationApi
      .getMyHistory()
      .then((response) => {
        if (!active) return;
        setHistory(Array.isArray(response.data) ? response.data : []);
        setHistoryError('');
      })
      .catch(() => {
        if (!active) return;
        setHistoryError('Could not load your recent submissions.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = history.length;
    const completed = history.filter((item) => item.label);
    const safeCount = completed.filter((item) => item.label === 'SAFE').length;
    const offensiveCount = completed.filter(
      (item) => item.label === 'OFFENSIVE' || item.label === 'HARASSMENT'
    ).length;
    const bullyingCount = completed.filter(
      (item) =>
        item.label === 'BULLYING' ||
        item.label === 'HATE_SPEECH' ||
        item.label === 'THREAT'
    ).length;
    const flaggedCount = offensiveCount + bullyingCount;

    const avgConfidence =
      completed.length > 0
        ? completed.reduce((sum, item) => sum + (item.confidenceScore || 0), 0) /
          completed.length
        : null;

    const safeRate =
      completed.length > 0 ? Math.round((safeCount / completed.length) * 100) : 0;

    const chartData = [
      { name: 'Safe', key: 'SAFE', value: safeCount },
      { name: 'Offensive', key: 'OFFENSIVE', value: offensiveCount },
      { name: 'Bullying', key: 'BULLYING', value: bullyingCount }
    ].filter((d) => d.value > 0);

    return {
      total,
      completedCount: completed.length,
      safeCount,
      flaggedCount,
      avgConfidence,
      safeRate,
      chartData,
      recent: history.slice(0, 5)
    };
  }, [history]);

  const handleQuickAnalyze = async (e) => {
    e.preventDefault();
    if (!quickText.trim()) {
      setQuickError('Please enter text to analyze.');
      return;
    }

    setAnalyzing(true);
    setQuickError('');
    setQuickResult(null);

    try {
      const response = await moderationApi.submitText({
        text: quickText,
        language: quickLang
      });
      setQuickResult(response.data);
      setQuickText('');
      await fetchHistory();
    } catch (err) {
      if (err.response?.status === 400) {
        setQuickError(
          err.response?.data?.message ||
            'Language mismatch. Please select the matching language or use Auto Detect.'
        );
      } else {
        setQuickError(
          err.response?.data?.message || 'Analysis failed. Please try again.'
        );
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const getSeverityBadge = (severity) => {
    if (!severity) return <span className="badge badge-unknown">PENDING</span>;
    switch (severity) {
      case 'LOW':
        return <span className="badge badge-low">SAFE</span>;
      case 'MEDIUM':
        return <span className="badge badge-medium">REVIEW</span>;
      case 'HIGH':
        return <span className="badge badge-high">HARMFUL</span>;
      default:
        return <span className="badge badge-unknown">{severity}</span>;
    }
  };

  return (
    <div className="dashboard-container">
      {/* Header / Welcome Banner */}
      <div className="dashboard-header glass-panel">
        <div className="dashboard-header-info">
          <div className="dashboard-badge-row">
            <span className="role-pill">{user?.role || 'USER'}</span>
            <span className="status-pill">
              <Sparkles size={14} /> Toxic-BERT Active
            </span>
          </div>
          <h1 className="dashboard-title">Welcome back, {user?.name || 'User'}</h1>
          <p className="dashboard-subtitle">
            Monitor your text moderation activity, run quick multilingual checks, and
            review safety predictions in real time.
          </p>
        </div>

        <div className="dashboard-actions">
          <Link to="/analyze" className="action-btn action-btn-primary">
            <ShieldAlert size={18} />
            <span>Full Analyzer</span>
          </Link>
          <Link to="/history" className="action-btn action-btn-secondary">
            <Clock size={18} />
            <span>History</span>
          </Link>
          {(user?.role === 'ADMIN' || user?.role === 'MODERATOR') && (
            <Link to="/reports" className="action-btn action-btn-secondary">
              <AlertTriangle size={18} />
              <span>Reports</span>
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin" className="action-btn action-btn-secondary">
              <Activity size={18} />
              <span>Admin</span>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="stats-grid">
        <div className="stat-card glass-panel">
          <div
            className="stat-icon-wrapper"
            style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#3b82f6' }}
          >
            <FileText size={24} />
          </div>
          <div className="stat-content">
            <h3>Total Analyzed</h3>
            <p className="stat-value">{loadingHistory ? '—' : stats.total}</p>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div
            className="stat-icon-wrapper"
            style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#10b981' }}
          >
            <ShieldCheck size={24} />
          </div>
          <div className="stat-content">
            <h3>Safe Content</h3>
            <p className="stat-value">
              {loadingHistory ? '—' : stats.safeCount}
              {!loadingHistory && stats.completedCount > 0 && (
                <span className="stat-sub"> ({stats.safeRate}%)</span>
              )}
            </p>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div
            className="stat-icon-wrapper"
            style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' }}
          >
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <h3>Flagged Content</h3>
            <p className="stat-value">{loadingHistory ? '—' : stats.flaggedCount}</p>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div
            className="stat-icon-wrapper"
            style={{ background: 'rgba(139, 92, 246, 0.2)', color: '#8b5cf6' }}
          >
            <Activity size={24} />
          </div>
          <div className="stat-content">
            <h3>Avg. Confidence</h3>
            <p className="stat-value">
              {loadingHistory || stats.avgConfidence === null
                ? '—'
                : `${(stats.avgConfidence * 100).toFixed(1)}%`}
            </p>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid: Quick Check + Breakdown Chart */}
      <div className="dashboard-main-grid">
        <div className="glass-panel dashboard-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Quick Text Check</h2>
              <p className="card-subtitle">
                Test any message directly from your dashboard
              </p>
            </div>
            <Shield size={22} className="brand-icon" />
          </div>

          <form onSubmit={handleQuickAnalyze} className="quick-form">
            <div className="form-group">
              <label>Language</label>
              <LanguageSelector value={quickLang} onChange={setQuickLang} />
            </div>

            <div className="form-group">
              <label>Message</label>
              <div className="textarea-wrapper">
                <MessageSquare className="textarea-icon" size={20} />
                <textarea
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  placeholder="Enter a comment, tweet, or message to check..."
                  rows={4}
                  maxLength={2000}
                />
                <div className="char-count">{quickText.length}/2000</div>
              </div>
            </div>

            {quickError && (
              <div className="error-message" style={{ marginBottom: '1rem' }}>
                {quickError}
              </div>
            )}

            <button
              type="submit"
              className="primary-btn submit-btn"
              disabled={analyzing || !quickText.trim()}
            >
              {analyzing ? (
                'Analyzing...'
              ) : (
                <>
                  <Send size={18} /> Analyze Now
                </>
              )}
            </button>
          </form>

          {quickResult && (
            <div className="quick-result-wrapper">
              <PredictionCard result={quickResult} />
            </div>
          )}
        </div>

        <div className="dashboard-side-column">
          <div className="glass-panel dashboard-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">My Moderation Breakdown</h2>
                <p className="card-subtitle">Distribution of your analyzed text</p>
              </div>
            </div>

            {loadingHistory ? (
              <div className="dashboard-chart-empty">
                <LoadingSpinner />
              </div>
            ) : stats.chartData.length === 0 ? (
              <div className="dashboard-chart-empty">
                <Shield size={40} className="placeholder-icon" />
                <p>No completed analyses yet. Submit text to see your chart.</p>
              </div>
            ) : (
              <div className="chart-wrapper" style={{ height: '240px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {stats.chartData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={CATEGORY_COLORS[entry.key] || '#3b82f6'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px'
                      }}
                      itemStyle={{ color: '#fff' }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="glass-panel dashboard-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Supported Languages</h2>
                <p className="card-subtitle">Multilingual detection pipeline</p>
              </div>
              <Globe size={20} className="brand-icon" />
            </div>
            <div className="language-chips">
              {['English', 'Hindi', 'Marathi', 'Bengali', 'Tamil', 'Auto Detect'].map(
                (lang) => (
                  <span key={lang} className="language-chip">
                    {lang}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="glass-panel dashboard-card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Activity</h2>
            <p className="card-subtitle">Your 5 most recent text checks</p>
          </div>
          <Link to="/history" className="view-all-link">
            View all <ArrowRight size={16} />
          </Link>
        </div>

        {historyError && (
          <div className="error-message" style={{ marginBottom: '1rem' }}>
            {historyError}
          </div>
        )}

        {loadingHistory ? (
          <LoadingSpinner />
        ) : stats.recent.length === 0 ? (
          <p className="empty-state">
            No submissions yet. Use Quick Text Check above or open{' '}
            <Link to="/analyze" className="auth-link">
              Full Analyzer
            </Link>
            .
          </p>
        ) : (
          <div className="table-container" style={{ padding: 0 }}>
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
                {stats.recent.map((sub) => (
                  <tr key={sub.id}>
                    <td>{new Date(sub.submittedAt).toLocaleDateString()}</td>
                    <td className="text-truncate" title={sub.originalText}>
                      {sub.originalText.length > 60
                        ? `${sub.originalText.substring(0, 60)}...`
                        : sub.originalText}
                    </td>
                    <td>
                      {LANGUAGE_NAMES[sub.detectedLanguage] ||
                        sub.detectedLanguage ||
                        '-'}
                    </td>
                    <td>
                      {sub.label ? (
                        <div className="prediction-cell">
                          <span className="label-text">{sub.label}</span>{' '}
                          <span className="conf-text">
                            ({(sub.confidenceScore * 100).toFixed(0)}%)
                          </span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>{getSeverityBadge(sub.severity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
