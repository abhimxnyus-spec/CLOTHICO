import React, { useRef, useState, useCallback } from 'react';
import {
  CloudUpload,
  FileImage,
  FileText,
  File as FileIcon,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export type FileStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface FileItem {
  id: string;
  file: File;
  progress: number;
  status: FileStatus;
  errorMessage?: string;
}

export interface FileUploadProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onDrop'> {
  onFilesAdded?: (files: File[]) => void;
  onFileRemove?: (id: string) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  accept?: string;
  files?: FileItem[];
  title?: string;
  subtitle?: string;
}

export function FileUpload({
  onFilesAdded,
  onFileRemove,
  maxFiles = 1,
  maxSizeMB = 10,
  accept = 'image/jpeg,image/png,image/webp',
  files = [],
  title = 'Upload custom artwork',
  subtitle = 'Drag and drop your print graphic, logo, or photo.',
  className = '',
  ...props
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const droppedFiles = Array.from(e.dataTransfer.files);
        onFilesAdded?.(droppedFiles);
      }
    },
    [onFilesAdded]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        const selectedFiles = Array.from(e.target.files);
        onFilesAdded?.(selectedFiles);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [onFilesAdded]
  );

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes('image/')) {
      return <FileImage className="text-[#FF4D1C] h-4 w-4" strokeWidth={1.5} />;
    }
    if (fileType.includes('pdf')) {
      return <FileText className="text-[#E5484D] h-4 w-4" strokeWidth={1.5} />;
    }
    return <FileIcon className="text-[#EFE9DE] h-4 w-4" strokeWidth={1.5} />;
  };

  return (
    <div className={`w-full space-y-3 ${className}`} {...props}>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`group relative cursor-pointer overflow-hidden rounded-[16px] border border-[#EFE9DE]/10 bg-[#161513] p-3 transition-colors duration-150 ${
          isDragging ? 'border-[#FF4D1C]' : 'hover:border-[#EFE9DE]/20'
        }`}
      >
        <div
          className={`relative flex flex-col items-center justify-center rounded-[12px] border border-dashed px-4 py-6 text-center transition-colors duration-150 ${
            isDragging
              ? 'border-[#FF4D1C] bg-[#262421]'
              : 'border-[#EFE9DE]/18 bg-[#1C1A18]/60 hover:bg-[#1C1A18]'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            multiple={maxFiles > 1}
            accept={accept}
            onChange={handleFileSelect}
          />
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#FF4D1C]/12 text-[#FF4D1C] transition-colors group-hover:bg-[#FF4D1C]/20">
            <CloudUpload className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <h3 className="font-[family-name:var(--font-display)] text-sm font-medium text-[#EFE9DE]">
            {title}
          </h3>
          <p className="mt-1 text-xs text-[#AAA398]">{subtitle}</p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
            JPG, PNG, WebP only · max {maxSizeMB}MB
          </p>
        </div>

        {files.length > 0 && (
          <div className="mt-3 space-y-2 px-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#AAA398]">Uploaded artwork</span>
              <span className="font-[family-name:var(--font-mono)] text-[#8A847A]">
                {files.length} / {maxFiles}
              </span>
            </div>

            {files.map((fileItem) => (
              <div
                key={fileItem.id}
                className="relative flex items-center gap-3 overflow-hidden rounded-[10px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-2.5"
              >
                {fileItem.status === 'uploading' && (
                  <div className="absolute bottom-0 left-0 h-0.5 w-full bg-[#262421]">
                    <div
                      className="h-full bg-[#FF4D1C] transition-all duration-200"
                      style={{ width: `${fileItem.progress}%` }}
                    />
                  </div>
                )}

                <div className="flex-shrink-0 rounded-lg bg-[#262421] p-2">
                  {getFileIcon(fileItem.file.type)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-medium text-[#EFE9DE]">
                      {fileItem.file.name}
                    </p>
                    <div className="flex flex-shrink-0 items-center gap-1.5">
                      {fileItem.status === 'success' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#4CC38A]/12 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[#4CC38A]">
                          <CheckCircle2 className="h-3 w-3" strokeWidth={1.5} />
                          Ready
                        </span>
                      )}
                      {fileItem.status === 'error' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#E5484D]/15 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[#E5484D]">
                          <AlertCircle className="h-3 w-3" strokeWidth={1.5} />
                          Error
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onFileRemove?.(fileItem.id);
                        }}
                        aria-label="Remove file"
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#8A847A] hover:bg-[#262421] hover:text-[#E5484D] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                    <span>{formatFileSize(fileItem.file.size)}</span>
                    {fileItem.errorMessage && (
                      <>
                        <span>·</span>
                        <span className="text-[#E5484D] truncate">
                          {fileItem.errorMessage}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
