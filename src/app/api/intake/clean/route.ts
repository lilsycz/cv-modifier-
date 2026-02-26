import { NextResponse } from "next/server";

function normalizeText(s: string) {
  return s
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const CN_FILLERS = [
  "就是","然后","其实","可能","感觉","我觉得","嗯","啊","呃","那个",
  "这种","比较","还行","之类的","基本上","就是这样"
];
const EN_FILLERS = [
  "like","you know","kind of","sort of","basically","actually","literally","i mean","maybe"
];

function stripFillers(s: string) {
  let out = s;
  for (const w of CN_FILLERS) {
    out = out.replace(new RegExp(`(^|[\\s，。！？、])${w}([\\s，。！？、]|$)`, "g"), "$1");
  }
  for (const w of EN_FILLERS) {
    out = out.replace(new RegExp(`(^|[\\s,.;:!?])${w}([\\s,.;:!?]|$)`, "gi"), "$1");
  }
  out = out.replace(/[ ]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return out;
}

function splitBlocks(s: string) {
  // 粗分段：双换行、或以项目符号密集区域拆分
  return s
    .split(/\n\s*\n/g)
    .map((x) => x.trim())
    .filter(Boolean);
}

function toExperienceDoc(cleanText: string) {
  // MVP：无AI时的“可用结构化”
  // 规则：每个 block 作为一条 experience；用占位符提醒补证据。
  const blocks = splitBlocks(cleanText);

  const experiences = blocks.map((b) => {
    const lines = b.split("\n").map((x) => x.trim()).filter(Boolean);
    const head = lines[0] ?? "Untitled";
    const rest = lines.slice(1);

    // 简单提取：工具/关键字（非常粗）
    const tools: string[] = [];
    const toolHints = ["UE5","Unreal","Blender","Rhino","Grasshopper","Revit","Figma","React","Next.js","Python","C#","Unity"];
    for (const t of toolHints) {
      if (b.toLowerCase().includes(t.toLowerCase())) tools.push(t);
    }

    // 动作句：以 bullet 或动词开头的句子
    const actions = rest.slice(0, 5).map((x) => x.replace(/^[-•]\s*/, ""));

    return {
      type: "project",
      title: head.slice(0, 60),
      org: "[MISSING: org]",
      dates: "[MISSING: dates]",
      location: "[MISSING: location]",
      context: "[MISSING: context]",
      actions: actions.length ? actions : [b.slice(0, 120)],
      tools: tools.length ? tools : ["[MISSING: tools]"],
      results: ["[MISSING: metric/result]"],
      artifacts: ["[MISSING: link]"],
      evidence_strength: "weak",
      tags: ["[MISSING: tag]"],
    };
  });

  const gaps = [
    "Add dates, org, location for each experience.",
    "Add quantified outcomes (performance, time saved, users, revenue, costs).",
    "Add constraints (deadline, scope, stakeholders).",
    "Add artifact links (portfolio, repo, demo).",
  ];

  return { experiences, gaps };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const rawText = (body?.rawText ?? "") as string;

  const normalized = normalizeText(rawText);
  const cleanText = stripFillers(normalized);
  const experienceDoc = toExperienceDoc(cleanText);

  return NextResponse.json({ cleanText, experienceDoc });
}
