import React, { useState, useRef, DragEvent } from 'react';
import { Upload, X, FileText, Image as ImageIcon, File, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export interface UploadedFile {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  base64Data: string;
  uploadedDate: string;
}

interface FileUploadDropzoneProps {
  files: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  acceptedFileTypes?: string[];
  disabled?: boolean;
  onFileClick?: (file: UploadedFile, index: number) => void; // ✅ NEW: Preview callback
}

export default function FileUploadDropzone({
  files,
  onFilesChange,
  maxFiles = 5,
  maxSizeMB = 10,
  acceptedFileTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ],
  disabled = false,
  onFileClick // ✅ NEW: Destructure preview callback
}: FileUploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) {
      return <ImageIcon className="w-5 h-5 text-blue-400" />;
    } else if (fileType === 'application/pdf') {
      return <FileText className="w-5 h-5 text-red-400" />;
    } else {
      return <File className="w-5 h-5 text-gray-400" />;
    }
  };

  const processFiles = async (fileList: FileList) => {
    if (disabled) return;

    const newFiles: UploadedFile[] = [];
    const remainingSlots = maxFiles - files.length;

    if (remainingSlots <= 0) {
      toast.error('Maximum Files Reached', {
        description: `You can only upload up to ${maxFiles} files`
      });
      return;
    }

    const filesToProcess = Array.from(fileList).slice(0, remainingSlots);

    for (const file of filesToProcess) {
      // Check file type
      if (!acceptedFileTypes.includes(file.type)) {
        toast.error('Invalid File Type', {
          description: `${file.name} is not a supported file type`
        });
        continue;
      }

      // Check file size
      const maxSizeBytes = maxSizeMB * 1024 * 1024;
      if (file.size > maxSizeBytes) {
        toast.error('File Too Large', {
          description: `${file.name} exceeds ${maxSizeMB}MB limit`
        });
        continue;
      }

      // Convert to base64
      try {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        newFiles.push({
          id: `file_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          base64Data: base64Data,
          uploadedDate: new Date().toISOString()
        });
      } catch (error) {
        toast.error('Upload Failed', {
          description: `Failed to upload ${file.name}`
        });
      }
    }

    if (newFiles.length > 0) {
      onFilesChange([...files, ...newFiles]);
      toast.success('Files Uploaded', {
        description: `${newFiles.length} file(s) uploaded successfully`
      });
    }
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled) return;

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      processFiles(droppedFiles);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      // Reset input value to allow re-uploading same file
      e.target.value = '';
    }
  };

  const handleRemoveFile = (fileId: string) => {
    onFilesChange(files.filter(f => f.id !== fileId));
    toast.success('File Removed');
  };

  const handleBrowseClick = () => {
    if (!disabled) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div className="space-y-3">
      {/* Dropzone Area */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleBrowseClick}
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all
          ${disabled 
            ? 'bg-gray-800/30 border-gray-700/50 cursor-not-allowed opacity-50' 
            : isDragging
              ? 'bg-blue-500/20 border-blue-500 scale-[1.02]'
              : files.length >= maxFiles
                ? 'bg-gray-800/30 border-gray-700/50 cursor-not-allowed'
                : 'bg-gray-800/50 border-gray-600/50 hover:border-blue-500/50 hover:bg-gray-800/70'
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedFileTypes.join(',')}
          onChange={handleFileSelect}
          disabled={disabled || files.length >= maxFiles}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-3">
          <div className={`
            w-12 h-12 rounded-full flex items-center justify-center
            ${isDragging ? 'bg-blue-500/30' : 'bg-gray-700/50'}
          `}>
            <Upload className={`w-6 h-6 ${isDragging ? 'text-blue-400' : 'text-gray-400'}`} />
          </div>

          <div>
            <p className={`font-medium ${isDragging ? 'text-blue-400' : 'text-white'}`}>
              {isDragging ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              or <span className="text-blue-400 hover:text-blue-300">browse files</span>
            </p>
          </div>

          <div className="text-xs text-gray-500 space-y-1">
            <p>Supported: Images, PDF, Word documents</p>
            <p>Max {maxFiles} files • {maxSizeMB}MB per file</p>
            {files.length > 0 && (
              <p className="text-blue-400">
                {files.length} / {maxFiles} files uploaded
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Uploaded Files List */}
      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Uploaded Files ({files.length})</p>
            <div className="flex items-center gap-3">
              {onFileClick && (
                <p className="text-xs text-blue-400">Click to preview</p>
              )}
              {!disabled && (
                <p className="text-xs text-gray-500">Click × to remove</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {files.map((file, index) => (
              <div
                key={file.id}
                onClick={() => onFileClick?.(file, index)}
                className={`flex items-center gap-3 p-3 bg-gray-800/50 border border-gray-700/50 rounded-lg hover:bg-gray-800/70 transition-colors group ${onFileClick ? 'cursor-pointer' : ''}`}
              >
                {/* File Icon */}
                <div className="flex-shrink-0">
                  {getFileIcon(file.fileType)}
                </div>

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">
                    {file.fileName}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs text-gray-400">
                      {formatFileSize(file.fileSize)}
                    </p>
                    <span className="text-gray-600">•</span>
                    <p className="text-xs text-gray-400">
                      {new Date(file.uploadedDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Success Icon */}
                <div className="flex-shrink-0">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                </div>

                {/* Remove Button */}
                {!disabled && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(file.id);
                    }}
                    className="flex-shrink-0 p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
