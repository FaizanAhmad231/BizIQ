import React, { useState } from 'react';
import { renderMarkdown } from '../utils/markdown';
import { formatTime } from '../utils/formatters';

export const MessageBubble = ({ message }) => {
  const { role, content, time, isStreaming, loading, thinking, grounding, routing, routerDecision } = message;
  const [showThinking, setShowThinking] = useState(true);

  const isUser = role === 'user';

  // Extract unique grounding chunks
  const getGroundingCitations = () => {
    if (!grounding || !grounding.groundingChunks) return [];
    
    const chunks = [];
    const seenUris = new Set();

    grounding.groundingChunks.forEach(chunk => {
      if (chunk.web && chunk.web.uri) {
        const uri = chunk.web.uri;
        if (!seenUris.has(uri)) {
          seenUris.add(uri);
          chunks.push({
            title: chunk.web.title || new URL(uri).hostname || 'Source',
            uri: uri
          });
        }
      }
    });

    return chunks;
  };

  const citations = getGroundingCitations();

  return (
    <div className={`message-row ${isUser ? 'user' : 'assistant'}`}>
      <div className={`message-bubble ${isUser ? 'user-bubble' : 'assistant-bubble'} ${isStreaming ? 'is-streaming' : ''}`}>
        
        {/* Router Loading State */}
        {!isUser && routing && (
          <div className="router-decision-box routing-active">
            <span className="blink-dot">🧠</span> Cognitive Router: Deciding execution strategy...
          </div>
        )}

        {/* Router Decision Results */}
        {!isUser && routerDecision && (
          <div className="router-decision-box">
            <div className="router-decision-header">🧠 Router Strategy</div>
            <div className="router-decision-body">
              <span className="router-tag">MODEL: {routerDecision.recommendedModel.toUpperCase()}</span>
              <span className="router-tag">SEARCH: {routerDecision.useSearch ? 'ON' : 'OFF'}</span>
              <span className="router-tag">THINKING: {routerDecision.useThinking ? 'ON' : 'OFF'}</span>
              {routerDecision.useThinking && routerDecision.thinkingEffort && (
                <span className="router-tag">EFFORT: {routerDecision.thinkingEffort.replace(/_/g, ' ').toUpperCase()}</span>
              )}
              <div className="router-reasoning">"{routerDecision.reasoning}"</div>
            </div>
          </div>
        )}

        {/* Thinking Block for Assistant (Gemini) */}
        {!isUser && thinking && (
          <div className="thinking-container">
            <div 
              className="thinking-header"
              onClick={() => setShowThinking(!showThinking)}
            >
              <span className={`thinking-arrow ${showThinking ? 'open' : ''}`}>▶</span>
              <span>Thinking Process</span>
            </div>
            {showThinking && (
              <div className="thinking-content">
                {thinking}
              </div>
            )}
          </div>
        )}

        {/* Content Area */}
        {loading ? (
          <div className="loading-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        ) : (
          <div className="md-content-wrapper">
            <div 
              className="md-content"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
            />
            {isStreaming && <span className="streaming-cursor"></span>}
          </div>
        )}

        {/* Citations Footer */}
        {!isUser && citations.length > 0 && (
          <div className="citations-container">
            <div className="citations-label">
              <span></span>
              Grounded Sources
            </div>
            <div className="citations-list">
              {citations.map((cite, i) => (
                <a 
                  key={i}
                  href={cite.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="citation-chip"
                  title={cite.title}
                >
                  🌐 {cite.title}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Metadata Footer */}
        <div className="message-meta">
          <span>{time}</span>
          {!isUser && (
            <>
              <span>•</span>
              <span>BizIQ Analyst</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
