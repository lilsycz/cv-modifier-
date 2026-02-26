"use client";

import React, { useEffect, useRef, useState } from "react";

type Lang = "zh-CN" | "en-US";

function getSpeechRecognition(): any | null {
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export default function IntakeVoiceText({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [lang, setLang] = useState<Lang>("zh-CN");
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState("");
  const recRef = useRef<any>(null);

  useEffect(() => {
    const SR = getSpeechRecognition();
    if (!SR) return;

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.lang = lang;

    rec.onresult = (event: any) => {
      let interimText = "";
      let finalText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        const t = r[0]?.transcript ?? "";
        if (r.isFinal) finalText += t;
        else interimText += t;
      }

      if (finalText.trim()) {
        onChange(
          (value + (value.endsWith("\n") || value.length === 0 ? "" : "\n") + finalText).trimEnd() + "\n"
        );
      }
      setInterim(interimText);
    };

    rec.onerror = () => {
      setIsListening(false);
      setInterim("");
    };

    rec.onend = () => {
      setIsListening(false);
      setInterim("");
    };

    recRef.current = rec;
  }, [lang, value, onChange]);

  useEffect(() => {
    if (recRef.current) recRef.current.lang = lang;
  }, [lang]);

  const toggle = () => {
    const rec = recRef.current;
    if (!rec) return;

    if (isListening) {
      rec.stop();
      setIsListening(false);
      setInterim("");
      return;
    }
    setIsListening(true);
    rec.start();
  };

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 mb-3">
        <button
          className={`h-12 w-12 rounded-full border shadow-sm flex items-center justify-center ${
            isListening ? "bg-black text-white" : "bg-white"
          }`}
          onClick={toggle}
          type="button"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Z" stroke="currentColor" strokeWidth="2"/>
            <path d="M19 11a7 7 0 0 1-14 0" stroke="currentColor" strokeWidth="2"/>
            <path d="M12 18v3" stroke="currentColor" strokeWidth="2"/>
            <path d="M8 21h8" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </button>

        <select
          className="h-12 rounded-xl border px-3 text-sm bg-white"
          value={lang}
          onChange={(e) => setLang(e.target.value as Lang)}
        >
          <option value="zh-CN">中文</option>
          <option value="en-US">English</option>
        </select>

        <div className="text-sm text-neutral-600">
          {isListening ? "Listening…" : "Idle"}
        </div>
      </div>

      <div className="rounded-2xl border bg-white p-3">
        <textarea
          className="w-full min-h-[220px] outline-none text-sm leading-6"
          value={value + (interim ? `\n${interim}` : "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder="说/写你的经历。实时转录会出现在这里。"
        />
        <div className="mt-2 flex justify-end">
          <button
            className="text-xs text-neutral-500 hover:text-black"
            onClick={() => onChange("")}
            type="button"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
