import React from 'react';
import { Shield, ShieldAlert, AlertTriangle, AlertCircle } from 'lucide-react';

const PredictionCard = ({ result }) => {
  if (!result) return null;

  const { label, confidenceScore, severity, detectedLanguage } = result;

  const getLanguageName = (code) => {
    const map = {
      'en': 'English',
      'hi': 'Hindi',
      'mr': 'Marathi',
      'bn': 'Bengali',
      'ta': 'Tamil',
      'te': 'Telugu',
      'auto': 'Auto-detected'
    };
    return map[code] || code || 'Unknown';
  };
  
  const getStyling = () => {
    switch(label) {
      case 'SAFE':
        return { color: 'var(--success-color)', icon: <Shield size={32} />, text: 'Safe Content', border: 'rgba(16, 185, 129, 0.3)' };
      case 'BULLYING':
      case 'HATE_SPEECH':
      case 'THREAT':
        return { color: 'var(--error-color)', icon: <ShieldAlert size={32} />, text: 'Harmful Content', border: 'rgba(239, 68, 68, 0.3)' };
      case 'OFFENSIVE':
      case 'HARASSMENT':
        return { color: '#f59e0b', icon: <AlertTriangle size={32} />, text: 'Offensive Content', border: 'rgba(245, 158, 11, 0.3)' };
      default:
        return { color: '#64748b', icon: <AlertCircle size={32} />, text: 'Unknown', border: 'rgba(100, 116, 139, 0.3)' };
    }
  };

  const style = getStyling();

  return (
    <div className="prediction-card glass-panel" style={{ borderTop: `4px solid ${style.color}` }}>
      <div className="prediction-header" style={{ color: style.color }}>
        {style.icon}
        <h3>{style.text}</h3>
      </div>
      
      <div className="prediction-details">
        <div className="detail-row">
          <span className="detail-label">Classification:</span>
          <span className="detail-value" style={{ fontWeight: 'bold' }}>{label}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Confidence:</span>
          <span className="detail-value">{(confidenceScore * 100).toFixed(1)}%</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Language:</span>
          <span className="detail-value">{getLanguageName(detectedLanguage)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Severity:</span>
          <span className={`severity-badge severity-${severity?.toLowerCase()}`}>{severity}</span>
        </div>
      </div>
    </div>
  );
};

export default PredictionCard;
