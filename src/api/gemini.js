/**
 * Streams responses from Google Gemini API using Server-Sent Events (SSE).
 * Maps roles user -> user, assistant -> model.
 * Handles search grounding tools and extracts citation metadata.
 */
export const streamGemini = async (apiKey, {
  model = 'gemini-3.5-flash',
  systemInstruction,
  messages,
  useSearch = false,
  thinkingMode = false,
  thinkingBudget = 2048,
  onChunk,
  onThinkingChunk,
  onGrounding,
  onComplete,
  onError
}) => {
  try {
    // 1. Format the conversation history for Gemini
    // Gemini roles must alternate user -> model -> user -> model.
    // The first role must be 'user'.
    const contents = [];
    
    // Track last added role to ensure strict alternation
    let lastRole = null;
    
    messages.forEach((msg) => {
      let role = msg.role === 'assistant' ? 'model' : 'user';
      
      const parts = [];
      if (msg.content) {
        parts.push({ text: msg.content });
      }
      
      if (msg.audioParts && msg.audioParts.length > 0) {
        msg.audioParts.forEach(audio => {
          parts.push({
            inlineData: {
              mimeType: audio.mimeType || `audio/${audio.type}`,
              data: audio.audioData
            }
          });
        });
      }
      
      if (parts.length === 0) {
        parts.push({ text: '' });
      }
      
      // If consecutive roles are identical, we merge their content or adjust
      if (role === lastRole) {
        if (contents.length > 0) {
          const lastContent = contents[contents.length - 1];
          const textPart = lastContent.parts.find(p => p.text !== undefined);
          if (textPart) {
            textPart.text += '\n\n' + msg.content;
          } else if (msg.content) {
            lastContent.parts.unshift({ text: msg.content });
          }
          
          if (msg.audioParts && msg.audioParts.length > 0) {
            msg.audioParts.forEach(audio => {
              lastContent.parts.push({
                inlineData: {
                  mimeType: audio.mimeType || `audio/${audio.type}`,
                  data: audio.audioData
                }
              });
            });
          }
        }
      } else {
        contents.push({
          role: role,
          parts: parts
        });
        lastRole = role;
      }
    });

    // Enforce first message is 'user'
    if (contents.length > 0 && contents[0].role !== 'user') {
      contents.shift(); // remove the non-user prefix
    }

    if (contents.length === 0) {
      throw new Error("No conversation history available.");
    }

    // 2. Build Request Body
    const requestBody = {
      contents: contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096
      }
    };

    // Add System Instruction
    if (systemInstruction) {
      requestBody.system_instruction = {
        parts: [{ text: systemInstruction }]
      };
    }

    // Add Google Search tool if enabled
    if (useSearch) {
      requestBody.tools = [{ google_search: {} }];
    }

    // Configure thinking budget if enabled (supported on gemini-2.5-pro, gemini-3.5-flash etc.)
    if (thinkingMode && thinkingBudget > 0) {
      requestBody.generationConfig.thinkingConfig = {
        thinkingBudget: thinkingBudget
      };
    } else {
      // For models that support turning off thinking, we can set thinkingBudget to 0
      requestBody.generationConfig.thinkingConfig = {
        thinkingBudget: 0
      };
    }

    // 3. API URL
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`;

    // 4. Fetch call
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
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
      }
      
      throw new Error(message);
    }

    // 5. Read stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulatedText = '';
    let accumulatedThought = '';
    let groundingMetadata = null;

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
            const candidate = parsed.candidates?.[0];
            
            // Extract grounding metadata if present
            if (candidate?.groundingMetadata) {
              groundingMetadata = candidate.groundingMetadata;
              if (onGrounding) {
                onGrounding(groundingMetadata);
              }
            }

            const parts = candidate?.content?.parts;
            if (parts && parts.length > 0) {
              for (const part of parts) {
                // In Gemini 2.5/3.5, parts can have a 'thought' flag, or it's mapped to a thought text block.
                // We check if the part is marked as thought or if it is the first part in thinking mode.
                if (part.thought === true) {
                  const thoughtText = part.text || '';
                  accumulatedThought += thoughtText;
                  if (onThinkingChunk) {
                    onThinkingChunk(thoughtText);
                  }
                } else if (part.text) {
                  const text = part.text;
                  accumulatedText += text;
                  if (onChunk) {
                    onChunk(text);
                  }
                }
              }
            }
          } catch (e) {
            console.error('Failed to parse SSE JSON line:', e, dataStr);
          }
        }
      }
    }

    // Final clean up and call complete callback
    if (onComplete) {
      onComplete(accumulatedText, accumulatedThought, groundingMetadata);
    }

  } catch (error) {
    if (onError) {
      onError(error);
    } else {
      console.error(error);
    }
  }
};
