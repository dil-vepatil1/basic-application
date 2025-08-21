import { Injectable, BadRequestException } from '@nestjs/common';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';

interface UploadedFileInfo {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
  uploadedAt: Date;
}

@Injectable()
export class FileUploadService {
  private readonly uploadDir = 'uploads';
  private readonly maxFileSize = 5 * 1024 * 1024; // 5MB
  private readonly allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'text/plain'
  ];

  constructor() {
    this.ensureUploadDirectory();
  }

  /**
   * BUFFERED APPROACH - Loads entire file into memory first
   * Simple to understand but uses more memory
   */
  async handleBufferedUpload(request: any): Promise<UploadedFileInfo[]> {
    return new Promise((resolve, reject) => {
      const files: UploadedFileInfo[] = [];
      const boundary = this.extractBoundary(request.headers['content-type']);
      
      if (!boundary) {
        reject(new BadRequestException('Invalid multipart boundary'));
        return;
      }

      let buffer = Buffer.alloc(0);

      // Step 1: Collect ALL data into memory first
      request.on('data', (chunk: Buffer) => {
        
        buffer = Buffer.concat([buffer, chunk]);
   

        // Check file size limit while buffering
        if (buffer.length > this.maxFileSize) {
          reject(new BadRequestException('File too large'));
          return;
        }
      });

      // Step 2: Only process when ALL data is received
      request.on('end', () => {
        try {
          // ✅ FIXED: Parse buffer directly, not as string
          const parsedFiles = this.parseMultipartBuffer(buffer, boundary);
          
          for (const fileData of parsedFiles) {
            const savedFile = this.saveBufferedFile(fileData);
            files.push(savedFile);
          }
          
          resolve(files);
        } catch (error) {
          reject(error);
        }
      });

      request.on('error', (error) => {
        reject(error);
      });
    });
  }

  private ensureUploadDirectory(): void {
    if (!existsSync(this.uploadDir)) {
      mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  private generateUniqueFilename(originalName: string): string {
    const uuid = randomUUID();
    const extension = originalName.split('.').pop();
    return `${uuid}.${extension}`;
  }

  private extractBoundary(contentType: string): string | null {
    const match = contentType.match(/boundary=([^;]+)/);
    return match ? match[1] : null;
  }

  private parseMultipartBuffer(buffer: Buffer, boundary: string): Array<{
    filename: string;
    originalName: string;
    mimetype: string;
    data: Buffer;
  }> {
    console.log('🔍 Parsing multipart data from buffer...');
    
    const files: Array<{
      filename: string;
      originalName: string;
      mimetype: string;
      data: Buffer;
    }> = [];

    const boundaryBuffer = Buffer.from(`--${boundary}`);
    const parts = this.splitBufferByBoundary(buffer, boundaryBuffer);
    
    for (const partBuffer of parts) {
      // Look for double CRLF that separates headers from body
      const headerEndIndex = partBuffer.indexOf('\r\n\r\n');
      if (headerEndIndex === -1) continue;
      
      // Extract headers (as string - this is safe)
      const headersBuffer = partBuffer.slice(0, headerEndIndex);
      const headers = headersBuffer.toString('utf8');
      
      // Check if this part contains a file
      if (headers.includes('Content-Disposition') && headers.includes('filename')) {
        // Extract file data (as Buffer - preserves binary data!)
        const fileDataBuffer = partBuffer.slice(headerEndIndex + 4);
        
        // Parse filename
        const filenameMatch = headers.match(/filename="([^"]+)"/);
        const originalName = filenameMatch ? filenameMatch[1] : 'unknown';
        
        // Parse content type
        const contentTypeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/i);
        const mimetype = contentTypeMatch ? contentTypeMatch[1].trim() : 'application/octet-stream';
        
        // Validate mime type
        if (!this.allowedMimeTypes.includes(mimetype)) {
          throw new BadRequestException(`File type ${mimetype} not allowed`);
        }
        
        // Remove trailing boundary markers from file data
        let cleanFileData = fileDataBuffer;
        const endBoundaryIndex = fileDataBuffer.lastIndexOf(Buffer.from('\r\n--'));
        if (endBoundaryIndex !== -1) {
          cleanFileData = fileDataBuffer.slice(0, endBoundaryIndex);
        }
        
        console.log(`📄 Found file: ${originalName} (${mimetype}, ${cleanFileData.length} bytes)`);
        
        files.push({
          filename: this.generateUniqueFilename(originalName),
          originalName,
          mimetype,
          data: cleanFileData
        });
      }
    }
    
    return files;
  }

  /**
   * Helper: Split buffer by boundary (binary-safe)
   */
  private splitBufferByBoundary(buffer: Buffer, boundaryBuffer: Buffer): Buffer[] {
    const parts: Buffer[] = [];
    let currentIndex = 0;
    
    while (true) {
      const boundaryIndex = buffer.indexOf(boundaryBuffer, currentIndex);
      if (boundaryIndex === -1) break;
      
      const nextBoundaryIndex = buffer.indexOf(boundaryBuffer, boundaryIndex + boundaryBuffer.length);
      if (nextBoundaryIndex === -1) break;
      
      const partBuffer = buffer.slice(boundaryIndex + boundaryBuffer.length, nextBoundaryIndex);
      parts.push(partBuffer);
      
      currentIndex = nextBoundaryIndex;
    }
    
    return parts;
  }

  private saveBufferedFile(fileData: {
    filename: string;
    originalName: string;
    mimetype: string;
    data: Buffer;
  }): UploadedFileInfo {
    const filepath = join(this.uploadDir, fileData.filename);
    
    console.log(`💾 Writing buffered file to: ${filepath}`);
    
    writeFileSync(filepath, fileData.data);
    
    console.log(`✅ File saved successfully: ${fileData.data.length} bytes`);
    
    return {
      filename: fileData.filename,
      originalName: fileData.originalName,
      mimetype: fileData.mimetype,
      size: fileData.data.length,
      path: filepath,
      uploadedAt: new Date()
    };
  }
}
