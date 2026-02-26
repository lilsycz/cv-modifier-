import { NextResponse } from "next/server";

type Experience = {
  type: string;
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

function norm(s: string) {
  return (s ?? "").toLowerCase();
}

function evidenceText(doc: ExperienceDoc) {
  const chunks: string[] = [];
  for (const e of doc.experiences ?? []) {
    chunks.push(e.title, e.org, e.context, ...(e.actions ?? []), ...(e.tools ?? []), ...(e.tags ?? []), ...(e.results ?? []));
  }
  return norm(chunks.join(" | "));
}

function coverageForKeyword(all: string, kw: string) {
  const k = norm(kw);
  if (!k) return 0;
  if (all.includes(k)) return 1;
  // 简单弱匹配：去掉空格、点
  const k2 = k.replace(/[.\s]/g,"");
  if (k2 && all.replace(/[.\s]/g,"").includes(k2)) return 0.5;
  return 0;
}

function confidenceFromDoc(doc: ExperienceDoc) {
  // 用证据强度粗略估计整体可信度
  const exps = doc.experiences ?? [];
  if (!exps.length) return 0.6;
  const map: any = { weak: 0.7, medium: 0.85, strong: 0.95 };
  const avg = exps.reduce((a, e) => a + (map[e.evidence_strength] ?? 0.8), 0) / exps.length;
  return Math.max(0.6, Math.min(0.95, avg));
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function shortCN(s: string, max = 15) {
  // 规则版：直接截断，保证<=15字（不做复杂分词）
  const t = (s ?? "").replace(/\s+/g,"").trim();
  return t.length > max ? t.slice(0, max) : t;
}

function buildAlternatives(keywords: string[]) {
  const k = keywords.map(x => x.toLowerCase());
  const out: {title: string; reason: string}[] = [];

  const hasUE = k.some(x => x.includes("unreal") || x.includes("ue5"));
  const hasUnity = k.some(x => x.includes("unity") || x.includes("c#"));
  const hasReact = k.some(x => x.includes("react") || x.includes("next") || x.includes("typescript"));
  const hasArch = k.some(x => x.includes("rhino") || x.includes("revit") || x.includes("grasshopper"));

  if (hasUE) out.push({ title: "Junior Environment Artist (UE)", reason: "证据最贴近" });
  if (hasUE) out.push({ title: "3D Generalist (UE)", reason: "硬门槛更低" });
  if (hasUnity) out.push({ title: "Junior Technical Artist (Unity)", reason: "工具可迁移" });
  if (hasReact) out.push({ title: "Front-end Developer (Junior)", reason: "技能匹配高" });
  if (hasArch) out.push({ title: "Computational Designer", reason: "领域证据强" });

  // fallback
  if (!out.length) out.push({ title: "Intern / Junior Role", reason: "降低门槛" });

  return out.slice(0, 6);
}

function fmtWhy(lang: "zh" | "en", s: string) {
  const t = s.trim();
  return lang === "zh" ? t : t; // why_fit 可以直接复用原句或做映射
}

function fmtGap(lang: "zh" | "en", item: string) {
  const t = item.trim();
  // 你要的规则：zh「缺XXX证据」 / en「Missing evidence: XXX」
  return lang === "zh" ? `缺${t}证据` : `Missing evidence: ${t}`;
}


export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const lang = (body?.lang ?? "zh") as "zh" | "en";
  const experienceDoc = (body?.experienceDoc ?? null) as ExperienceDoc | null;
  const jdAnalysis = (body?.jdAnalysis ?? null) as JDAnalysis | null;

  if (!experienceDoc || !jdAnalysis) {
    return NextResponse.json({ error: "Missing inputs" }, { status: 400 });
  }

  const all = evidenceText(experienceDoc);
  const conf = confidenceFromDoc(experienceDoc);

  // 维度权重
  const W = { must: 0.55, resp: 0.20, domain: 0.10, tools: 0.10, seniority: 0.05 };

  // must：用 JD keywords + must_haves 共同构成（优先 keywords）
  const kw = (jdAnalysis.keywords ?? []).slice(0, 18);
  const mustLines = (jdAnalysis.must_haves ?? []).slice(0, 10);

  const mustCoverage = kw.map(k => coverageForKeyword(all, k));
  const mustScore = mustCoverage.length ? mustCoverage.reduce<number>((a,b)=>a+b,0) / mustCoverage.length : 0;

  const respCoverage = (jdAnalysis.responsibilities ?? []).slice(0,8).map(x => {
    // 用行内关键词粗判：取前 4 个词
    const tokens = norm(x).split(/[^a-z0-9#+.]+/).filter(Boolean).slice(0,4);
    if (!tokens.length) return 0;
    return Math.max(...tokens.map(t => coverageForKeyword(all, t)));
  });
  const respScore = respCoverage.length ? respCoverage.reduce<number>((a,b)=>a+b,0) / respCoverage.length : 0;

  // tools：使用 keywords 中的工具类（含常见技术词）
  const toolLike = kw.filter(x => ["react","next.js","typescript","javascript","unreal","ue5","unity","c#","blender","revit","rhino","grasshopper","git"].some(t => x.includes(t)));
  const toolCoverage = toolLike.map(t => coverageForKeyword(all, t));
  const toolScore = toolCoverage.length ? toolCoverage.reduce<number>((a,b)=>a+b,0)/toolCoverage.length : 0;

  // domain：用非工具关键词粗算
  const domainLike = kw.filter(x => !toolLike.includes(x));
  const domainCoverage = domainLike.map(d => coverageForKeyword(all, d));
  const domainScore = domainCoverage.length ? domainCoverage.reduce<number>((a,b)=>a+b,0)/domainCoverage.length : 0;

  // seniority：若出现 years 但 doc 没有 dates/ownership signal 则偏低（规则简化）
  const hasYearsReq = (jdAnalysis.seniority_signals ?? []).length > 0;
  const ownershipHit = ["lead","ownership","stakeholder","shipped","delivery","launched","上线","交付","负责"].some(t => all.includes(norm(t)));
  const seniorityScore = hasYearsReq ? (ownershipHit ? 0.7 : 0.3) : 0.6;

  let score01 =
    mustScore * W.must +
    respScore * W.resp +
    domainScore * W.domain +
    toolScore * W.tools +
    seniorityScore * W.seniority;

  // 置信度调制
  score01 *= conf;

  // 惩罚：must 未覆盖项计数
  const mustMiss = mustCoverage.filter(x => x === 0).length;
  let score = Math.round(clamp(score01 * 100, 0, 100));

  if (mustMiss >= 2) score = Math.min(score, 69);
  if (hasYearsReq && !ownershipHit) score = Math.min(score, 49);

  // verdict
  let verdict: "Go for it" | "Stretch goal" | "Pivot needed" = "Stretch goal";
  if (score >= 75 && mustMiss <= 1) verdict = "Go for it";
  else if (score < 55 || (hasYearsReq && !ownershipHit)) verdict = "Pivot needed";

  // why_fit / gaps（<=15字）
  const why_fit = ["匹配核心技能", "有相关项目经验"];
  const gaps = ["量化成果", "XX 技术"];


  // why：从强覆盖关键词挑 4 个
  kw.forEach((k, i) => {
    if (why_fit.length >= 5) return;
    if (mustCoverage[i] >= 1) why_fit.push(shortCN(`有${k}证据`));
  });
  if (toolScore >= 0.6) why_fit.push(shortCN("工具栈匹配"));
  if (respScore >= 0.6) why_fit.push(shortCN("职责覆盖高"));
  while (why_fit.length > 6) why_fit.pop();

  // gaps：从未覆盖关键词挑 4 个
  kw.forEach((k, i) => {
    if (gaps.length >= 5) return;
    if (mustCoverage[i] === 0) gaps.push(shortCN(`缺${k}证据`));
  });
  if (!ownershipHit) gaps.push(shortCN("缺交付/负责证据"));
  gaps.push(shortCN("缺量化指标"));
  while (gaps.length > 6) gaps.pop();

  // DNA vs JD table（6维）
  const dnaSkills = (experienceDoc.experiences ?? [])
    .flatMap(e => [...(e.tools ?? []), ...(e.tags ?? [])])
    .filter(Boolean)
    .slice(0, 10)
    .join(" / ") || "[MISSING]";

  const jdSkills = (kw ?? []).slice(0, 8).join(" / ") || "[MISSING]";

  const coverageLabel = (x: number) => (x >= 0.75 ? "high" : x >= 0.4 ? "medium" : "low");

  const dna_vs_jd_table = [
    { dimension: "核心技能", dna: dnaSkills, jd: jdSkills, coverage: coverageLabel((mustScore + respScore)/2), evidence: ["experiences"] },
    { dimension: "工具栈", dna: dnaSkills, jd: toolLike.slice(0,8).join(" / ") || "[MISSING]", coverage: coverageLabel(toolScore), evidence: ["tools"] },
    { dimension: "职责", dna: "动作/交付片段", jd: (jdAnalysis.responsibilities ?? []).slice(0,3).join(" ; ") || "[MISSING]", coverage: coverageLabel(respScore), evidence: ["actions"] },
    { dimension: "领域", dna: "项目场景/对象", jd: domainLike.slice(0,6).join(" / ") || "[MISSING]", coverage: coverageLabel(domainScore), evidence: ["context"] },
    { dimension: "资历信号", dna: ownershipHit ? "有交付/负责信号" : "缺交付/负责信号", jd: (jdAnalysis.seniority_signals ?? []).join(" / ") || "—", coverage: coverageLabel(seniorityScore), evidence: ["signals"] },
    { dimension: "成果指标", dna: "results字段/指标", jd: "结果导向", coverage: coverageLabel(0.4), evidence: ["results"] },
  ];

  const alternatives = verdict === "Pivot needed" ? buildAlternatives(kw) : [];

  return NextResponse.json({
    score,
    verdict,
    why_fit: why_fit.slice(0, 6),
    gaps: gaps.slice(0, 6),
    dna_vs_jd_table,
    alternatives,
  });
}
