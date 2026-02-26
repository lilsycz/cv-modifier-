"use client";
import React from "react";
import { saveAs } from "file-saver";
import { Document, Packer, Paragraph, TextRun } from "docx";

function downloadText(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  saveAs(blob, filename);
}

function toDocx(resumeText: string, filename: string) {
  const lines = resumeText.split("\n");
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: lines.map((line) =>
          new Paragraph({
            children: [new TextRun({ text: line || " ", font: "Calibri", size: 22 })],
          })
        ),
      },
    ],
  });

  Packer.toBlob(doc).then((blob) => saveAs(blob, filename));
}

export default function ExportToolbar({
  lang,
  resumeText,
  onPrintPdf,
}: {
  lang: "zh" | "en";
  resumeText: string;
  onPrintPdf: () => void;
}) {
  const labels =
    lang === "zh"
      ? { pdf: "导出 PDF", docx: "导出 DOCX", txt: "导出 TXT(MD)" }
      : { pdf: "Export PDF", docx: "Export DOCX", txt: "Export TXT(MD)" };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border p-3">
      <button className="h-10 rounded-xl border px-4 text-sm" type="button" onClick={onPrintPdf}>
        {labels.pdf}
      </button>
      <button
        className="h-10 rounded-xl border px-4 text-sm"
        type="button"
        onClick={() => toDocx(resumeText, "resume.docx")}
        disabled={!resumeText.trim()}
      >
        {labels.docx}
      </button>
      <button
        className="h-10 rounded-xl border px-4 text-sm"
        type="button"
        onClick={() => downloadText("resume.md", resumeText, "text/markdown;charset=utf-8")}
        disabled={!resumeText.trim()}
      >
        {labels.txt}
      </button>
    </div>
  );
}
