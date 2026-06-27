'use client';

import { useState, useRef } from 'react';
import styles from './page.module.css';

export default function Home() {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState('idle'); // 'idle' | 'uploading' | 'converting' | 'success' | 'error'
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [convertedFileName, setConvertedFileName] = useState('');
  
  const fileInputRef = useRef(null);

  // Formatting utility for file sizes
  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const validateFile = (selectedFile) => {
    if (!selectedFile) return false;
    
    // Validate size (25MB limit)
    const MAX_SIZE = 25 * 1024 * 1024;
    if (selectedFile.size > MAX_SIZE) {
      setError(`File size exceeds 25MB limit (${formatBytes(selectedFile.size)})`);
      setStatus('error');
      return false;
    }

    // Validate extension
    const extension = selectedFile.name.split('.').pop().toLowerCase();
    if (extension !== 'wav') {
      setError('Only .wav audio files are supported.');
      setStatus('error');
      return false;
    }

    return true;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (status === 'uploading' || status === 'converting') return;

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      resetStates();
      if (validateFile(droppedFile)) {
        setFile(droppedFile);
      }
    }
  };

  const handleFileChange = (e) => {
    if (status === 'uploading' || status === 'converting') return;
    
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      resetStates();
      if (validateFile(selectedFile)) {
        setFile(selectedFile);
      }
    }
  };

  const onButtonClick = () => {
    fileInputRef.current.click();
  };

  const resetStates = () => {
    setFile(null);
    setStatus('idle');
    setProgress(0);
    setError(null);
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
    setConvertedFileName('');
  };

  const handleConvert = async () => {
    if (!file) return;

    setStatus('uploading');
    setProgress(0);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/convert', true);
    xhr.responseType = 'blob';

    // Track real upload progress
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percentage = Math.round((event.loaded / event.total) * 100);
        // Upload is finished when it reaches 100%
        // Then it enters 'converting' processing stage
        if (percentage < 100) {
          setProgress(percentage);
        } else {
          setProgress(99); // Hold at 99% until server finishes conversion
          setStatus('converting');
        }
      }
    };

    xhr.onload = async () => {
      if (xhr.status === 200) {
        setProgress(100);
        setStatus('success');
        
        const blob = xhr.response;
        const mp3BlobUrl = URL.createObjectURL(blob);
        setDownloadUrl(mp3BlobUrl);
        
        // Generate output filename
        const originalName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
        setConvertedFileName(`${originalName}.mp3`);
      } else {
        setStatus('error');
        try {
          const blob = xhr.response;
          const text = await blob.text();
          const jsonResponse = JSON.parse(text);
          setError(jsonResponse.error || 'Server error during conversion');
        } catch (e) {
          setError(`HTTP error ${xhr.status}: Conversion failed.`);
        }
      }
    };

    xhr.onerror = () => {
      setStatus('error');
      setError('Network connection error occurred.');
    };

    xhr.send(formData);
  };

  return (
    <div className="app-container">
      {/* Glow Orbs */}
      <div className="glow-orb orb-purple"></div>
      <div className="glow-orb orb-cyan"></div>

      <div className={styles.container}>
        {/* Header */}
        <header className={styles.header}>
          <span className={styles.badge}>Next-Gen Transcoder</span>
          <h1 className={styles.title}>WaveShift</h1>
          <p className={styles.subtitle}>
            Convert uncompressed WAV to optimized 128kbps MP3 instantly
          </p>
        </header>

        {/* Converter Card */}
        <main className={styles.card}>
          {/* Dropzone */}
          <div
            className={`${styles.dropzone} ${dragActive ? styles.dropzoneActive : ''}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={status === 'idle' || status === 'error' ? onButtonClick : undefined}
            style={{ cursor: status === 'idle' || status === 'error' ? 'pointer' : 'default' }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".wav"
              className="hidden-file-input"
              onChange={handleFileChange}
              style={{ display: 'none' }}
              disabled={status === 'uploading' || status === 'converting'}
            />

            {!file ? (
              <>
                <svg
                  className={styles.uploadIcon}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <div className={styles.dropzoneText}>
                  <p className={styles.mainText}>Drag & drop your WAV file here</p>
                  <p className={styles.subText}>or click to browse local files</p>
                  <p className={styles.hintText}>Supports files up to 25MB</p>
                </div>
              </>
            ) : (
              <div className={styles.fileDetails} onClick={(e) => e.stopPropagation()}>
                {status === 'idle' && (
                  <div className={styles.audioWaveVisualizer}>
                    <div className={styles.waveBar}></div>
                    <div className={styles.waveBar}></div>
                    <div className={styles.waveBar}></div>
                    <div className={styles.waveBar}></div>
                    <div className={styles.waveBar}></div>
                    <div className={styles.waveBar}></div>
                  </div>
                )}
                
                {/* File Name & Size */}
                <span className={styles.fileName}>{file.name}</span>
                <span className={styles.fileSize}>{formatBytes(file.size)}</span>
                
                {/* Remove option */}
                {(status === 'idle' || status === 'error' || status === 'success') && (
                  <button className={styles.removeButton} onClick={resetStates}>
                    Choose another file
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Error Message */}
          {status === 'error' && error && (
            <div className={styles.errorBanner}>
              <svg
                className={styles.errorIcon}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div>{error}</div>
            </div>
          )}

          {/* Action Button */}
          {file && status === 'idle' && (
            <button className={`${styles.button} ${styles.primaryButton}`} onClick={handleConvert}>
              Convert to MP3
            </button>
          )}

          {/* Progress Indication */}
          {(status === 'uploading' || status === 'converting') && (
            <div className={styles.progressContainer}>
              <div className={styles.progressLabel}>
                <span>{status === 'uploading' ? 'Uploading source audio...' : 'Encoding MP3 (128kbps)...'}</span>
                <span>{progress}%</span>
              </div>
              <div className={styles.progressTrack}>
                {status === 'uploading' ? (
                  <div className={styles.progressFill} style={{ width: `${progress}%` }}></div>
                ) : (
                  <div className={styles.progressIndeterminate}></div>
                )}
              </div>
            </div>
          )}

          {/* Success State and Download */}
          {status === 'success' && downloadUrl && (
            <div className={styles.resultsCard}>
              <div className={styles.resultsHeader}>
                <svg
                  className={styles.successIcon}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>Conversion Complete!</span>
              </div>

              {/* Custom Audio Preview */}
              <div className={styles.audioPreview}>
                <span className={styles.previewTitle}>Preview Transcoded Audio</span>
                <audio controls src={downloadUrl} className={styles.customPlayer}>
                  Your browser does not support the audio element.
                </audio>
              </div>

              {/* Download Button */}
              <a
                href={downloadUrl}
                download={convertedFileName}
                className={`${styles.button} ${styles.successButton}`}
              >
                <svg
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Download MP3
              </a>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className={styles.footer}>
          <p>&copy; {new Date().getFullYear()} WaveShift. Built with Next.js & FFmpeg.</p>
          <div className={styles.footerLinks}>
            <a href="/api/convert" className={styles.footerLink} target="_blank" rel="noreferrer">
              API Endpoint
            </a>
            <span className={styles.footerLink}>&bull;</span>
            <a
              href="https://n8n.io"
              className={styles.footerLink}
              target="_blank"
              rel="noreferrer"
            >
              n8n Compatible
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
