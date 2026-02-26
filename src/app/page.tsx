"use client";

import React, { useMemo, useState, useEffect } from "react";
import IntakeTabs from "../components/IntakeTabs";
import JdInput from "../components/JdInput";
import FitCheckView from "../components/FitCheckView";
import ResumeDraftView from "@/components/ResumeDraftView";

type Experience = {
  type: "work" | "project" | "education" | "other";
  title: string;
  org: string;
  dates: string;
  location: string;
  context: string;
  actions: string[];
  tools: string[];
  results: string[];
  artifacts: string[];
  evidence_strength: "weak" | "medium" | "strong";
  tags: string[];
};

type ExperienceDoc = {
  experiences: Experience[];
  gaps: string[];
};

type JDAnalysis = {
  must_haves: string[];
  nice_to_haves: string[];
  keywords: string[];
  responsibilities: string[];
  seniority_signals: string[];
};

type FitResult = {
  score: number;
  verdict: "Go for it" | "Stretch goal" | "Pivot needed";
  why_fit: string[];
  gaps: string[];
  dna_vs_jd_table: Array<{ dimension: string; dna: string; jd: string; coverage: "high" | "medium" | "low"; evidence: string[] }>;
  alternatives: Array<{ title: string; reason: string }>;
};

type Critique = {
  level: "致命" | "重要" | "微瑕";
  badge: "red" | "orange" | "blue";
  title: string;
  suggestion: string;
};

export default function Page() {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [lang, setLang] = useState<"zh" | "en">("zh");

  const ui = useMemo(() => {
    const ZH = {
      steps: ["Intake", "JD 输入", "匹配度检查", "简历草稿"],
      nav: { intake: "Intake", jd: "JD", fit: "Fit", draft: "Draft" },
      intake: {
        title: "Intake",
        btn: "生成经历文档",
        empty: "生成 Experience Document 后展示结构化输出。",
      },
      output: { title: "Output", copy: "复制 JSON" },
      fit: {
        title: "匹配度检查（Fit Check）",
        hint: "基于 ExperienceDoc 与 JDAnalysis 的规则评分（MVP）",
        back: "返回",
        rerun: "重新计算",
        scoring: "评分中…",
      },
      status: {
        processing: "处理中…",
        analyzing: "分析中…",
        scoring: "计算中…",
        drafting: "生成草稿 + 诊断中…",
        polishing: "ATS 抛光中…",
        done: "完成。",
        failed: "失败。",
      },
      draft: {
        drafting: "生成中…",
        pending: { title: "等待诊断", suggestion: "生成完成后显示" },
      },
    };

    const EN = {
      steps: ["Intake", "JD Input", "Fit Check", "Resume Draft"],
      nav: { intake: "Intake", jd: "JD", fit: "Fit", draft: "Draft" },
      intake: {
        title: "Intake",
        btn: "Generate Experience Doc",
        empty: "Generate Experience Document to see structured output.",
      },
      output: { title: "Output", copy: "Copy JSON" },
      fit: {
        title: "Fit Check",
        hint: "Rule-based scoring from ExperienceDoc vs JDAnalysis (MVP)",
        back: "Back",
        rerun: "Re-run",
        scoring: "Scoring…",
      },
      status: {
        processing: "Processing…",
        analyzing: "Analyzing…",
        scoring: "Scoring…",
        drafting: "Drafting + diagnosing…",
        polishing: "ATS polishing…",
        done: "Done.",
        failed: "Failed.",
      },
      draft: {
        drafting: "Drafting…",
        pending: { title: "Pending", suggestion: "Will appear after generation" },
      },
    };

    return lang === "zh" ? ZH : EN;
  }, [lang]);

  const [resumeStatus, setResumeStatus] = useState("");
  const [resumeText, setResumeText] = useState<string>("");
  const [resumeJson, setResumeJson] = useState<any>(null);
  const [critiques, setCritiques] = useState<Critique[]>([]);
  const [notes, setNotes] = useState<string>("");
  const [polished, setPolished] = useState<string>("");

  // Intake
  const [rawText, setRawText] = useState("");
  const [cleanText, setCleanText] = useState("");
  const [doc, setDoc] = useState<ExperienceDoc | null>(null);
  const [selected, setSelected] = useState<number>(0);
  const [intakeStatus, setIntakeStatus] = useState<string>("");

  // JD
  const [jdText, setJdText] = useState("");
  const [jdStatus, setJdStatus] = useState("");
  const [jdAnalysis, setJdAnalysis] = useState<JDAnalysis | null>(null);

  // Fit
  const [fitStatus, setFitStatus] = useState("");
  const [fit, setFit] = useState<FitResult | null>(null);

  const selectedExp = useMemo(() => {
    if (!doc?.experiences?.length) return null;
    return doc.experiences[Math.min(selected, doc.experiences.length - 1)];
  }, [doc, selected]);

  const buildExperienceDoc = async () => {
    setIntakeStatus(ui.status.processing);
    setDoc(null);
    setCleanText("");

    const res = await fetch("/api/intake/clean", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rawText, lang }),
    });

    if (!res.ok) {
      setIntakeStatus(ui.status.failed);
      return;
    }

    const data = await res.json();
    setCleanText(data?.cleanText ?? "");
    setDoc(data?.experienceDoc ?? null);
    setSelected(0);
    setIntakeStatus(ui.status.done);
    setStep(1);
  };

  const analyzeJD = async () => {
    setJdStatus(ui.status.analyzing);
    setJdAnalysis(null);
    setFit(null);

    const res = await fetch("/api/jd/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jdText, lang }),
    });

    if (!res.ok) {
      setJdStatus(ui.status.failed);
      return;
    }

    const data = await res.json();
    setJdAnalysis(data);
    setJdStatus(ui.status.done);
    setStep(2);
  };

  const runFitCheck = async () => {
    if (!doc || !jdAnalysis) return;
    setFitStatus(ui.status.scoring);
    setFit(null);

    const res = await fetch("/api/fitcheck", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ experienceDoc: doc, jdAnalysis, lang }),
    });

    if (!res.ok) {
      setFitStatus(ui.status.failed);
      return;
    }

    const data = await res.json();
    setFit(data);
    setFitStatus(ui.status.done);
  };

  const generateDraft = async (extraNotes: string) => {
    if (!doc || !jdAnalysis) return;

    setResumeStatus(ui.status.drafting);
    setPolished("");

    const res = await fetch("/api/resume/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ experienceDoc: doc, jdAnalysis, notes: extraNotes, lang }),
    });

    if (!res.ok) {
      setResumeStatus(ui.status.failed);
      return;
    }

    const data = await res.json();
    setResumeJson(data.resumeJson);
    setResumeText(data.resumeText);
    setCritiques(data.critiques ?? []);
    setResumeStatus(ui.status.done);
  };

  const finalPolish = async () => {
    if (!resumeJson || !jdAnalysis) return;
    setResumeStatus(ui.status.polishing);

    const res = await fetch("/api/resume/polish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeJson, jdAnalysis, lang }),
    });

    if (!res.ok) {
      setResumeStatus(ui.status.failed);
      return;
    }

    const data = await res.json();
    setPolished(data.resumeText ?? "");
    setResumeStatus(ui.status.done);
  };

  const printPdf = () => {
    const text = (polished?.trim() ? polished : resumeText).trim();
    if (!text) return;
    window.localStorage.setItem("print_resume", text);
    window.open("/print", "_blank");
  };

  useEffect(() => {
    if (step === 2 && doc && jdAnalysis && !fit) runFitCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const stepName = ui.steps[step] ?? "";

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold">Don’t Start From JD</h1>
            <div className="text-sm text-neutral-600">Step {step + 1} — {stepName}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button className="h-10 rounded-xl border px-4 text-sm" type="button" onClick={() => setStep(0)}>
              {ui.nav.intake}
            </button>
            <button
              className="h-10 rounded-xl border px-4 text-sm"
              type="button"
              onClick={() => setStep(1)}
              disabled={!doc}
            >
              {ui.nav.jd}
            </button>
            <button
              className="h-10 rounded-xl border px-4 text-sm"
              type="button"
              onClick={() => setStep(2)}
              disabled={!doc || !jdAnalysis}
            >
              {ui.nav.fit}
            </button>
            <button
              className="h-10 rounded-xl border px-4 text-sm"
              type="button"
              onClick={() => setStep(3)}
              disabled={!resumeText}
            >
              {ui.nav.draft}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              className={`h-10 rounded-xl border px-4 text-sm ${lang === "zh" ? "border-black" : ""}`}
              type="button"
              onClick={() => setLang("zh")}
            >
              中文
            </button>
            <button
              className={`h-10 rounded-xl border px-4 text-sm ${lang === "en" ? "border-black" : ""}`}
              type="button"
              onClick={() => setLang("en")}
            >
              English
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6">
          {step === 0 ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border p-5">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium mb-3">{ui.intake.title}</div>
                  <div className="flex items-center gap-2">
                    <button
                      className="h-10 rounded-xl border px-4 text-sm"
                      onClick={buildExperienceDoc}
                      type="button"
                      disabled={!rawText.trim()}
                    >
                      {ui.intake.btn}
                    </button>
                    <div className="text-xs text-neutral-600">{intakeStatus}</div>
                  </div>
                </div>
                <IntakeTabs rawText={rawText} setRawText={setRawText} />
              </section>

              <section className="rounded-2xl border p-5">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{ui.output.title}</div>
                  {doc ? (
                    <button
                      className="text-xs text-neutral-600 hover:text-black"
                      type="button"
                      onClick={() => navigator.clipboard.writeText(JSON.stringify(doc, null, 2))}
                    >
                      {ui.output.copy}
                    </button>
                  ) : null}
                </div>

                {!doc ? (
                  <div className="mt-4 text-sm text-neutral-600">{ui.intake.empty}</div>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border p-3">
                      <div className="text-xs text-neutral-500 mb-2">Experiences</div>
                      <div className="space-y-2">
                        {doc.experiences.map((e, idx) => (
                          <button
                            key={idx}
                            className={`w-full text-left rounded-xl border px-3 py-2 text-sm ${
                              idx === selected ? "border-black" : "border-neutral-200"
                            }`}
                            onClick={() => setSelected(idx)}
                            type="button"
                          >
                            <div className="font-medium">{e.title} — {e.org}</div>
                            <div className="text-xs text-neutral-600 mt-1">{e.dates} · {e.location} · {e.type}</div>
                          </button>
                        ))}
                      </div>
                      <div className="mt-4 rounded-xl bg-neutral-50 p-3">
                        <div className="text-xs font-medium">Gaps</div>
                        <ul className="mt-2 list-disc pl-5 text-xs text-neutral-700 space-y-1">
                          {doc.gaps.map((g, i) => (
                            <li key={i}>{g}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="rounded-2xl border p-3">
                      <div className="text-xs text-neutral-500 mb-2">Selected</div>
                      {!selectedExp ? null : (
                        <div className="space-y-3">
                          <div>
                            <div className="text-sm font-semibold">{selectedExp.title} — {selectedExp.org}</div>
                            <div className="text-xs text-neutral-600">{selectedExp.dates} · {selectedExp.location} · {selectedExp.type}</div>
                          </div>
                          <div>
                            <div className="text-xs font-medium">Actions</div>
                            <ul className="mt-1 list-disc pl-5 text-xs text-neutral-700 space-y-1">
                              {(selectedExp.actions ?? []).map((x, i) => (
                                <li key={i}>{x}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {(selectedExp.tools ?? []).map((t, i) => (
                              <span key={i} className="text-xs rounded-full border px-2 py-1">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {cleanText ? (
                  <div className="mt-6">
                    <div className="text-xs text-neutral-500 mb-2">Cleaned text</div>
                    <pre className="whitespace-pre-wrap rounded-2xl border p-3 text-xs text-neutral-800 bg-neutral-50">
                      {cleanText}
                    </pre>
                  </div>
                ) : null}
              </section>
            </div>
          ) : null}

          {step === 1 ? (
            <JdInput
              jdText={jdText}
              setJdText={setJdText}
              onAnalyze={analyzeJD}
              status={jdStatus}
              onBack={() => setStep(0)}
            />
          ) : null}

          {step === 2 ? (
            <div className="grid grid-cols-1 gap-6">
              <section className="rounded-2xl border p-5">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{ui.fit.title}</div>
                  <div className="flex items-center gap-2">
                    <button className="h-10 rounded-xl border px-4 text-sm" type="button" onClick={() => setStep(1)}>
                      {ui.fit.back}
                    </button>
                    <button className="h-10 rounded-xl border px-4 text-sm" type="button" onClick={runFitCheck}>
                      {ui.fit.rerun}
                    </button>
                    <div className="text-xs text-neutral-600">{fitStatus}</div>
                  </div>
                </div>
                <div className="mt-2 text-xs text-neutral-600">{ui.fit.hint}</div>
              </section>

              {fit ? (
                <FitCheckView
                  score={fit.score}
                  verdict={fit.verdict}
                  whyFit={fit.why_fit}
                  gaps={fit.gaps}
                  table={fit.dna_vs_jd_table}
                  alternatives={fit.alternatives}
                  onProceed={() => {
                    setStep(3);
                    generateDraft(notes);
                  }}
                />
              ) : (
                <div className="rounded-2xl border p-5 text-sm text-neutral-600">{ui.fit.scoring}</div>
              )}
            </div>
          ) : null}

          {step === 3 ? (
            <ResumeDraftView
              lang={lang}
              resumeText={resumeText || ui.draft.drafting}
              critiques={
                critiques.length
                  ? critiques
                  : [{ level: "微瑕", badge: "blue", title: ui.draft.pending.title, suggestion: ui.draft.pending.suggestion }]
              }
              notes={notes}
              setNotes={setNotes}
              onIterate={() => generateDraft(notes)}
              onPolish={finalPolish}
              status={resumeStatus}
              polished={polished}
              onPrintPdf={printPdf}
              onBack={() => setStep(2)}
            />
          ) : null}
        </div>
      </div>
    </main>
  );
}
