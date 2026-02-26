"use client";
import React from "react";
import CritiquePanel from "./CritiquePanel";
import ExportToolbar from "./ExportToolbar";

type Critique = {
  level: "致命" | "重要" | "微瑕";
  badge: "red" | "orange" | "blue";
  title: string;
  suggestion: string;
};

export default function ResumeDraftView({
  lang,
  resumeText,
  critiques,
  notes,
  setNotes,
  onIterate,
  onPolish,
  status,
  polished,
  onPrintPdf,
  onBack,
}: {
  lang: "zh" | "en";
  resumeText: string;
  critiques: Critique[];
  notes: string;
  setNotes: (v: string) => void;
  onIterate: () => void;
  onPolish: () => void;
  status: string;
  polished: string;
  onPrintPdf: () => void;
  onBack: () => void;
}) {
  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 rounded-2xl border p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Resume Draft</div>
            <div className="text-xs text-neutral-600">{status}</div>
          </div>
          <div className="flex items-center gap-2">

            <button
              className="h-10 rounded-xl border px-4 text-sm" onClick={onBack} type="button">
              Back
            </button>
            <button className="h-10 rounded-xl border px-4 text-sm" onClick={onIterate} type="button">
              应用反馈并迭代
            </button>
            <button className="h-10 rounded-xl border px-4 text-sm" onClick={onPolish} type="button">
              最终 ATS 抛光
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4">
          <ExportToolbar lang={lang} resumeText={resumeText} onPrintPdf={onPrintPdf} />
          <div className="rounded-2xl border bg-neutral-50 p-3">
            <div className="text-xs text-neutral-600 mb-2">草稿预览</div>
            <pre className="whitespace-pre-wrap text-xs leading-5 text-neutral-900">
              {resumeText}
            </pre>
          </div>

          <div className="rounded-2xl border p-3">
            <div className="text-xs text-neutral-600 mb-2">补充/更正（用于迭代）</div>
            <textarea
              className="w-full min-h-[110px] outline-none text-sm leading-6"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="补充指标、规模、职责、时间线、工具、链接等。"
            />
          </div>

          {polished ? (
            <div className="rounded-2xl border bg-white p-3">
              <div className="text-xs text-neutral-600 mb-2">ATS 抛光结果（最终版）</div>
              <pre className="whitespace-pre-wrap text-xs leading-5 text-neutral-900">
                {polished}
              </pre>
            </div>
          ) : null}
        </div>
      </div>

      <CritiquePanel critiques={critiques} />
    </section>
  );
}
