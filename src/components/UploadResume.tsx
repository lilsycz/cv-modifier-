"use client";

import React, { useRef, useState } from "react";

const ACCEPT = ["application/pdf", "image/png", "image/jpeg"];

export function UploadResume({
  onUploadedText,
}: {
  onUploadedText: (rawText: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<string>("");

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const f = files[0];
    if (!ACCEPT.includes(f.type)) {
      setStatus("Unsupported file type.");
      return;
    }

    setStatus("Uploading…");
    const form = new FormData();
    form.append("file", f);

    const res = await fetch("/api/intake/upload", { method: "POST", body: form });
    if (!res.ok) {
      setStatus("Upload failed.");
      return;
    }
    const data = await res.json();
    const rawText = data?.rawText ?? "";
    setStatus("Done.");
    onUploadedText(rawText);
  };

  return (
    <div className="w-full">
      <div
        className={`rounded-2xl border p-8 bg-white text-center transition ${
          isDragging ? "border-black" : "border-neutral-200"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <div className="text-sm text-neutral-700">Drag & drop PDF / PNG / JPG</div>
        <div className="text-xs text-neutral-500 mt-2">Or</div>
        <button
          className="mt-3 h-10 px-4 rounded-xl border bg-white text-sm"
          onClick={() => inputRef.current?.click()}
          type="button"
        >
          Choose file
        </button>
        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {status ? <div className="mt-4 text-xs text-neutral-600">{status}</div> : null}
      </div>
    </div>
  );
}
