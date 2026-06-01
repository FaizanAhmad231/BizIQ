import React from 'react';
import { UploadZone } from './UploadZone';
import { SourceItem } from './SourceItem';

export const Sidebar = ({
  sources,
  onFileLoaded,
  onRemoveSource,
  apiMode,
  setApiMode,
  apiKey,
  setApiKey,
  useSearch,
  setUseSearch,
  thinkingMode,
  setThinkingMode,
  thinkingEffort,
  setThinkingEffort,
  adaptiveRouting,
  setAdaptiveRouting,
  messages,
  onClearChat,
  onError,
  enableMcp,
  setEnableMcp,
  mcpPreset,
  setMcpPreset,
  mcpUrl,
  setMcpUrl,
  mcpName,
  setMcpName,
  mcpToken,
  setMcpToken
}) => {
  const responseCount = messages.filter((m) => m.role === 'assistant' || m.role === 'model').length;

  return (
    <aside className="sidebar">
      {/* Brand Logo Header */}
      <div className="sidebar-header">
        <div className="brand">
          <div className="brand-name">BIZIQ<span className="slash">/</span>INTEL</div>
          <div className="brand-sub">NotebookLM Business Analyst</div>
        </div>
        <div className="version-tag">v1.0</div>
      </div>

      {/* Main sidebar scroll area */}
      <div className="sidebar-scroll">
        
        {/* Source Management */}
        <div className="sidebar-section">
          <div className="section-label">
            <span>01</span> SOURCES
          </div>
          
          <UploadZone onFileLoaded={onFileLoaded} onError={onError} />
          
          {/* Crawl URL Tool */}
          <div className="url-crawler-container" style={{ marginTop: '14px', borderTop: '1px solid var(--border)', paddingTop: '14px' }}>
            <div className="form-label" style={{ marginBottom: '6px' }}>Crawl Web URL (Headless)</div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const urlInput = e.target.elements.urlInput;
              const url = urlInput.value.trim();
              if (!url) return;
              try {
                urlInput.disabled = true;
                const btn = e.target.querySelector('button');
                btn.disabled = true;
                const originalText = btn.innerText;
                btn.innerText = 'CRAWLING...';
                
                const response = await fetch(`http://localhost:3001/api/scrape?url=${encodeURIComponent(url)}`);
                if (!response.ok) {
                  throw new Error(`Crawl failed. Status: ${response.status}`);
                }
                const data = await response.json();
                if (data.error) {
                  throw new Error(data.error);
                }
                
                onFileLoaded({
                  id: `${url}-${Date.now()}`,
                  name: url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 30) + (url.length > 30 ? '...' : ''),
                  size: data.content.length,
                  text: data.content,
                  type: 'web'
                });
                urlInput.value = '';
              } catch (err) {
                onError(`Web Scraper: ${err.message}`);
              } finally {
                urlInput.disabled = false;
                const btn = e.target.querySelector('button');
                btn.disabled = false;
                btn.innerText = 'CRAWL';
              }
            }} style={{ display: 'flex', gap: '6px' }}>
              <input
                name="urlInput"
                type="url"
                className="form-input"
                placeholder="https://example.com/data"
                required
                style={{ flex: 1, fontSize: '12px', padding: '6px 8px' }}
              />
              <button
                type="submit"
                className="btn-export"
                style={{ padding: '6px 12px', fontSize: '11px', border: 'var(--stroke-bold) solid var(--black)', backgroundColor: 'var(--yellow)', color: 'var(--text-dark)' }}
              >
                CRAWL
              </button>
            </form>
          </div>
          
          <div style={{ marginTop: '16px' }}>
            <div className="form-label" style={{ marginBottom: '8px' }}>Active Documents ({sources.length})</div>
            <div className="source-list">
              {sources.length === 0 ? (
                <div className="empty-sources">No sources loaded yet.</div>
              ) : (
                sources.map((src) => (
                  <SourceItem 
                    key={src.id} 
                    source={src} 
                    onRemove={onRemoveSource} 
                  />
                ))
              )}
            </div>
          </div>
        </div>

        {/* System Settings */}
        <div className="sidebar-section">
          <div className="section-label">
            <span>02</span> ANALYST SETTINGS
          </div>

          <div className="settings-group">
            {/* API Mode */}
            <div className="form-field">
              <label className="form-label" htmlFor="api-mode-select">AI Platform</label>
              <select
                id="api-mode-select"
                className="form-select"
                value={apiMode}
                onChange={(e) => setApiMode(e.target.value)}
              >
                <option value="gemini">Google Gemini</option>
                <option value="deep-research">Gemini Deep Research</option>
                <option value="anthropic">Anthropic Claude</option>
              </select>
            </div>

            {/* API Key */}
            <div className="form-field">
              <label className="form-label" htmlFor="api-key-input">
                {apiMode === 'anthropic' ? 'Claude API Key' : 'Gemini API Key'}
              </label>
              <input
                id="api-key-input"
                type="password"
                className="form-input"
                placeholder="Enter API Key..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>

            {/* Remote MCP Tool Config for Deep Research */}
            {apiMode === 'deep-research' && (
              <div className="mcp-config-box" style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="toggle-field">
                  <span className="form-label" style={{ color: 'var(--yellow)' }}>🔌 Remote MCP Search Tool</span>
                  <label className="toggle-container">
                    <input
                      type="checkbox"
                      checked={enableMcp}
                      onChange={(e) => setEnableMcp(e.target.checked)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                {enableMcp && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                    <div className="form-field">
                      <label className="form-label" htmlFor="mcp-name-input">Server Name</label>
                      <input
                        id="mcp-name-input"
                        type="text"
                        className="form-input"
                        placeholder="e.g. web-search-prime"
                        value={mcpName}
                        onChange={(e) => setMcpName(e.target.value)}
                      />
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="mcp-url-input">Server URL</label>
                      <input
                        id="mcp-url-input"
                        type="url"
                        className="form-input"
                        placeholder="https://..."
                        value={mcpUrl}
                        onChange={(e) => setMcpUrl(e.target.value)}
                      />
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="mcp-token-input">
                        Authorization Header Token
                      </label>
                      <input
                        id="mcp-token-input"
                        type="password"
                        className="form-input"
                        placeholder="Paste authorization token..."
                        value={mcpToken}
                        onChange={(e) => setMcpToken(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}



            {/* Search Grounding (Gemini Only) */}
            {apiMode === 'gemini' && (
              <>
                {/* Adaptive Routing */}
                <div className="toggle-field">
                  <span className="form-label" style={{ color: 'var(--yellow)' }}>🧠 Adaptive Routing</span>
                  <label className="toggle-container">
                    <input
                      type="checkbox"
                      checked={adaptiveRouting}
                      onChange={(e) => setAdaptiveRouting(e.target.checked)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="toggle-field" style={{ opacity: adaptiveRouting ? 0.5 : 1 }}>
                  <span className="form-label">
                    Web Search Grounding {adaptiveRouting && <span style={{ fontSize: '9px', color: 'var(--yellow)' }}>(Auto)</span>}
                  </span>
                  <label className="toggle-container">
                    <input
                      type="checkbox"
                      checked={adaptiveRouting ? false : useSearch}
                      disabled={adaptiveRouting}
                      onChange={(e) => setUseSearch(e.target.checked)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>


                {/* Deep Thinking (Gemini Only) */}
                <div className="toggle-field" style={{ opacity: adaptiveRouting ? 0.5 : 1 }}>
                  <span className="form-label">
                    Deep Thinking Mode {adaptiveRouting && <span style={{ fontSize: '9px', color: 'var(--yellow)' }}>(Auto)</span>}
                  </span>
                  <label className="toggle-container">
                    <input
                      type="checkbox"
                      checked={adaptiveRouting ? false : thinkingMode}
                      disabled={adaptiveRouting}
                      onChange={(e) => setThinkingMode(e.target.checked)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                {/* Thinking Effort Level Select */}
                {((!adaptiveRouting && thinkingMode) || adaptiveRouting) && (
                  <div className="form-field" style={{ marginTop: '4px', opacity: adaptiveRouting ? 0.5 : 1 }}>
                    <label className="form-label" htmlFor="thinking-effort-select">
                      Thinking Effort {adaptiveRouting && <span style={{ fontSize: '9px', color: 'var(--yellow)' }}>(Auto)</span>}
                    </label>
                    <select
                      id="thinking-effort-select"
                      className="form-select"
                      value={thinkingEffort}
                      disabled={adaptiveRouting}
                      onChange={(e) => setThinkingEffort(e.target.value)}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="max">Max</option>
                      <option value="ultra_max_pro_giza_chizga">Ultra Max Pro Giza Chizga</option>
                    </select>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      </div>

      {/* Footer Stats & Clear Chat */}
      <footer className="sidebar-footer">
        <div className="stats-row">
          <span>Sources Loaded:</span>
          <strong>{sources.length}</strong>
        </div>
        <div className="stats-row">
          <span>Analyses Generated:</span>
          <strong>{responseCount}</strong>
        </div>
        {messages.length > 0 && (
          <button className="btn-clear" onClick={onClearChat} style={{ marginTop: '8px' }}>
            Clear Chat
          </button>
        )}
      </footer>
    </aside>
  );
};
