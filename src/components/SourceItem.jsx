import React from 'react';
import { formatBytes } from '../utils/formatters';

export const SourceItem = ({ source, onRemove }) => {
  const { id, name, size, type } = source;

  // Simple icon selector based on file type
  const getTypeIcon = (fileType) => {
    switch (fileType) {
      case 'pdf': return '📄';
      case 'csv': return '📊';
      case 'docx': return '📝';
      case 'json': return '⚙️';
      case 'md': return 'Ⓜ️';
      case 'web': return '🌐';
      case 'mp3':
      case 'wav':
      case 'ogg':
      case 'm4a':
      case 'mpeg':
        return '🎵';
      default: return '🗒️';
    }
  };

  return (
    <div className="source-item">
      <span style={{ fontSize: '18px' }}>{getTypeIcon(type)}</span>
      <div className="source-info">
        <span className="source-name" title={name}>{name}</span>
        <div className="source-meta">
          <span>{type.toUpperCase()}</span>
          <span>•</span>
          <span>{formatBytes(size)}</span>
        </div>
      </div>
      <button 
        className="source-remove" 
        onClick={() => onRemove(id)}
        aria-label={`Remove source ${name}`}
      >
        ×
      </button>
    </div>
  );
};
