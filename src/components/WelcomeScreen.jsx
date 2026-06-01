import React from 'react';
import { SuggestionCard } from './SuggestionCard';

export const WelcomeScreen = ({ onSuggestionClick }) => {
  const suggestions = [
    {
      topic: "Market Trends",
      prompt: "Analyze the impact of generative AI on retail industry profit margins over the next 5 years."
    },
    {
      topic: "Valuation",
      prompt: "Explain how to perform a Discounted Cash Flow (DCF) valuation for a SaaS startup and list key assumptions."
    },
    {
      topic: "Frameworks",
      prompt: "How can a company apply Porter's Five Forces to evaluate entry into the electric vehicle charging market?"
    },
    {
      topic: "Macro Economics",
      prompt: "What are the primary mechanisms by which rising central bank interest rates curb inflation, and what are the trade-offs?"
    },
    {
      topic: "Finance Theory",
      prompt: "Compare and contrast the Modigliani-Miller theorem with trade-off theory regarding optimal corporate capital structures."
    },
    {
      topic: "Supply Chain",
      prompt: "How should a multinational manufacturing firm optimize its supply chain to mitigate geopolitical risk in East Asia?"
    }
  ];

  return (
    <div className="welcome-screen">
      <div className="welcome-header">
        <div className="welcome-eyebrow">Intel Grounding Station</div>
        <h1 className="welcome-title">
          BIZIQ <em style={{ fontStyle: 'normal' }}>断/斬</em>
        </h1>
        <p className="welcome-sub">Domain-specialist business analyst. Grounded in your documents & live web data.</p>
      </div>

      <div className="suggestions-grid">
        {suggestions.map((s, idx) => (
          <SuggestionCard 
            key={idx}
            topic={s.topic}
            prompt={s.prompt}
            onClick={onSuggestionClick}
          />
        ))}
      </div>
    </div>
  );
};
