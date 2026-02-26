"use client";
import React from "react";

export default function JdInput({
  jdText,
  setJdText,
  onAnalyze,
  status,
  onBack,
}: {
  jdText: string;
  setJdText: (v: string) => void;
  onAnalyze: () => void;
  status: string;
  onBack: () => void;
}) {
  return (
    <section className="rounded-2xl border p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            className="h-10 rounded-xl border px-4 text-sm"
            type="button"
            onClick={onBack}
          >
            Back
          </button>

          <div className="text-sm font-medium">JD Input</div>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="h-10 rounded-xl border px-4 text-sm"
            type="button"
            onClick={onAnalyze}
          >
            Analyze
          </button>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border bg-white p-3">
        <textarea
          className="w-full min-h-[240px] outline-none text-sm leading-6"
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="Paste target JD here."
        />
      </div>
    </section>
  );
}
