# WaveShift - Premium WAV to MP3 Audio Converter

WaveShift is a production-ready Next.js 15 audio transcoding application designed for lightning-fast conversion of uncompressed WAV files to optimized 128kbps MP3 format. It features a premium, responsive glassmorphic dark-mode web user interface and a robust API endpoint that is fully compatible with n8n HTTP requests.

---

## Features

- **Next.js 15 App Router & API Handlers**: Built with React Server Components, server-side caching prevention, and high-performance serverless configurations.
- **Server-Side Transcoding**: Powered by `ffmpeg-static` and `fluent-ffmpeg` for high-quality audio compression (128kbps, preserving standard sample rates and channels).
- **Secure File Validation**: Validates file existence, file extensions (`.wav` only), media MIME types (e.g. `audio/wav`, `audio/x-wav`), and limits file sizes to a maximum of 25MB.
- **Real-Time Upload Tracking**: Client interface uses an XMLHttpRequests (XHR) driver to calculate actual file upload progress rather than simulated timings.
- **Immediate Playback Preview**: Allows playing and listening to the transcoded MP3 directly in the browser using a custom-styled HTML5 audio player.
- **n8n Workflow Compatibility**: Formatted to integrate directly with the n8n HTTP Request node.

---

## Getting Started

### Prerequisites

- **Node.js**: `v18.x` or later (v22.x recommended)
- **NPM** (or Yarn/PNPM)

### Installation

1. Clone or copy the project files to your directory.
2. In the project root, install all dependencies:
   ```bash
   npm install
   ```

### Running Locally

To run the development server locally:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to experience the WaveShift transcoder.

---

## Local Testing Instructions

### 1. Web User Interface
- Open `http://localhost:3000` in your web browser.
- Drag and drop any `.wav` audio file (up to 25MB) into the purple-dashed dropzone, or click the dropzone to browse local files.
- Click the **Convert to MP3** button. You will see a real-time upload progress bar, followed by an encoding status indicator.
- Once complete, a green confirmation card will appear. You can play and preview the transcoded MP3 directly in the page audio player or click **Download MP3** to save the file.

### 2. cURL API Testing
You can test the conversion API via terminal commands. Run this command from a directory containing a sample `audio.wav` file:
```bash
curl -X POST http://localhost:3000/api/convert \
  -F "file=@audio.wav" \
  --output converted.mp3
```

---

## API Specifications

### `POST /api/convert`

Converts a raw WAV audio file into a 128kbps MP3 file.

#### Request Headers
- `Content-Type`: `multipart/form-data`

#### Request Body
- `file` (File Binary, Required): The `.wav` audio file to transcode. Must be $\le 25\text{MB}$.

#### Success Response
- **Status Code**: `200 OK`
- **Headers**:
  - `Content-Type`: `audio/mpeg`
  - `Content-Disposition`: `attachment; filename="converted.mp3"`
- **Body**: Binary MP3 file stream.

#### Error Responses
- **Missing File / Invalid Content-Type (HTTP 400)**:
  ```json
  { "error": "Missing file. Field name must be \"file\"" }
  ```
- **Invalid File Type (HTTP 400)**:
  ```json
  { "error": "Invalid file extension. Expected \".wav\", got \".mp4\"" }
  ```
- **Oversized Upload (HTTP 400)**:
  ```json
  { "error": "File size exceeds the 25MB limit (uploaded: 28.50MB)" }
  ```
- **Conversion Failure (HTTP 500)**:
  ```json
  { "error": "Conversion failure", "details": "ffmpeg error details..." }
  ```

---

## n8n Integration Guide

The `/api/convert` API is designed to easily plug into the **n8n HTTP Request node**. Here is how to configure it:

1. **HTTP Method**: `POST`
2. **URL**: `https://your-domain.vercel.app/api/convert`
3. **Authentication**: `None`
4. **Send Body**: `Yes`
5. **Body Content Type**: `Form-Data`
6. **Form Data Parameters**:
   - **Name**: `file`
   - **Type**: `File`
   - **Value**: Select the incoming binary WAV data from your trigger or previous node (e.g. `{{ $json.binary.data }}`).
7. **Response Options**:
   - Set **Response Format** to `File` or `Binary` to retrieve the returned MP3 stream directly.

---

## Production Deployment (Vercel)

### Deploy via Vercel CLI
To deploy the application to Vercel, run:
```bash
npx vercel
```
Or connect your GitHub repository directly to Vercel for automatic CI/CD deployments.

> [!IMPORTANT]
> **Vercel Payload Size Limitation**:
> Vercel Serverless Functions enforce a strict **4.5MB payload size limit** for incoming requests and outgoing responses. 
> 
> While WaveShift's conversion engine and code fully support WAV files up to **25MB** (working perfectly in local execution, Docker containers, AWS Elastic Beanstalk, or dedicated virtual servers), files larger than **4.5MB** will return a `413 Payload Too Large` error when deployed on standard Vercel serverless configurations.
> 
> **Recommendation**: If your application expects to transcode files exceeding 4.5MB in production, consider deploying to a platform without payload size limits (e.g., self-hosted Node.js servers, Docker, or AWS EC2).

### Temporary Directory Usage
WaveShift is fully compliant with serverless read-only filesystem restrictions. It uses Node.js's standard `os.tmpdir()` (`/tmp` on Linux serverless runtimes) to buffer the input files and save the output transcode stream. These files are explicitly deleted using `fs.unlink()` in a `finally` block immediately after conversion finishes, preventing memory and disk leaks in container lifecycles.
