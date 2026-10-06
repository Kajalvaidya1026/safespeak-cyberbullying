import React from 'react';
import { Globe } from 'lucide-react';

const LanguageSelector = ({ value, onChange }) => {
  const languages = [
    { code: 'auto', name: 'Auto Detect' },
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'Hindi' },
    { code: 'mr', name: 'Marathi' },
    { code: 'bn', name: 'Bengali' },
    { code: 'ta', name: 'Tamil' }
  ];

  return (
    <div className="language-selector input-group">
      <Globe className="input-icon" size={20} />
      <select 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="form-select"
      >
        {languages.map(lang => (
          <option key={lang.code} value={lang.code}>
            {lang.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LanguageSelector;
