import React, { useId, useRef, useState } from 'react';
import { AlertCircle, ShieldCheck, UploadCloud } from 'lucide-react';

interface FileDropZoneProps {
  accept: string;
  multiple?: boolean;
  maxSizeMB?: number;
  title: string;
  subtitle: string;
  onFilesSelected: (files: File[]) => void;
  validateFile?: (file: File) => string | null;
}

export const FileDropZone: React.FC<FileDropZoneProps> = ({
  accept,
  multiple = false,
  maxSizeMB = 100,
  title,
  subtitle,
  onFilesSelected,
  validateFile,
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const files = Array.from(fileList);
    const chosen = multiple ? files : [files[0]];
    const valid: File[] = [];
    const errors: string[] = [];

    for (const file of chosen) {
      if (file.size > maxSizeMB * 1024 * 1024) {
        errors.push(`"${file.name}" is larger than the ${maxSizeMB} MB limit.`);
        continue;
      }
      if (validateFile) {
        const customErr = validateFile(file);
        if (customErr) {
          errors.push(customErr);
          continue;
        }
      }
      valid.push(file);
    }

    if (errors.length > 0) {
      setError(errors[0]);
    }
    if (valid.length > 0) {
      onFilesSelected(valid);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        aria-label={title}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`group relative rounded-[22px] border-2 border-dashed p-6 sm:p-8 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F135] ${
          isDragging
            ? 'border-[#C6F135] bg-[#C6F135]/10'
            : 'border-black/15 dark:border-white/12 bg-white/70 dark:bg-[#151B2D]/70 hover:border-[#C6F135]/70'
        }`}
      >
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(e) => {
            processFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C6F135]/15 text-[#4D7C0F] dark:text-[#C6F135]">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
          {title}
        </p>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">{subtitle}</p>
        <div className="mt-4 inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] text-sm font-semibold shadow-sm transition-transform group-hover:scale-[1.01]">
          {multiple ? 'Choose Files' : 'Choose File'}
        </div>
        <p className="mt-3 inline-flex items-center justify-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] w-full">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE] shrink-0" />
          <span>Files stay on your device.</span>
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
