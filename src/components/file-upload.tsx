"use client";

import { useCallback, useRef, useState } from "react";
import type { UploadedFile } from "@/lib/types";

const ALLOWED_EXT = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
];
const ALLOWED_MIME = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per file (server limit)
const MAX_FILES = 8;

function formatSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function isAllowed(file: File) {
  const name = file.name.toLowerCase();
  const byExt = ALLOWED_EXT.some((ext) => name.endsWith(ext));
  const byMime = !file.type || ALLOWED_MIME.includes(file.type);
  return byExt && byMime;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function FileUpload({
  files,
  onChange,
  label = "Supporting documents",
  hint = "PDF, DOCX, XLSX, or images · max 5 MB each · up to 8 files",
  requiredHint,
}: {
  files: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
  label?: string;
  hint?: string;
  requiredHint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const addFiles = useCallback(
    async (list: FileList | File[]) => {
      setError("");
      const incoming = Array.from(list);
      if (!incoming.length) return;

      if (files.length + incoming.length > MAX_FILES) {
        setError(`You can upload at most ${MAX_FILES} files.`);
        return;
      }

      setBusy(true);
      try {
        const next: UploadedFile[] = [...files];
        for (const file of incoming) {
          if (!isAllowed(file)) {
            setError(`"${file.name}" is not an allowed type.`);
            continue;
          }
          if (file.size > MAX_BYTES) {
            setError(`"${file.name}" exceeds 5 MB. Please upload a smaller file.`);
            continue;
          }
          if (next.some((f) => f.name === file.name && f.size === file.size)) {
            continue;
          }
          const dataUrl = await readAsDataUrl(file);
          next.push({
            id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            size: file.size,
            type: file.type || "application/octet-stream",
            dataUrl,
            uploadedAt: new Date().toISOString(),
          });
        }
        onChange(next);
      } catch {
        setError("Could not read one or more files. Please try again.");
      } finally {
        setBusy(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [files, onChange]
  );

  function removeFile(id: string) {
    onChange(files.filter((f) => f.id !== id));
  }

  return (
    <div className="space-y-3">
      <div>
        <div className="text-sm font-medium text-ink">{label}</div>
        <p className="mt-0.5 text-xs text-muted">{hint}</p>
        {requiredHint && (
          <p className="mt-1 text-xs text-warn">{requiredHint}</p>
        )}
      </div>

      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files?.length) void addFiles(e.dataTransfer.files);
        }}
        className={`cursor-pointer rounded-lg border-2 border-dashed px-4 py-8 text-center transition ${
          dragging
            ? "border-teal bg-teal/10"
            : "border-line bg-sand/40 hover:border-teal hover:bg-sand/70"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,application/pdf,image/*"
          onChange={(e) => {
            if (e.target.files?.length) void addFiles(e.target.files);
          }}
        />
        <div className="text-sm font-medium text-navy">
          {busy ? "Uploading…" : "Drop files here or click to browse"}
        </div>
        <div className="mt-1 text-xs text-muted">
          CV of PI/Co-Is, affiliation proof, IEC certificate, publications, etc.
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((f) => (
            <li
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <div className="truncate font-medium text-navy">{f.name}</div>
                <div className="text-xs text-muted">
                  {formatSize(f.size)} · {f.type.split("/").pop()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={f.dataUrl}
                  download={f.name}
                  className="rounded border border-line px-2 py-1 text-xs text-teal hover:bg-sand"
                  onClick={(e) => e.stopPropagation()}
                >
                  Download
                </a>
                {f.type.startsWith("image/") && (
                  <a
                    href={f.dataUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded border border-line px-2 py-1 text-xs hover:bg-sand"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Preview
                  </a>
                )}
                <button
                  type="button"
                  className="rounded border border-line px-2 py-1 text-xs text-danger hover:bg-sand"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(f.id);
                  }}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AttachmentList({ files }: { files?: UploadedFile[] }) {
  if (!files?.length) {
    return <p className="text-sm text-muted">No documents uploaded.</p>;
  }
  return (
    <ul className="space-y-2">
      {files.map((f) => (
        <li
          key={f.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm"
        >
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium text-navy" title={f.name}>
              {f.name}
            </div>
            <div className="text-xs text-muted">{formatSize(f.size)}</div>
          </div>
          <a
            href={f.dataUrl}
            download={f.name}
            className="btn-ghost btn-sm"
          >
            Download
          </a>
        </li>
      ))}
    </ul>
  );
}
