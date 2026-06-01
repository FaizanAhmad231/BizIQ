/**
 * Runs a pre-flight check using gemini-3.1-flash-lite to decide execution path:
 * 1. Which model to use (gemini-3.5-flash or gemini-2.5-pro)
 * 2. Whether Search Grounding is required (if the user asks about real-time/recent data)
 * 3. Whether Deep Thinking is required (if the question involves math, formulas, complex logic, or deep strategy)
 */
export const routeQuery = async (apiKey, query, conversationHistory, hasSources) => {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`;

    // Construct a concise version of conversation history for the router
    const shortHistory = conversationHistory.slice(-4).map(m => `${m.role.toUpperCase()}: ${m.content.slice(0, 100)}`).join('\n');

    const prompt = `You are a cognitive router for an advanced Business Intelligence assistant.
Analyze the user's latest query and decide the execution settings.

USER QUERY: "${query}"
SOURCE DOCUMENTS LOADED: ${hasSources ? 'YES' : 'NO'}
CONVERSATION SUMMARY:
${shortHistory}

    You must respond with a JSON object containing these exact keys:
    {
      "reasoning": "Brief 1-sentence explanation of your routing logic",
      "recommendedModel": "gemini-3.5-flash" or "gemini-3.1-flash-lite",
      "useSearch": true or false,
      "useThinking": true or false,
      "thinkingEffort": "low" or "medium" or "high" or "max" or "ultra_max_pro_giza_chizga"
    }

    Rules for your decision:
    1. "useSearch": Set to true if the query requires real-time facts, recent news (events in 2025/2026), current market rates, stock prices, or information outside a static knowledge cutoff. Set to false if it's about static economics theory, business frameworks (SWOT, Porter's), or questions fully answered by uploaded sources.
    2. "useThinking": Set to true if the query requires deep logic, multi-step math/financial calculations, detailed coding, structural valuations (DCF), strategic analysis, or troubleshooting. Set to false for simple definitions, summarization of text, translations, greetings, or formatting.
    3. "recommendedModel": Choose strictly between "gemini-3.5-flash" (for complex, highly detailed analyses, complex financial math, or logic-heavy coding) and "gemini-3.1-flash-lite" (for simple queries, summaries, translations, greetings, or basic definitions). Do NOT recommend any other models.
    4. "thinkingEffort": Select the cognitive depth required:
       - "low": For basic facts or single-step logic.
       - "medium": For standard business queries.
       - "high": For framework analyses (SWOT, Porter's).
       - "max": For detailed financial math or coding.
       - "ultra_max_pro_giza_chizga": For highly complex reasoning puzzles, deep capital structure analyses, or extreme troubleshooting.

    Output MUST be raw JSON. Do not wrap in markdown or backticks.`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Router failed with status: ${response.status}`);
    }

    const json = await response.json();
    const textResponse = json.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!textResponse) {
      throw new Error("Empty response from router model.");
    }

    const decision = JSON.parse(textResponse);
    return {
      reasoning: decision.reasoning || "Standard execution path.",
      recommendedModel: decision.recommendedModel || "gemini-3.5-flash",
      useSearch: !!decision.useSearch,
      useThinking: !!decision.useThinking,
      thinkingEffort: decision.thinkingEffort || "medium"
    };

  } catch (error) {
    console.error("Router error, falling back to defaults:", error);
    // Safe fallbacks in case of router API failure
    return {
      reasoning: "Router fallback active.",
      recommendedModel: "gemini-3.5-flash",
      useSearch: false,
      useThinking: true,
      thinkingEffort: "medium"
    };
  }
};
