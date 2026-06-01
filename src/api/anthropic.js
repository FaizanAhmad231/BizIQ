/**
 * Streams responses from Anthropic Claude API using Server-Sent Events (SSE).
 * Maps roles user -> user, assistant -> assistant.
 * Injects system prompt as a top-level field.
 */
export const streamAnthropic = async (apiKey, {
  model = 'claude-3-5-sonnet-latest',
  systemInstruction,
  messages,
  onChunk,
  onComplete,
  onError
}) => {
  try {
    // 1. Format the conversation history for Claude
    // Claude roles must alternate user -> assistant -> user -> assistant.
    // System prompt is passed in the root parameter "system".
    const contents = [];
    let lastRole = null;

    messages.forEach((msg) => {
      const role = msg.role === 'model' ? 'assistant' : msg.role;
      
      // Strict role alternation check
      if (role === lastRole) {
        if (contents.length > 0) {
          contents[contents.length - 1].content += '\n\n' + msg.content;
        }
      } else {
        contents.push({
          role: role,
          content: msg.content
        });
        lastRole = role;
      }
    });

    // Enforce first message is 'user'
    if (contents.length > 0 && contents[0].role !== 'user') {
      contents.shift();
    }

    if (contents.length === 0) {
      throw new Error("No conversation history available.");
    }

    // 2. Request body
    const requestBody = {
      model: model,
      max_tokens: 4096,
      stream: true,
      messages: contents
    };

    if (systemInstruction) {
      requestBody.system = systemInstruction;
    }

    const url = 'http://localhost:3001/api/anthropic';

    // 3. Fetch call through local proxy to avoid CORS
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorJson;
      try {
        errorJson = JSON.parse(errorText);
      } catch (e) {
        errorJson = null;
      }

      const status = response.status;
      let message = `API Error ${status}`;
      if (errorJson && errorJson.error && errorJson.error.message) {
        message = errorJson.error.message;
      } else if (status === 0 || status === 405) {
        message = "CORS Error: Direct browser access to Anthropic API is blocked by Claude's security policy. Please run this through a backend proxy or use Gemini.";
      }
      
      throw new Error(message);
    }

    // 4. Read stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulatedText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // keep partial line in buffer

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('data: ')) {
          const dataStr = trimmed.slice(6);
          if (dataStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
              const text = parsed.delta.text;
              accumulatedText += text;
              if (onChunk) {
                onChunk(text);
              }
            }
          } catch (e) {
            // Ignore parse errors on other event types like message_start
          }
        }
      }
    }

    if (onComplete) {
      onComplete(accumulatedText);
    }

  } catch (error) {
    if (onError) {
      onError(error);
    } else {
      console.error(error);
    }
  }
};
