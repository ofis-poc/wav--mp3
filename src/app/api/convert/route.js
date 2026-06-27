import { NextResponse } from 'next/server';
import os from 'os';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from 'ffmpeg-static';

// Set ffmpeg binary path
ffmpeg.setFfmpegPath(ffmpegInstaller);

export const dynamic = 'force-dynamic';

export async function POST(request) {
  let inputPath = null;
  let outputPath = null;

  try {
    // 1. Validate content type is multipart/form-data
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Invalid content type. Expected multipart/form-data' },
        { status: 400 }
      );
    }

    // 2. Parse form data
    let formData;
    try {
      formData = await request.formData();
    } catch (e) {
      return NextResponse.json(
        { error: 'Failed to parse form data' },
        { status: 400 }
      );
    }

    const file = formData.get('file');

    // 3. Validate presence of file
    if (!file) {
      return NextResponse.json(
        { error: 'Missing file. Field name must be "file"' },
        { status: 400 }
      );
    }

    // Check if it's a File object (has size, name, arrayBuffer)
    if (typeof file === 'string' || !file.name) {
      return NextResponse.json(
        { error: 'Invalid file format. Uploaded value is not a file.' },
        { status: 400 }
      );
    }

    // 4. Validate file size (25MB limit)
    const MAX_SIZE = 25 * 1024 * 1024; // 25MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: `File size exceeds the 25MB limit (uploaded: ${(file.size / (1024 * 1024)).toFixed(2)}MB)` },
        { status: 400 }
      );
    }

    // 5. Validate extension
    const extension = path.extname(file.name).toLowerCase();
    if (extension !== '.wav') {
      return NextResponse.json(
        { error: `Invalid file extension. Expected ".wav", got "${extension}"` },
        { status: 400 }
      );
    }

    // 6. Validate MIME type
    const mimeType = file.type.toLowerCase();
    const allowedMimeTypes = [
      'audio/wav',
      'audio/x-wav',
      'audio/wave',
      'audio/vnd.wave',
      'audio/x-pn-wav',
      'application/octet-stream' // fallback for some environments
    ];

    if (!allowedMimeTypes.includes(mimeType) && !mimeType.startsWith('audio/')) {
      return NextResponse.json(
        { error: `Invalid MIME type "${mimeType}". Expected a WAV audio file.` },
        { status: 400 }
      );
    }

    // 7. Write buffer to temporary file
    const tempDir = os.tmpdir();
    const randomId = crypto.randomBytes(16).toString('hex');
    inputPath = path.join(tempDir, `input_${randomId}.wav`);
    outputPath = path.join(tempDir, `output_${randomId}.mp3`);

    // Read input file buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(inputPath, buffer);

    // 8. Convert WAV to MP3 using fluent-ffmpeg
    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .toFormat('mp3')
        .audioBitrate('128k')
        .on('end', () => resolve())
        .on('error', (err) => reject(err))
        .save(outputPath);
    });

    // 9. Read the output MP3 file
    const mp3Buffer = await fs.readFile(outputPath);

    // 10. Return the binary MP3 response
    return new Response(mp3Buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': 'attachment; filename="converted.mp3"',
        'Content-Length': mp3Buffer.length.toString(),
      },
    });

  } catch (error) {
    console.error('Error during audio conversion:', error);
    return NextResponse.json(
      { error: 'Conversion failure', details: error.message },
      { status: 500 }
    );
  } finally {
    // 11. Clean up temporary files
    try {
      if (inputPath) {
        await fs.unlink(inputPath).catch(() => {});
      }
      if (outputPath) {
        await fs.unlink(outputPath).catch(() => {});
      }
    } catch (cleanupError) {
      console.error('Error cleaning up temp files:', cleanupError);
    }
  }
}
