import { NextResponse } from "next/server";

type CritiqueLevel = "致命" | "重要" | "微瑕";
type Critique = {
  level: CritiqueLevel;
  badge: "red" | "orange" | "blue";
  title: string;
  suggestion: string;
};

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

type ExperienceDoc = { experiences: Experience[]; gaps: string[] };

type JDAnalysis = {
  must_haves: string[];
  nice_to_haves: string[];
  keywords: string[];
  responsibilities: string[];
  seniority_signals: string[];
};

type ResumeJSON = {
  header: { name: string; location: string; email: string; links: string[] };
  summary: string[];
  skills: { group: string; items: string[] }[];
  experience: Array<{
    title: string;
    org: string;
    dates: string;
    location: string;
    bullets: string[];
  }>;
  education: string[];
  keywords_used: string[];
};

function norm(s: string) {
  return (s ?? "").toLowerCase();
}

function uniq<T>(arr: T[]) {
  return Array.from(new Set(arr));
}

function takeNonMissing(arr: string[], max: number) {
  return (arr ?? []).filter(x => x && !x.includes("[MISSING")).slice(0, max);
}

function scoreExperience(e: Experience, jdKeywords: string[]) {
  const blob = norm([e.title, e.org, e.context, ...(e.actions ?? []), ...(e.tools ?? []), ...(e.tags ?? []), ...(e.results ?? [])].join(" "));
  const hit = jdKeywords.reduce((a, k) => a + (blob.includes(norm(k)) ? 1 : 0), 0);
  const strength = e.evidence_strength === "strong" ? 2 : e.evidence_strength === "medium" ? 1 : 0;
  const hasMetrics = (e.results ?? []).some(x => /[%\d]/.test(x) && !x.includes("[MISSING"));
  return hit * 3 + strength * 2 + (hasMetrics ? 2 : 0);
}

function buildResumeJson(doc: ExperienceDoc, jd: JDAnalysis, notes: string): ResumeJSON {
  const jdKeywords = (jd.keywords ?? []).slice(0, 18);
  const sorted = [...(doc.experiences ?? [])].sort((a, b) => scoreExperience(b, jdKeywords) - scoreExperience(a, jdKeywords));
  const top = sorted.slice(0, 4);

  const extractedSkills = uniq(
    top.flatMap(e => [...(e.tools ?? []), ...(e.tags ?? [])].map(x => x.trim()).filter(Boolean))
  ).filter(x => !x.includes("[MISSING")).slice(0, 18);

  const keywordsUsed = uniq(jdKeywords.filter(k => norm(extractedSkills.join(" ")).includes(norm(k))));

  const bulletsFor = (e: Experience) => {
    const bullets: string[] = [];
    const actions = takeNonMissing(e.actions ?? [], 3);
    const results = takeNonMissing(e.results ?? [], 2);

    // 合并成 ATS 友好 bullet：动作 + 工具/方法 + 结果（若有）
    for (const a of actions) bullets.push(a.replace(/^[-•]\s*/, "").trim());
    for (const r of results) bullets.push(r.replace(/^[-•]\s*/, "").trim());

    // 控制长度
    return bullets.slice(0, 5);
  };

  const summary: string[] = [
    "Evidence-driven candidate with project delivery focus.",
    extractedSkills.length ? `Skills: ${extractedSkills.slice(0, 6).join(", ")}.` : "Skills: [MISSING].",
  ];

  if (notes.trim()) summary.push(`Notes integrated: ${notes.trim().slice(0, 80)}...`);

  return {
    header: { name: "Your Name", location: "City, Country", email: "email@example.com", links: ["LinkedIn", "Portfolio/GitHub"] },
    summary,
    skills: [
      { group: "Core", items: extractedSkills.slice(0, 10) },
      { group: "Tools", items: extractedSkills.slice(10, 18) },
    ].filter(g => g.items.length),
    experience: top.map(e => ({
      title: e.title || "Role",
      org: e.org || "[MISSING: org]",
      dates: e.dates || "[MISSING: dates]",
      location: e.location || "[MISSING: location]",
      bullets: bulletsFor(e),
    })),
    education: ["[MISSING: education]"],
    keywords_used: keywordsUsed,
  };
}

function renderResumeText(r: ResumeJSON, lang: "zh" | "en") {
  const H =
  lang === "zh"
    ? { SUMMARY: "概要", SKILLS: "技能", EXPERIENCE: "经历", EDUCATION: "教育" }
    : { SUMMARY: "SUMMARY", SKILLS: "SKILLS", EXPERIENCE: "EXPERIENCE", EDUCATION: "EDUCATION" };

  const lines: string[] = [];
  lines.push(`${r.header.name} — ${r.header.location}`);
  lines.push(`${r.header.email} | ${r.header.links.join(" | ")}`);
  lines.push("");
  lines.push(H.SUMMARY);
  r.summary.forEach(x => lines.push(`- ${x}`));
  lines.push("");
  lines.push(H.SKILLS);
  r.skills.forEach(g => lines.push(`${g.group}: ${g.items.join(", ")}`));
  lines.push("");
  lines.push(H.EXPERIENCE);
  r.experience.forEach(e => {
    lines.push(`${e.title} — ${e.org} | ${e.dates} | ${e.location}`);
    e.bullets.forEach(b => lines.push(`- ${b}`));
    lines.push("");
  });
  lines.push(H.EDUCATION);
  r.education.forEach(x => lines.push(`- ${x}`));
  return lines.join("\n").trim();
}

function diagnose(resume: ResumeJSON, jd: JDAnalysis, lang: "zh" | "en"): Critique[] {
  const T =
  lang === "zh"
    ? {
        missingFieldsTitle: "关键信息缺失",
        missingFieldsSug: "补全公司/日期/地点，避免直接淘汰",
        kwLowTitle: "关键词覆盖不足",
        kwLowSug: "把JD核心词落到技能/要点中（自然出现）",
        metricsTitle: "缺量化成果",
        metricsSug: "为每段经历补1个指标：%/耗时/规模/成本",
        tooLongTitle: "要点过多",
        tooLongSug: "每段保留3–5条，删重复与任务描述",
        firstPersonTitle: "含第一人称",
        firstPersonSug: "去掉“我/我的”，用动词开头句式",
        refineTitle: "可进一步精炼",
        refineSug: "把每条要点压到一行，动词+结果优先",
      }
    : {
        missingFieldsTitle: "Missing key fields",
        missingFieldsSug: "Add company/dates/location to avoid instant rejection",
        kwLowTitle: "Low keyword coverage",
        kwLowSug: "Embed core JD keywords into Skills/Bullets naturally",
        metricsTitle: "No quantified outcomes",
        metricsSug: "Add 1 metric per role: % / time / scale / cost",
        tooLongTitle: "Too many bullets",
        tooLongSug: "Keep 3–5 bullets per role; remove duplicates/tasks",
        firstPersonTitle: "First-person wording",
        firstPersonSug: "Remove I/my; start bullets with strong verbs",
        refineTitle: "Further tightening possible",
        refineSug: "One-line bullets; verb + result first",
      };

  const critiques: Critique[] = [];
  const text = norm(renderResumeText(resume, lang));
  const mustKw = (jd.keywords ?? []).slice(0, 12);
  const covered = mustKw.filter(k => text.includes(norm(k))).length;
  const coverageRate = mustKw.length ? covered / mustKw.length : 0;

  const missingFields =
    resume.experience.some(e => e.org.includes("[MISSING")) ||
    resume.experience.some(e => e.dates.includes("[MISSING")) ||
    resume.experience.some(e => e.location.includes("[MISSING"));

  const missingMetrics = resume.experience.some(e => e.bullets.some(b => b.includes("[MISSING") || !/[%\d]/.test(b)));

  if (missingFields) {
    critiques.push({
      level: lang === "zh" ? "致命" : "致命",
      badge: "red",
      title: T.missingFieldsTitle,
      suggestion: T.missingFieldsSug,
    });
  }

  if (coverageRate < 0.45) {
    critiques.push({
      level: "致命",
      badge: "red",
      title: "关键词覆盖不足",
      suggestion: "把JD核心词落到技能/要点中（自然出现）",
    });
  }

  if (missingMetrics) {
    critiques.push({
      level: "重要",
      badge: "orange",
      title: "缺量化成果",
      suggestion: "为每段经历补1个指标：%/耗时/规模/成本",
    });
  }

  const tooLong = resume.experience.reduce((a, e) => a + e.bullets.length, 0) > 18;
  if (tooLong) {
    critiques.push({
      level: "重要",
      badge: "orange",
      title: "要点过多",
      suggestion: "每段保留3–5条，删重复与任务描述",
    });
  }

  const hasFirstPerson = /\bi\b|\bmy\b|我|我的/.test(renderResumeText(resume, lang));
  if (hasFirstPerson) {
    critiques.push({
      level: "微瑕",
      badge: "blue",
      title: "含第一人称",
      suggestion: "去掉“我/我的”，用动词开头句式",
    });
  }

  if (!critiques.length) {
    critiques.push({
      level: "微瑕",
      badge: "blue",
      title: "可进一步精炼",
      suggestion: "把每条要点压到一行，动词+结果优先",
    });
  }

  return critiques.slice(0, 8);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const experienceDoc = body?.experienceDoc as ExperienceDoc | null;
  const jdAnalysis = body?.jdAnalysis as JDAnalysis | null;
  const notes = (body?.notes ?? "") as string;
  const lang = (body?.lang ?? "zh") as "zh" | "en";


  if (!experienceDoc || !jdAnalysis) {
    return NextResponse.json({ error: "Missing inputs" }, { status: 400 });
  }

  const resumeJson = buildResumeJson(experienceDoc, jdAnalysis, notes);
  const resumeText = renderResumeText(resumeJson, lang);
  const critiques = diagnose(resumeJson, jdAnalysis, lang);


  return NextResponse.json({ resumeJson, resumeText, critiques });
}
