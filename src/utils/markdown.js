/**
 * A regex-based markdown to HTML renderer.
 * Formats basic markdown syntax into safe HTML.
 * Includes support for headers, bold, italics, blockquotes, lists, code blocks, tables, and paragraphs.
 */
export const renderMarkdown = (markdown) => {
  if (!markdown) return '';

  // 1. Escape HTML to prevent XSS, but preserve markdown syntax
  let html = markdown
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // 2. Parse Fenced Code Blocks: ```lang\ncode\n```
  html = html.replace(
    /```(\w*)\n([\s\S]*?)```/g,
    (_, lang, code) => {
      const languageClass = lang ? `class="language-${lang}"` : '';
      return `<pre class="code-block-wrapper"><div class="code-block-header">${lang || 'code'}</div><code ${languageClass}>${code.trim()}</code></pre>`;
    }
  );

  // 3. Parse Tables
  // Simple table parser for lines like | Col 1 | Col 2 | and |---|---|
  const lines = html.split('\n');
  let tableLines = [];
  let tableStartIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      if (tableStartIndex === -1) {
        tableStartIndex = i;
      }
      tableLines.push(line);
    } else {
      if (tableStartIndex !== -1) {
        // Process table block
        if (tableLines.length >= 2 && tableLines[1].includes('-')) {
          const headers = tableLines[0].split('|').map(s => s.trim()).filter(Boolean);
          const rows = tableLines.slice(2).map(r => r.split('|').map(s => s.trim()).filter(s => s !== ''));
          const tableHtml = renderTableHtml(headers, rows);
          
          // Replace start index with table HTML
          lines[tableStartIndex] = tableHtml;
          // Clear all other lines in the table block
          for (let j = tableStartIndex + 1; j < i; j++) {
            lines[j] = '';
          }
        }
        // Reset state
        tableStartIndex = -1;
        tableLines = [];
      }
    }
  }

  // Handle table at the end of the text
  if (tableStartIndex !== -1) {
    if (tableLines.length >= 2 && tableLines[1].includes('-')) {
      const headers = tableLines[0].split('|').map(s => s.trim()).filter(Boolean);
      const rows = tableLines.slice(2).map(r => r.split('|').map(s => s.trim()).filter(s => s !== ''));
      const tableHtml = renderTableHtml(headers, rows);
      
      lines[tableStartIndex] = tableHtml;
      for (let j = tableStartIndex + 1; j < lines.length; j++) {
        lines[j] = '';
      }
    }
  }

  html = lines.join('\n');

  // 4. Parse Blockquotes: lines starting with &gt; (which is > escaped)
  html = html.replace(/^\s*&gt;\s+(.*)$/gm, '<blockquote>$1</blockquote>');
  
  // Collapse adjacent blockquotes
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '<br/>');

  // 5. Parse Headings
  html = html.replace(/^\s*###\s+(.*)$/gm, '<h3>$1</h3>');
  html = html.replace(/^\s*##\s+(.*)$/gm, '<h2>$1</h2>');
  html = html.replace(/^\s*#\s+(.*)$/gm, '<h1>$1</h1>');

  // 6. Parse Horizontal Rules
  html = html.replace(/^\s*(---\s*|\*\*\*\s*)$/gm, '<hr />');

  // 7. Parse Lists
  // Unordered lists (lines starting with - or * followed by space)
  html = html.replace(/^\s*[-*+]\s+(.*)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gs, (match) => {
    // Separate list items that are adjacent and wrap them in <ul>
    return `<ul>${match}</ul>`;
  });
  // Fix nested/double wraps
  html = html.replace(/<\/ul>\n<ul>/g, '');

  // Ordered lists (lines starting with 1., 2. etc)
  html = html.replace(/^\s*\d+\.\s+(.*)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gs, (match) => {
    if (match.includes('<ul>')) return match; // skip if already wrapped by ul
    return `<ol>${match}</ol>`;
  });
  html = html.replace(/<\/ol>\n<ol>/g, '');

  // 8. Inline elements: Bold, Italic, Inline Code
  // Bold: **text** or __text__
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');

  // Italic: *text* or _text_
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.*?)_/g, '<em>$1</em>');

  // Inline Code: `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // 9. Paragraphs: split by double newlines, wrap in <p> if not already wrapped in a block element
  const blocks = html.split(/\n\n+/);
  const blockTags = ['<h1', '<h2', '<h3', '<ul', '<ol', '<pre', '<blockquote', '<table', '<hr', '<li'];
  
  const parsedBlocks = blocks.map(block => {
    const trimmed = block.trim();
    if (!trimmed) return '';
    
    // If it starts with any block tags, return as is
    const isBlock = blockTags.some(tag => trimmed.startsWith(tag));
    if (isBlock) return trimmed;
    
    return `<p>${trimmed.replace(/\n/g, '<br/>')}</p>`;
  });

  return parsedBlocks.join('\n');
};

// Helper to render table HTML
const renderTableHtml = (headers, rows) => {
  const headerCells = headers.map(h => `<th>${h}</th>`).join('');
  const bodyRows = rows.map(row => {
    const cells = row.map(c => `<td>${c}</td>`).join('');
    return `<tr>${cells}</tr>`;
  }).join('');
  
  return `<div class="table-container">
    <table>
      <thead><tr>${headerCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  </div>`;
};
