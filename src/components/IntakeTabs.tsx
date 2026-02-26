"use client";

import React, { useState } from "react";
import IntakeVoiceText from "./IntakeVoiceText";
import { UploadResume } from "./UploadResume";

export default function IntakeTabs({
  rawText,
  setRawText,
}: {
  rawText: string;
  setRawText: (t: string) => void;
}) {
  const [tab, setTab] = useState<"intake" | "upload">("intake");

  return (
    <div className="w-full">
      <div className="inline-flex rounded-2xl border bg-white p-1">
        <button
          className={`h-10 px-4 rounded-xl text-sm ${tab === "intake" ? "bg-black text-white" : ""}`}
          onClick={() => setTab("intake")}
          type="button"
        >
          Speak / Write
        </button>
        <button
          className={`h-10 px-4 rounded-xl text-sm ${tab === "upload" ? "bg-black text-white" : ""}`}
          onClick={() => setTab("upload")}
          type="button"
        >
          Upload file
        </button>
      </div>

      <div className="mt-4">
        {tab === "intake" ? (
          <IntakeVoiceText value={rawText} onChange={setRawText} />
        ) : (
          <UploadResume onUploadedText={(t) => setRawText((rawText ? rawText + "\n\n" : "") + t)} />
        )}
      </div>
    </div>
  );
}
