"use client";
import React from "react";

type Critique = {
  level: "致命" | "重要" | "微瑕";
  badge: "red" | "orange" | "blue";
  title: string;
  suggestion: string;
};

function badgeClass(b: Critique["badge"]) {
  if (b === "red") return "border-red-500 text-red-700 bg-red-50";
  if (b === "orange") return "border-orange-500 text-orange-700 bg-orange-50";
  return "border-blue-500 text-blue-700 bg-blue-50";
}

export default function CritiquePanel({ critiques }: { critiques: Critique[] }) {
  return (
    <aside className="rounded-2xl border p-4">
      <div className="text-sm font-medium">诊断意见</div>
      <div className="mt-3 space-y-3">
        {critiques.map((c, i) => (
          <div key={i} className="rounded-2xl border p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm font-semibold">{c.title}</div>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${badgeClass(c.badge)}`}>
                {c.level}
              </span>
            </div>
            <div className="mt-2 text-xs text-neutral-700">
              可执行建议：{c.suggestion}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
