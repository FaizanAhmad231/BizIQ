import os
from flask import Flask, request, jsonify, Response, make_response
import requests
from bs4 import BeautifulSoup

app = Flask(__name__)

PORT = int(os.environ.get("PORT", 3001))

# Automatically handle CORS preflight OPTIONS requests for all endpoints
@app.before_request
def handle_options_request():
    if request.method == 'OPTIONS':
        response = make_response('', 204)
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS, PUT, DELETE'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, x-api-key'
        return response

# Append CORS headers to all successful responses
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS, PUT, DELETE'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, x-api-key'
    return response

# Web scraper using requests & BeautifulSoup
@app.route('/api/scrape', methods=['GET'])
def api_scrape():
    url = request.args.get('url')
    if not url:
        return jsonify({"error": "Missing 'url' parameter."}), 400

    print(f"[Scraper] Python crawler URL: {url}")
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        response = requests.get(url, headers=headers, timeout=25)
        response.raise_for_status()

        soup = BeautifulSoup(response.text, 'html.parser')
        # Clean page structure by removing scripts, stylesheets, nav components, etc.
        for el in soup(['script', 'style', 'iframe', 'noscript', 'footer', 'nav', 'header']):
            el.decompose()

        text_content = soup.get_text()
        # Normalize spaces and return clean output lines
        lines = (line.strip() for line in text_content.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        clean_text = '\n'.join(chunk for chunk in chunks if chunk)

        print(f"[Scraper] Successfully extracted {len(clean_text)} characters from {url}")
        return jsonify({
            "url": url,
            "content": clean_text[:100000]  # Slice limit matching original node behavior
        })

    except Exception as error:
        print(f"[Scraper] Error crawling {url}: {str(error)}")
        return jsonify({"error": f"Headless crawler failed: {str(error)}"}), 500

# Proxy for Gemini Interactions API (Deep Research Agent creation)
@app.route('/api/interactions', methods=['POST'])
def create_interaction():
    api_key = request.args.get('apiKey')
    if not api_key:
        return jsonify({"error": "Missing 'apiKey' query parameter."}), 400

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/interactions?key={api_key}"
        print(f"[Proxy] Creating Gemini Interaction request...")

        headers = {
            "Content-Type": "application/json",
            "Api-Revision": "2026-05-20"
        }
        res = requests.post(url, headers=headers, json=request.json, timeout=30)
        
        # Safely parse JSON or handle raw responses
        try:
            data = res.json()
        except ValueError:
            data = {"raw_response": res.text}
            
        return jsonify(data), res.status_code
    except Exception as err:
        print(f"[Proxy] Gemini interaction creation error: {str(err)}")
        return jsonify({"error": str(err)}), 500

# Proxy for checking status or polling details of a Gemini Interaction
@app.route('/api/interactions/<path:interaction_id>', methods=['GET'])
def get_interaction(interaction_id):
    api_key = request.args.get('apiKey')
    if not api_key:
        return jsonify({"error": "Missing 'apiKey' query parameter."}), 400

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/interactions/{interaction_id}?key={api_key}"
        headers = {
            "Api-Revision": "2026-05-20"
        }
        res = requests.get(url, headers=headers, timeout=30)
        
        try:
            data = res.json()
        except ValueError:
            data = {"raw_response": res.text}
            
        return jsonify(data), res.status_code
    except Exception as err:
        print(f"[Proxy] Gemini interaction status retrieve error: {str(err)}")
        return jsonify({"error": str(err)}), 500

# Proxy for Anthropic Claude Streaming Response
@app.route('/api/anthropic', methods=['POST'])
def anthropic_proxy():
    api_key = request.headers.get('x-api-key')
    if not api_key:
        return jsonify({"error": "Missing 'x-api-key' header."}), 400

    try:
        url = 'https://api.anthropic.com/v1/messages'
        print(f"[Proxy] Forwarding Anthropic message stream...")

        headers = {
            "Content-Type": "application/json",
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01"
        }
        res = requests.post(url, headers=headers, json=request.json, stream=True, timeout=60)

        # Generator function to stream event chunks
        def generate():
            for chunk in res.iter_content(chunk_size=1024):
                if chunk:
                    yield chunk

        return Response(generate(), content_type='text/event-stream', headers={
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
        })
    except Exception as err:
        print(f"[Proxy] Anthropic stream proxy error: {str(err)}")
        return jsonify({"error": str(err)}), 500

if __name__ == '__main__':
    print(f"================================================================")
    print(f"  BizIQ Python Proxy Server running at http://localhost:{PORT}")
    print(f"  Scraper Endpoint   : GET /api/scrape?url=...")
    print(f"  Interactions Proxy : POST/GET /api/interactions")
    print(f"================================================================")
    app.run(host='0.0.0.0', port=PORT, debug=False)
