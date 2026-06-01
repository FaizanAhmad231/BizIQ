import React from 'react';

export const SuggestionCard = ({ topic, prompt, onClick }) => {
  return (
    <button 
      className="suggestion-card" 
      onClick={() => onClick(prompt)}
      type="button"
    >
      <span className="suggestion-topic">{topic}</span>
      <span className="suggestion-prompt">{prompt}</span>
    </button>
  );
};
