"use client";
import React, { useEffect, useState } from "react";

export default function PrintPage() {
  const [text, setText] = useState("");

  useEffect(() => {
    const v = window.localStorage.getItem("print_resume") || "";
    setText(v);
    setTimeout(() => window.print(), 50);
  }, []);

  return (
    <main className="bg-white text-black">
      <style>{`
        @page { size: A4; margin: 12mm; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <div style={{ width: "210mm", minHeight: "297mm", margin: "0 auto", padding: "12mm" }}>
        <pre style={{ whiteSpace: "pre-wrap", fontSize: "11pt", lineHeight: 1.35, fontFamily: "Arial, Helvetica, sans-serif" }}>
          {text}
        </pre>
      </div>
    </main>
  );
}
