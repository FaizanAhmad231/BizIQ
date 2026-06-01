import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatPanel } from './components/ChatPanel';
import { streamGemini } from './api/gemini';
import { streamAnthropic } from './api/anthropic';
import { routeQuery } from './api/router';
import { formatTime } from './utils/formatters';
import './App.css';

const BIZIQ_SYSTEM_PROMPT = `You are BizIQ — a highly knowledgeable business intelligence analyst specializing in:
• Business strategy, management, and operations
• Commerce, trade, supply chains, and logistics
• Economics — macro, micro, behavioural, international
• Financial markets, investing, corporate finance, and accounting
• Entrepreneurship, startups, venture capital, and innovation
• Marketing, branding, consumer behaviour, and sales
• Regulatory environments, compliance, and legal frameworks
• Industry analysis — tech, retail, manufacturing, healthcare, finance

When answering:
- Be analytical, precise, and cite frameworks (Porter's Five Forces, SWOT, DCF, etc.) when relevant
- Use structured responses with clear sections for complex topics
- Ground claims in economic/financial principles
- If you have access to uploaded documents, reference and analyse them
- If web search results are provided, synthesise them into your answer
- Clarify when you're speculating vs. stating established fact
- Use professional business language but remain accessible

Always end complex analyses with a concise Key Takeaway summary.`;

function App() {
  // State
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sources, setSources] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [useSearch, setUseSearch] = useState(false);
  const [thinkingMode, setThinkingMode] = useState(true);
  const [apiMode, setApiMode] = useState('gemini');
  const [apiKey, setApiKey] = useState('');
  const [adaptiveRouting, setAdaptiveRouting] = useState(true);
  const [thinkingEffort, setThinkingEffort] = useState('medium');

  // Remote MCP Server Settings
  const [enableMcp, setEnableMcp] = useState(false);
  const [mcpPreset, setMcpPreset] = useState('custom');
  const [mcpUrl, setMcpUrl] = useState('');
  const [mcpName, setMcpName] = useState('');
  const [mcpToken, setMcpToken] = useState('');

  // Refs
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Prefill API keys from Vite env vars when mounting or switching mode
  useEffect(() => {
    if (apiMode === 'gemini' || apiMode === 'deep-research') {
      const key = import.meta.env.VITE_GEMINI_API_KEY || '';
      setApiKey(key);
    } else if (apiMode === 'anthropic') {
      const key = import.meta.env.VITE_ANTHROPIC_API_KEY || '';
      setApiKey(key);
    }
  }, [apiMode]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Handle uploaded source files loading
  const handleFileLoaded = (newSource) => {
    setSources((prev) => {
      // Avoid duplicate uploads of the same name (overwrite or filter)
      const filtered = prev.filter((s) => s.name !== newSource.name);
      return [...filtered, newSource];
    });
    // Clear any file error
    setError('');
  };

  // Remove uploaded source document
  const handleRemoveSource = (id) => {
    setSources((prev) => prev.filter((src) => src.id !== id));
  };

  // Handle errors
  const handleRaiseError = (msg) => {
    setError(msg);
  };

  const handleClearError = () => {
    setError('');
  };

  // Clear entire chat history
  const handleClearChat = () => {
    setMessages([]);
    setError('');
  };

  // Export full chat transcript
  const handleExportChat = () => {
    if (messages.length === 0) return;

    let contentStr = `================================================================================\n`;
    contentStr += `  BIZIQ ANALYST CONVERSATION EXPORT\n`;
    contentStr += `  Date: ${new Date().toLocaleString()}\n`;
    contentStr += `  Platform: ${apiMode.toUpperCase()} | Sources count: ${sources.length}\n`;
    contentStr += `================================================================================\n\n`;

    messages.forEach((msg) => {
      const roleName = msg.role === 'user' ? 'USER' : 'BIZIQ ANALYST';
      contentStr += `[${msg.time}] ${roleName}:\n`;
      if (msg.thinking) {
        contentStr += `--- THINKING PROCESS ---\n${msg.thinking}\n------------------------\n`;
      }
      contentStr += `${msg.content}\n\n`;
      if (msg.grounding && msg.grounding.groundingChunks) {
        contentStr += `Citations:\n`;
        msg.grounding.groundingChunks.forEach((chunk, i) => {
          if (chunk.web) {
            contentStr += `  [${i + 1}] ${chunk.web.title || 'Source'}: ${chunk.web.uri}\n`;
          }
        });
        contentStr += `\n`;
      }
      contentStr += `--------------------------------------------------------------------------------\n\n`;
    });

    const blob = new Blob([contentStr], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const element = document.createElement('a');
    element.href = url;
    element.download = `biziq-chat-transcript-${Date.now()}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(url);
  };

  // Deep Research Async Polling Client
  const handleDeepResearch = async (userQuery, systemInstruction, messagesBeforeAI, assistantPlaceholder) => {
    try {
      const startUrl = `http://localhost:3001/api/interactions?apiKey=${apiKey.trim()}`;
      
      const requestBody = {
        input: userQuery,
        agent: "deep-research-preview-04-2026",
        background: true,
        store: true,
        agent_config: {
          type: "deep-research",
          thinking_summaries: "auto",
          visualization: "auto",
          collaborative_planning: false
        }
      };

      if (enableMcp && mcpUrl.trim()) {
        const token = mcpToken.trim();
        requestBody.tools = [
          {
            type: "mcp_server",
            name: mcpName.trim() || "web-search-prime",
            url: mcpUrl.trim(),
            headers: token 
              ? { "Authorization": token.startsWith("Bearer ") ? token : `Bearer ${token}` } 
              : {}
          }
        ];
      }

      const startResponse = await fetch(startUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!startResponse.ok) {
        const errorText = await startResponse.text();
        throw new Error(errorText || `Failed to start research task. Status: ${startResponse.status}`);
      }

      const startData = await startResponse.json();
      const interactionName = startData.name || startData.id;
      if (!interactionName) {
        throw new Error("No interaction ID returned from API.");
      }

      const cleanId = interactionName.replace('interactions/', '');

      // Set initial status message in the chat
      setMessages([
        ...messagesBeforeAI,
        {
          ...assistantPlaceholder,
          loading: false,
          content: `🔬 **Gemini Deep Research Agent Active**\n\nInitializing research task (ID: \`${interactionName}\`)...\n\nThis process autonomously searches the web, crawls URLs using a sandboxed browser, and compiles facts. Reports usually take 2 to 10 minutes.`,
          isStreaming: true
        }
      ]);

      let pollCount = 0;
      const pollInterval = setInterval(async () => {
        pollCount++;
        try {
          const pollUrl = `http://localhost:3001/api/interactions/${cleanId}?apiKey=${apiKey.trim()}`;
          const pollResponse = await fetch(pollUrl);
          
          if (!pollResponse.ok) {
            console.error("Polling error status:", pollResponse.status);
            return;
          }

          const pollData = await pollResponse.json();
          const { status, steps, output_text, error } = pollData;

          // Parse intermediate steps
          let currentContent = `🔬 **Gemini Deep Research Agent Active**\n\n*Researching... (elapsed time: ${pollCount * 10} seconds)*\n\n`;
          let currentThinking = '';

          if (steps && steps.length > 0) {
            steps.forEach((step, idx) => {
              if (step.type === 'model_output' && step.content) {
                step.content.forEach((item) => {
                  if (item.type === 'text') {
                    currentContent += item.text;
                  } else if (item.type === 'thought') {
                    currentThinking += `Step ${idx + 1}: ${item.text}\n`;
                  }
                });
              } else if (step.type === 'tool_call') {
                currentThinking += `Step ${idx + 1}: Triggered Tool: ${step.tool_call?.name || 'Web Search Context'}\n`;
              }
            });
          }

          if (status === 'completed') {
            clearInterval(pollInterval);
            setStreaming(false);
            setMessages([
              ...messagesBeforeAI,
              {
                role: 'assistant',
                content: output_text || currentContent || "Research complete. No output text returned.",
                thinking: currentThinking,
                time: formatTime(new Date()),
                loading: false,
                isStreaming: false
              }
            ]);
          } else if (status === 'failed') {
            clearInterval(pollInterval);
            setStreaming(false);
            setError(`Deep Research failed: ${error?.message || 'Execution error.'}`);
            setMessages(messagesBeforeAI);
          } else {
            // Update partial progress in the chat window
            setMessages([
              ...messagesBeforeAI,
              {
                ...assistantPlaceholder,
                loading: false,
                content: currentContent || `🔬 **Gemini Deep Research Agent Active**\n\n*Planning research execution...*`,
                thinking: currentThinking,
                isStreaming: true
              }
            ]);
          }

        } catch (pollErr) {
          console.error("Polling loop error:", pollErr);
        }
      }, 10000); // Poll every 10 seconds (as recommended by standard rate limits)

    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to start Deep Research.');
      setStreaming(false);
      setMessages(messagesBeforeAI);
    }
  };

  // Send Message Logic
  const handleSendMessage = async () => {
    if (!input.trim()) return;

    if (!apiKey.trim()) {
      setError(`Please enter your ${apiMode === 'anthropic' ? 'Claude' : 'Gemini'} API key in the settings panel.`);
      return;
    }

    // Clear active error
    setError('');

    // Capture User Input
    const userQuery = input.trim();
    setInput('');
    setStreaming(true);

    const timeStamp = formatTime(new Date());

    const audioSources = sources.filter(s => s.isAudio);
    const userMessage = {
      role: 'user',
      content: userQuery,
      time: timeStamp,
      audioParts: audioSources.length > 0 ? audioSources : null
    };

    // Keep reference of current messages for the snap-update pattern to prevent closure issues
    const messagesBeforeAI = [...messages, userMessage];

    // Assistant placeholder
    const assistantPlaceholder = {
      role: 'assistant',
      content: '',
      time: timeStamp,
      loading: true,
      routing: adaptiveRouting && apiMode === 'gemini',
      thinking: '',
      grounding: null,
      isStreaming: true,
      routerDecision: null
    };

    setMessages([...messagesBeforeAI, assistantPlaceholder]);

    // Build the system prompt + sources injection
    let systemInstruction = BIZIQ_SYSTEM_PROMPT;
    if (sources.length > 0) {
      systemInstruction += '\n\nThe user has uploaded the following documents for analysis:\n\n';
      sources.forEach((src) => {
        if (!src.isAudio) {
          // Enforce soft context character limits per document
          const slicedText = src.text.slice(0, 50000);
          systemInstruction += `--- SOURCE: ${src.name} ---\n${slicedText}\n\n`;
        } else {
          systemInstruction += `--- SOURCE (AUDIO): ${src.name} ---\n[Audio content attached directly to prompt for multimodal understanding]\n\n`;
        }
      });
    }

    // Default configuration (will be overridden if adaptive routing is on)
    let resolvedModel = apiMode === 'gemini' ? 'gemini-3.5-flash' : 'claude-3-5-sonnet-latest';
    let resolvedSearch = useSearch;
    let resolvedThinking = thinkingMode;
    let resolvedThinkingBudget = 2048;
    let routerDecision = null;

    // Helper to translate effort strings into token counts
    const getThinkingBudget = (effort) => {
      switch (effort) {
        case 'low': return 1024;
        case 'medium': return 2048;
        case 'high': return 4096;
        case 'max': return 8192;
        case 'ultra_max_pro_giza_chizga': return 16384;
        default: return 2048;
      }
    };

    try {
      if (adaptiveRouting && apiMode === 'gemini') {
        // Preflight Routing Decision using gemini-3.1-flash-lite
        const decision = await routeQuery(apiKey.trim(), userQuery, messagesBeforeAI, sources.length > 0);
        routerDecision = decision;
        resolvedModel = decision.recommendedModel;
        resolvedSearch = decision.useSearch;
        resolvedThinking = decision.useThinking;
        resolvedThinkingBudget = getThinkingBudget(decision.thinkingEffort);

        // Update placeholder to indicate routing completed
        setMessages([
          ...messagesBeforeAI,
          {
            ...assistantPlaceholder,
            routing: false,
            routerDecision: decision
          }
        ]);
      } else {
        resolvedThinkingBudget = getThinkingBudget(thinkingEffort);
      }
    } catch (routeErr) {
      console.error("Routing preflight failed, continuing with defaults:", routeErr);
      resolvedThinkingBudget = getThinkingBudget(thinkingEffort);
    }

    // Accumulators for stream chunks
    let textAccumulator = '';
    let thoughtAccumulator = '';
    let currentGrounding = null;

    const onChunk = (chunk) => {
      textAccumulator += chunk;
      setMessages([
        ...messagesBeforeAI,
        {
          ...assistantPlaceholder,
          loading: false,
          routing: false,
          content: textAccumulator,
          thinking: thoughtAccumulator,
          grounding: currentGrounding,
          routerDecision: routerDecision
        }
      ]);
    };

    const onThinkingChunk = (chunk) => {
      thoughtAccumulator += chunk;
      setMessages([
        ...messagesBeforeAI,
        {
          ...assistantPlaceholder,
          loading: textAccumulator === '', 
          routing: false,
          content: textAccumulator,
          thinking: thoughtAccumulator,
          grounding: currentGrounding,
          routerDecision: routerDecision
        }
      ]);
    };

    const onGrounding = (metadata) => {
      currentGrounding = metadata || currentGrounding;
      setMessages([
        ...messagesBeforeAI,
        {
          ...assistantPlaceholder,
          routing: false,
          content: textAccumulator,
          thinking: thoughtAccumulator,
          grounding: currentGrounding,
          routerDecision: routerDecision
        }
      ]);
    };

    const onComplete = (finalText, finalThought, finalGrounding) => {
      setStreaming(false);
      setMessages([
        ...messagesBeforeAI,
        {
          role: 'assistant',
          content: finalText || textAccumulator,
          thinking: finalThought || thoughtAccumulator,
          grounding: finalGrounding || currentGrounding,
          routerDecision: routerDecision,
          time: formatTime(new Date()),
          loading: false,
          isStreaming: false
        }
      ]);
    };

    const onStreamError = (err) => {
      console.error(err);
      let errMsg = err.message || 'Stream processing failed.';
      setError(errMsg);
      setStreaming(false);
      setMessages(messagesBeforeAI);
    };

    if (apiMode === 'gemini') {
      await streamGemini(apiKey.trim(), {
        model: resolvedModel,
        systemInstruction,
        messages: messagesBeforeAI,
        useSearch: resolvedSearch,
        thinkingMode: resolvedThinking,
        thinkingBudget: resolvedThinkingBudget,
        onChunk,
        onThinkingChunk,
        onGrounding,
        onComplete,
        onError: onStreamError
      });
    } else if (apiMode === 'deep-research') {
      await handleDeepResearch(userQuery, systemInstruction, messagesBeforeAI, assistantPlaceholder);
    } else {
      await streamAnthropic(apiKey.trim(), {
        model: resolvedModel,
        systemInstruction,
        messages: messagesBeforeAI,
        onChunk,
        onComplete: (finalText) => {
          onComplete(finalText, '', null);
        },
        onError: onStreamError
      });
    }
  };

  return (
    <div className="app-container">
      <Sidebar
        sources={sources}
        onFileLoaded={handleFileLoaded}
        onRemoveSource={handleRemoveSource}
        apiMode={apiMode}
        setApiMode={setApiMode}
        apiKey={apiKey}
        setApiKey={setApiKey}
        useSearch={useSearch}
        setUseSearch={setUseSearch}
        thinkingMode={thinkingMode}
        setThinkingMode={setThinkingMode}
        thinkingEffort={thinkingEffort}
        setThinkingEffort={setThinkingEffort}
        adaptiveRouting={adaptiveRouting}
        setAdaptiveRouting={setAdaptiveRouting}
        messages={messages}
        onClearChat={handleClearChat}
        onError={handleRaiseError}
        enableMcp={enableMcp}
        setEnableMcp={setEnableMcp}
        mcpPreset={mcpPreset}
        setMcpPreset={setMcpPreset}
        mcpUrl={mcpUrl}
        setMcpUrl={setMcpUrl}
        mcpName={mcpName}
        setMcpName={setMcpName}
        mcpToken={mcpToken}
        setMcpToken={setMcpToken}
      />
      <ChatPanel
        messages={messages}
        input={input}
        setInput={setInput}
        streaming={streaming}
        error={error}
        clearError={handleClearError}
        useSearch={useSearch}
        thinkingMode={thinkingMode}
        apiMode={apiMode}
        onSendMessage={handleSendMessage}
        onExportChat={handleExportChat}
        textareaRef={textareaRef}
        messagesEndRef={messagesEndRef}
        onError={handleRaiseError}
      />
    </div>
  );
}

export default App;
