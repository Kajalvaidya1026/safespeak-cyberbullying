import React, { useState } from 'react';
import { moderationApi } from '../api/moderationApi';
import LanguageSelector from '../components/LanguageSelector';
import PredictionCard from '../components/PredictionCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { MessageSquare, Send, AlertCircle } from 'lucide-react';

const AnalyzeText = () => {
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('auto');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('Please enter some text to analyze.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await moderationApi.submitText({ text, language });
      setResult(response.data);
    } catch (err) {
      if (err.response?.status === 400) {
        setError('Please choose correct lang');
      } else {
        setError(err.response?.data?.message || 'Failed to analyze text. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="analyze-container fade-in">
      <div className="analyze-header">
        <h1 className="page-title">Analyze Content</h1>
        <p className="page-subtitle">Detect cyberbullying, hate speech, and offensive language in multiple languages.</p>
      </div>

      <div className="analyze-grid">
        <div className="analyze-form-section glass-panel">
          <form onSubmit={handleAnalyze}>
            <div className="form-group">
              <label>Select Language</label>
              <LanguageSelector value={language} onChange={setLanguage} />
            </div>

            <div className="form-group text-area-group">
              <label>Content to Analyze</label>
              <div className="textarea-wrapper">
                <MessageSquare className="textarea-icon" size={20} />
                <textarea 
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste comment, tweet, or message here..."
                  rows={6}
                  maxLength={2000}
                />
                <div className="char-count">
                  {text.length}/2000
                </div>
              </div>
            </div>

            <button type="submit" className="primary-btn submit-btn" disabled={loading || !text.trim()}>
              {loading ? 'Analyzing...' : (
                <>
                  <Send size={18} /> Analyze Text
                </>
              )}
            </button>
          </form>
        </div>

        <div className="analyze-result-section">
          {loading ? (
            <div className="glass-panel result-placeholder">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="glass-panel result-placeholder empty" style={{ borderTop: '4px solid var(--error-color)' }}>
              <AlertCircle size={48} className="placeholder-icon" style={{ color: 'var(--error-color)' }} />
              <p style={{ color: 'var(--error-color)', fontWeight: 'bold', marginTop: '1rem' }}>{error}</p>
            </div>
          ) : result ? (
            <PredictionCard result={result} />
          ) : (
            <div className="glass-panel result-placeholder empty">
              <MessageSquare size={48} className="placeholder-icon" />
              <p>Submit text to see analysis results here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalyzeText;
