import React, { useState } from 'react';
import { X, Download, ChevronLeft, ChevronRight, FileText, Image as ImageIcon, File, ZoomIn, ZoomOut } from 'lucide-react';

interface FileAttachment {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  base64Data: string;
  uploadedDate: string;
}

interface FilePreviewModalProps {
  files: FileAttachment[];
  initialIndex: number;
  onClose: () => void;
}

export default function FilePreviewModal({ files, initialIndex, onClose }: FilePreviewModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(100);
  
  const currentFile = files[currentIndex];
  
  // ✅ ESC key to close modal
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);
  
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleNext = () => {
    if (currentIndex < files.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setZoom(100);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setZoom(100);
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = currentFile.base64Data;
    link.download = currentFile.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleZoomIn = () => {
    if (zoom < 200) {
      setZoom(zoom + 25);
    }
  };

  const handleZoomOut = () => {
    if (zoom > 50) {
      setZoom(zoom - 25);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const isImage = currentFile.fileType.startsWith('image/');
  const isPDF = currentFile.fileType === 'application/pdf';
  const isWord = currentFile.fileType.includes('word') || currentFile.fileType.includes('document');

  const getFileIcon = () => {
    if (isImage) {
      return <ImageIcon className="w-6 h-6 text-blue-400" />;
    } else if (isPDF) {
      return <FileText className="w-6 h-6 text-red-400" />;
    } else {
      return <File className="w-6 h-6 text-gray-400" />;
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      {/* Modal Container */}
      <div className="w-full max-w-6xl h-[90vh] bg-gray-900 rounded-lg border border-gray-700 flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {getFileIcon()}
            <div className="flex-1 min-w-0">
              <h3 className="text-white font-medium truncate">{currentFile.fileName}</h3>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-xs text-gray-400">{formatFileSize(currentFile.fileSize)}</p>
                <span className="text-gray-600">•</span>
                <p className="text-xs text-gray-400">
                  {new Date(currentFile.uploadedDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
                {files.length > 1 && (
                  <>
                    <span className="text-gray-600">•</span>
                    <p className="text-xs text-blue-400">
                      File {currentIndex + 1} of {files.length}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Zoom Controls - Only for images */}
            {isImage && (
              <>
                <button
                  onClick={handleZoomOut}
                  disabled={zoom <= 50}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-5 h-5 text-gray-400" />
                </button>
                <span className="text-sm text-gray-400 min-w-[60px] text-center">
                  {zoom}%
                </span>
                <button
                  onClick={handleZoomIn}
                  disabled={zoom >= 200}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Zoom In"
                >
                  <ZoomIn className="w-5 h-5 text-gray-400" />
                </button>
                <div className="w-px h-6 bg-gray-700 mx-2" />
              </>
            )}

            {/* Download Button */}
            <button
              onClick={handleDownload}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
              title="Download File"
            >
              <Download className="w-5 h-5 text-gray-400 hover:text-blue-400" />
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
              title="Close Preview"
            >
              <X className="w-5 h-5 text-gray-400 hover:text-red-400" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden relative bg-gray-950">
          <div className="absolute inset-0 flex items-center justify-center p-4 overflow-auto">
            {/* IMAGE PREVIEW */}
            {isImage && (
              <img
                src={currentFile.base64Data}
                alt={currentFile.fileName}
                className="max-w-full max-h-full object-contain transition-transform duration-200"
                style={{ 
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'center'
                }}
              />
            )}

            {/* PDF PREVIEW */}
            {isPDF && (
              <iframe
                src={currentFile.base64Data}
                className="w-full h-full border-0"
                title={currentFile.fileName}
              />
            )}

            {/* WORD DOCUMENT - Show preview message */}
            {isWord && (
              <div className="text-center p-8">
                <File className="w-24 h-24 text-blue-400 mx-auto mb-4 opacity-50" />
                <h4 className="text-white text-xl font-medium mb-2">
                  Word Document Preview
                </h4>
                <p className="text-gray-400 mb-6 max-w-md mx-auto">
                  Word documents cannot be previewed directly in the browser. 
                  Please download the file to view its contents.
                </p>
                <button
                  onClick={handleDownload}
                  className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center gap-2 mx-auto"
                >
                  <Download className="w-5 h-5" />
                  Download {currentFile.fileName}
                </button>
                <p className="text-xs text-gray-500 mt-4">
                  {formatFileSize(currentFile.fileSize)} • {currentFile.fileType}
                </p>
              </div>
            )}

            {/* UNSUPPORTED FILE TYPE */}
            {!isImage && !isPDF && !isWord && (
              <div className="text-center p-8">
                <File className="w-24 h-24 text-gray-400 mx-auto mb-4 opacity-50" />
                <h4 className="text-white text-xl font-medium mb-2">
                  Preview Not Available
                </h4>
                <p className="text-gray-400 mb-6">
                  This file type cannot be previewed in the browser.
                </p>
                <button
                  onClick={handleDownload}
                  className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center gap-2 mx-auto"
                >
                  <Download className="w-5 h-5" />
                  Download File
                </button>
              </div>
            )}
          </div>

          {/* Navigation Arrows - Only show if multiple files */}
          {files.length > 1 && (
            <>
              {/* Previous Button */}
              <button
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-gray-900/90 hover:bg-gray-800 border border-gray-700 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                title="Previous File"
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </button>

              {/* Next Button */}
              <button
                onClick={handleNext}
                disabled={currentIndex === files.length - 1}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-gray-900/90 hover:bg-gray-800 border border-gray-700 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                title="Next File"
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </button>
            </>
          )}
        </div>

        {/* Footer - File Thumbnails (if multiple files) */}
        {files.length > 1 && (
          <div className="border-t border-gray-700 p-3 bg-gray-900/50">
            <div className="flex gap-2 overflow-x-auto">
              {files.map((file, index) => {
                const isCurrentFile = index === currentIndex;
                const fileIsImage = file.fileType.startsWith('image/');
                const fileIsPDF = file.fileType === 'application/pdf';
                
                return (
                  <button
                    key={file.id}
                    onClick={() => {
                      setCurrentIndex(index);
                      setZoom(100);
                    }}
                    className={`
                      flex-shrink-0 w-20 h-20 rounded-lg border-2 transition-all overflow-hidden
                      ${isCurrentFile 
                        ? 'border-blue-500 ring-2 ring-blue-500/50' 
                        : 'border-gray-700 hover:border-gray-600'
                      }
                    `}
                    title={file.fileName}
                  >
                    {fileIsImage ? (
                      <img
                        src={file.base64Data}
                        alt={file.fileName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                        {fileIsPDF ? (
                          <FileText className="w-8 h-8 text-red-400" />
                        ) : (
                          <File className="w-8 h-8 text-gray-400" />
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Keyboard Hints */}
      <div className="fixed bottom-4 right-4 bg-gray-900/90 border border-gray-700 rounded-lg px-4 py-2 text-xs text-gray-400">
        <p>Press <kbd className="px-2 py-1 bg-gray-800 rounded">ESC</kbd> to close</p>
      </div>
    </div>
  );
}
