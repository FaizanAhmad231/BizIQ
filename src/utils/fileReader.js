import Papa from 'papaparse';
import * as pdfjs from 'pdfjs-dist';
import mammoth from 'mammoth/mammoth.browser';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version || '4.10.38'}/build/pdf.worker.min.js`;

/**
 * Reads a File object and extracts its text contents based on its extension.
 * @param {File} file - The file to extract text from.
 * @returns {Promise<string>} The extracted text content.
 */
export const extractTextFromFile = (file) => {
  return new Promise((resolve, reject) => {
    const extension = file.name.split('.').pop().toLowerCase();

    // Check size limit: 10 MB
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      reject(new Error(`File "${file.name}" is too large. Maximum size is 10 MB.`));
      return;
    }

    const reader = new FileReader();

    if (extension === 'txt' || extension === 'md' || extension === 'json') {
      reader.onload = (e) => {
        resolve(e.target.result);
      };
      reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
      reader.readAsText(file);
    } 
    
    else if (extension === 'csv') {
      reader.onload = (e) => {
        const text = e.target.result;
        Papa.parse(text, {
          complete: (results) => {
            // Convert structured data back to clean comma-separated or tabular string
            const rows = results.data.map(row => row.join('\t')).join('\n');
            resolve(rows);
          },
          error: (err) => {
            // Fallback to raw text if parse fails
            resolve(text);
          }
        });
      };
      reader.onerror = () => reject(new Error(`Failed to read CSV "${file.name}".`));
      reader.readAsText(file);
    } 
    
    else if (extension === 'docx') {
      reader.onload = (e) => {
        const arrayBuffer = e.target.result;
        mammoth.extractRawText({ arrayBuffer })
          .then((result) => {
            resolve(result.value);
          })
          .catch((err) => {
            reject(new Error(`Word document parsing failed for "${file.name}": ${err.message}`));
          });
      };
      reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
      reader.readAsArrayBuffer(file);
    } 
    
    else if (extension === 'pdf') {
      reader.onload = async (e) => {
        const arrayBuffer = e.target.result;
        try {
          const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
          const pdf = await loadingTask.promise;
          let fullText = '';
          
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += `--- Page ${i} ---\n${pageText}\n\n`;
          }
          
          resolve(fullText.trim());
        } catch (err) {
          console.error("PDF.js Error:", err);
          // Fallback to simple base64 indicator if PDF.js fails
          reject(new Error(`PDF text extraction failed for "${file.name}". Please ensure it's not scanned or corrupted.`));
        }
      };
      reader.onerror = () => reject(new Error(`Failed to read PDF "${file.name}".`));
      reader.readAsArrayBuffer(file);
    } 
    else if (['mp3', 'wav', 'ogg', 'm4a', 'mpeg'].includes(extension)) {
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        const base64Data = dataUrl.split(',')[1];
        const mimeType = file.type || `audio/${extension}`;
        resolve({
          isAudio: true,
          mimeType: mimeType,
          audioData: base64Data,
          text: `[Audio File: ${file.name} - MIME: ${mimeType}]`
        });
      };
      reader.onerror = () => reject(new Error(`Failed to read audio file "${file.name}".`));
      reader.readAsDataURL(file);
    } 
    
    else {
      // Fallback for other files: try reading as text
      reader.onload = (e) => {
        resolve(e.target.result);
      };
      reader.onerror = () => reject(new Error(`Unsupported file type or read failed for "${file.name}".`));
      reader.readAsText(file);
    }
  });
};

/**
 * Truncates text to a specified character limit.
 * @param {string} text - The input text.
 * @param {number} limit - The maximum character length (defaults to 50,000).
 * @returns {string} The truncated text.
 */
export const truncateText = (text, limit = 50000) => {
  if (text.length <= limit) return text;
  return text.slice(0, limit) + `\n\n[... TRUNCATED FOR CONTEXT LIMITS (First ${limit} characters shown) ...]`;
};
