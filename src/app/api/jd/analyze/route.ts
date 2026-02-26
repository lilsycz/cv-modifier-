import { NextResponse } from "next/server";

const SKILL_BANK = [
  // dev
  "javascript","typescript","react","next.js","node","express","api","rest","graphql",
  "html","css","tailwind","git","ci","testing","jest",
  // game
  "unreal","ue5","unity","c#","blender","maya","3ds max","substance","shader","lod","uv","pbr","lighting",
  // arch/digital
  "rhino","grasshopper","revit","bim","parametric","computational design",
  // process
  "agile","scrum","stakeholder","cross-functional","delivery","ownership","documentation",
];

function normalize(s: string) {
  return s.toLowerCase().replace(/\r\n/g, "\n");
}

function uniq(arr: string[]) {
  return Array.from(new Set(arr));
}

function extractSkills(jd: string) {
  const t = normalize(jd);
  const found: string[] = [];
  for (const k of SKILL_BANK) {
    if (t.includes(k)) found.push(k);
  }
  // 额外：抓取 “X years” 作为 seniority signal
  const years = Array.from(t.matchAll(/(\d+)\s*\+?\s*years?/g)).map(m => m[0]);
  return { skills: uniq(found), years };
}

function extractMustNice(jd: string) {
  // 极简：按常见关键词分段
  const t = normalize(jd);
  const mustSignals = ["must","required","requirement","you will","we are looking for","qualifications"];
  const niceSignals = ["nice to have","bonus","preferred","plus"];

  const must: string[] = [];
  const nice: string[] = [];

  const lines = t.split("\n").map(x => x.trim()).filter(Boolean);
  let mode: "must"|"nice"|"none" = "none";

  for (const line of lines) {
    if (niceSignals.some(s => line.includes(s))) mode = "nice";
    if (mustSignals.some(s => line.includes(s))) mode = "must";

    // 抓 bullet
    const isBullet = /^[-•*]/.test(line);
    if (!isBullet) continue;

    const content = line.replace(/^[-•*]\s*/,"").slice(0,140);
    if (mode === "nice") nice.push(content);
    else if (mode === "must") must.push(content);
  }

  return { must: uniq(must).slice(0,12), nice: uniq(nice).slice(0,12) };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const jdText = (body?.jdText ?? "") as string;

  const { skills, years } = extractSkills(jdText);
  const { must, nice } = extractMustNice(jdText);

  const responsibilities = must.slice(0,8);

  return NextResponse.json({
    must_haves: must,
    nice_to_haves: nice,
    keywords: skills,
    responsibilities,
    seniority_signals: years,
  });
}
