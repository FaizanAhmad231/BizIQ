import React, { useRef, useState } from 'react';
import { extractTextFromFile } from '../utils/fileReader';

export const UploadZone = ({ onFileLoaded, onError }) => {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFiles(e.dataTransfer.files);
    }
  };

  const handleChange = async (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      await processFiles(e.target.files);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current.click();
  };

  const processFiles = async (filesList) => {
    for (let i = 0; i < filesList.length; i++) {
      const file = filesList[i];
      try {
        const result = await extractTextFromFile(file);
        
        if (result && typeof result === 'object' && result.isAudio) {
          onFileLoaded({
            id: `${file.name}-${Date.now()}-${i}`,
            name: file.name,
            size: file.size,
            text: result.text,
            type: file.name.split('.').pop().toLowerCase(),
            audioData: result.audioData,
            mimeType: result.mimeType,
            isAudio: true
          });
        } else {
          onFileLoaded({
            id: `${file.name}-${Date.now()}-${i}`,
            name: file.name,
            size: file.size,
            text: result,
            type: file.name.split('.').pop().toLowerCase()
          });
        }
      } catch (err) {
        onError(err.message);
      }
    }
    // Reset file input value so same file can be uploaded again if removed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div 
      className={`upload-zone ${dragActive ? 'drag-active' : ''}`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={onButtonClick}
    >
      <input 
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        accept=".txt,.md,.csv,.json,.pdf,.docx,.mp3,.wav,.ogg,.m4a"
        onChange={handleChange}
      />
      <div className="upload-icon">↑</div>
      <div className="upload-text">Upload Documents / Audio</div>
      <div className="upload-sub">PDF, TXT, CSV, MD, JSON, DOCX, MP3, WAV (Max 10MB)</div>
    </div>
  );
};
