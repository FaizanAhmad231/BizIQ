import express from 'express';
import cors from 'cors';
import puppeteer from 'puppeteer';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Web scraper using headless Chromium (Puppeteer)
app.get('/api/scrape', async (req, res) => {
  const { url } = req.query;
  if (!url) {
    return res.status(400).json({ error: "Missing 'url' parameter." });
  }

  console.log(`[Scraper] Headless crawling URL: ${url}`);
  let browser = null;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage();
    // Block images, stylesheets, and fonts for faster page load speeds
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (['image', 'stylesheet', 'font', 'media'].includes(req.resourceType())) {
        req.abort();
      } else {
        req.continue();
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });

    // Extract text content from main layout tags
    const textContent = await page.evaluate(() => {
      // Remove scripts, styles, and inputs
      const elementsToRemove = document.querySelectorAll('script, style, iframe, noscript, footer, nav, header');
      elementsToRemove.forEach(el => el.remove());

      // Focus on content-heavy elements
      const body = document.querySelector('body');
      if (!body) return '';

      // Return clean innerText
      return body.innerText
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .join('\n');
    });

    await browser.close();
    console.log(`[Scraper] Successfully extracted ${textContent.length} characters from ${url}`);

    res.json({ 
      url, 
      content: textContent.slice(0, 100000) // safety cutoff at 100k chars
    });

  } catch (error) {
    console.error(`[Scraper] Error scraping ${url}:`, error.message);
    if (browser) {
      try { await browser.close(); } catch (e) {}
    }
    res.status(500).json({ error: `Headless crawler failed: ${error.message}` });
  }
});

// Proxy for Gemini Interactions (Deep Research Agent)
app.post('/api/interactions', async (req, res) => {
  const { apiKey } = req.query;
  if (!apiKey) {
    return res.status(400).json({ error: "Missing 'apiKey' query parameter." });
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/interactions?key=${apiKey}`;
    console.log(`[Proxy] Creating Gemini Interaction request...`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Api-Revision': '2026-05-20'
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    console.error(`[Proxy] Gemini interaction creation error:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

// Proxy to retrieve status or poll details of an Interaction
app.get('/api/interactions/:id', async (req, res) => {
  const { id } = req.params;
  const { apiKey } = req.query;
  if (!apiKey) {
    return res.status(400).json({ error: "Missing 'apiKey' query parameter." });
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/interactions/${id}?key=${apiKey}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Api-Revision': '2026-05-20'
      }
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    console.error(`[Proxy] Gemini interaction status retrieve error:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

// Proxy for Z.AI Web Search to bypass CORS
app.post('/api/zai/web_search', async (req, res) => {
  const apiKey = req.headers['authorization'];
  if (!apiKey) {
    return res.status(400).json({ error: "Missing 'Authorization' header." });
  }

  try {
    const url = 'https://api.z.ai/api/paas/v4/web_search';
    console.log(`[Proxy] Forwarding Z.AI Web Search: ${req.body.search_query}`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': apiKey
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    console.error(`[Proxy] Z.AI Web Search error:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

// Proxy for Anthropic API to bypass CORS
app.post('/api/anthropic', async (req, res) => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey) {
    return res.status(400).json({ error: "Missing 'x-api-key' header." });
  }

  try {
    const url = 'https://api.anthropic.com/v1/messages';
    console.log(`[Proxy] Forwarding Anthropic message stream...`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(req.body)
    });

    // Pipe response directly to the client (to preserve Server-Sent Events stream headers)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      res.write(text);
    }
    
    res.end();
  } catch (err) {
    console.error(`[Proxy] Anthropic stream proxy error:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`  BizIQ Local Proxy Server running at http://localhost:${PORT}`);
  console.log(`  Scraper Endpoint   : GET /api/scrape?url=...`);
  console.log(`  Interactions Proxy : POST/GET /api/interactions`);
  console.log(`================================================================`);
});
