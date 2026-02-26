"use client";
import React from "react";

type Row = { dimension: string; dna: string; jd: string; coverage: "high"|"medium"|"low"; evidence: string[] };

export default function FitCheckView({
  score,
  verdict,
  whyFit,
  gaps,
  table,
  alternatives,
  onProceed,
}: {
  score: number;
  verdict: "Go for it" | "Stretch goal" | "Pivot needed";
  whyFit: string[];
  gaps: string[];
  table: Row[];
  alternatives: {title: string; reason: string}[];
  onProceed: () => void;
}) {
  const badge = verdict === "Go for it" ? "border-black" : verdict === "Stretch goal" ? "border-neutral-400" : "border-red-500";
  const covText = (c: Row["coverage"]) => (c === "high" ? "高" : c === "medium" ? "中" : "低");

  return (
    <section className="rounded-2xl border p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-medium">Fit Check</div>
          <div className="text-xs text-neutral-600">职业 DNA vs JD 要求</div>
        </div>
        <div className={`rounded-2xl border px-4 py-2 ${badge}`}>
          <div className="text-xs text-neutral-600">Score</div>
          <div className="text-xl font-semibold">{score}</div>
          <div className="text-xs">{verdict}</div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-xs text-neutral-600">
            <tr>
              <th className="p-3 text-left w-[120px]">维度</th>
              <th className="p-3 text-left">你的 DNA</th>
              <th className="p-3 text-left">JD 要求</th>
              <th className="p-3 text-left w-[80px]">覆盖</th>
            </tr>
          </thead>
          <tbody>
            {table.map((r, i) => (
              <tr key={i} className="border-t">
                <td className="p-3 font-medium">{r.dimension}</td>
                <td className="p-3 text-neutral-800">{r.dna}</td>
                <td className="p-3 text-neutral-800">{r.jd}</td>
                <td className="p-3">{covText(r.coverage)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border p-4">
          <div className="text-xs font-medium">为何匹配</div>
          <ul className="mt-2 space-y-1 text-sm">
            {whyFit.map((x, i) => <li key={i}>• {x}</li>)}
          </ul>
        </div>
        <div className="rounded-2xl border p-4">
          <div className="text-xs font-medium">差距</div>
          <ul className="mt-2 space-y-1 text-sm">
            {gaps.map((x, i) => <li key={i}>• {x}</li>)}
          </ul>
        </div>
      </div>

      {alternatives?.length ? (
        <div className="mt-4 rounded-2xl border p-4">
          <div className="text-xs font-medium">替代职位建议</div>
          <ul className="mt-2 space-y-1 text-sm">
            {alternatives.map((a, i) => (
              <li key={i}>• {a.title} — <span className="text-neutral-600">{a.reason}</span></li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 flex justify-end">
        <button className="h-10 rounded-xl border px-4 text-sm" onClick={onProceed} type="button">
          Proceed to Resume Draft
        </button>
      </div>
    </section>
  );
}
