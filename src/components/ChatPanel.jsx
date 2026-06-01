import React, { useEffect, useState, useRef } from 'react';
import { MessageBubble } from './MessageBubble';
import { WelcomeScreen } from './WelcomeScreen';

export const ChatPanel = ({
  messages,
  input,
  setInput,
  streaming,
  error,
  clearError,
  useSearch,
  thinkingMode,
  apiMode,
  onSendMessage,
  onExportChat,
  textareaRef,
  messagesEndRef,
  onError
}) => {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const baseTextRef = useRef('');

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (e) => {
        let accumulatedFinal = '';
        let interim = '';
        
        for (let i = 0; i < e.results.length; i++) {
          const result = e.results[i];
          const text = result[0].transcript;
          if (result.isFinal) {
            accumulatedFinal += text;
          } else {
            interim += text;
          }
        }
        
        let currentText = baseTextRef.current;
        const speechPart = (accumulatedFinal + interim).trim();
        
        if (speechPart) {
          const needsSpace = currentText.length > 0 && !/\s$/.test(currentText);
          setInput(currentText + (needsSpace ? ' ' : '') + speechPart);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (e) => {
        console.error("Speech recognition error:", e.error, e);
        setIsListening(false);
        
        let errorMsg = "";
        switch (e.error) {
          case 'not-allowed':
            errorMsg = "Microphone access blocked. Please enable microphone permissions in your browser settings.";
            break;
          case 'audio-capture':
            errorMsg = "No microphone detected. Please connect a microphone and try again.";
            break;
          case 'no-speech':
            // Suppress warning banner for silence timeouts to avoid disrupting the user experience
            console.warn("Speech Recognition: Silence detected.");
            return;
          case 'network':
            errorMsg = "Network error occurred during speech recognition. Please verify your connection.";
            break;
          default:
            errorMsg = `Speech recognition issue: ${e.error || 'Unknown event'}`;
        }
        if (onError && errorMsg) {
          onError(errorMsg);
        }
      };

      recognitionRef.current = rec;
    }
  }, [setInput, SpeechRecognition, onError]);

  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      baseTextRef.current = input;
      recognitionRef.current.start();
      setIsListening(true);
    }
  };
  
  // Auto-resize textarea height when input changes
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`;
    }
  }, [input, textareaRef]);

  // Handle key press (Enter sends, Shift+Enter new line)
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !streaming) {
      onSendMessage();
    }
  };

  const handleSuggestionClick = (prompt) => {
    setInput(prompt);
    // Focus the textarea
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div className="chat-panel">
      {/* Background Graphic Decor */}
      <div className="danzan-bg-logo">DANZAN</div>
      <div className="danzan-bg-kanji">断</div>

      {/* Header */}
      <header className="chat-header">
        <div className="chat-title-group">
          <span className="chat-title">BIZIQ CHAT INTERACTIVE</span>
          <div className="badge-row">
            {useSearch && apiMode === 'gemini' && (
              <span className="badge badge-grounding">Live Search</span>
            )}
            {thinkingMode && apiMode === 'gemini' && (
              <span className="badge badge-thinking">Deep Thinking</span>
            )}
          </div>
        </div>
        {messages.length > 0 && (
          <button className="btn-export" onClick={onExportChat}>
            Download Chat
          </button>
        )}
      </header>

      {/* Messages */}
      <div className="messages-container">
        {messages.length === 0 ? (
          <WelcomeScreen onSuggestionClick={handleSuggestionClick} />
        ) : (
          messages.map((msg, index) => (
            <MessageBubble key={index} message={msg} />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <footer className="input-area">
        <div className="input-container-wrapper">
          {/* Error Banner */}
          {error && (
            <div className="error-banner">
              <div className="error-content">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
              <button className="error-close" onClick={clearError}>×</button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="input-box">
            <textarea
              ref={textareaRef}
              rows="1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={streaming ? "Generating analyst response..." : "Ask a business intelligence or finance question..."}
              disabled={streaming}
            />
            <div className="input-controls">
              <div className="input-info-tags">
                <span className="input-info-tag">{apiMode.toUpperCase()} MODE</span>
                {streaming && <span className="input-info-tag blink-dot">STREAMING</span>}
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {SpeechRecognition && (
                  <button
                    type="button"
                    className={`btn-mic ${isListening ? 'listening' : ''}`}
                    onClick={toggleListening}
                    title={isListening ? "Listening... Click to stop" : "Voice-to-Text"}
                    disabled={streaming}
                  >
                    {isListening ? '🎙️' : '🎤'}
                  </button>
                )}
                <button 
                  type="submit" 
                  className="btn-send"
                  disabled={!input.trim() || streaming}
                >
                  {streaming ? '⏳' : '↑'}
                </button>
              </div>
            </div>
          </form>
          <div className="disclaimer">
            BizIQ AI can make mistakes. Verify critical financial calculations and business data.
          </div>
        </div>
      </footer>
    </div>
  );
};
