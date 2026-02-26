import { NextResponse } from "next/server";

type ResumeJSON = {
  header: { name: string; location: string; email: string; links: string[] };
  summary: string[];
  skills: { group: string; items: string[] }[];
  experience: Array<{ title: string; org: string; dates: string; location: string; bullets: string[] }>;
  education: string[];
};

function clampLines(text: string, maxLines: number) {
  const lines = text.split("\n");
  return lines.slice(0, maxLines).join("\n").trim();
}

function atsFormat(r: ResumeJSON) {
  // 严格：单栏、简标题、少符号、控制长度
  const lines: string[] = [];
  lines.push(`${r.header.name} — ${r.header.location}`);
  lines.push(`${r.header.email} | ${r.header.links.join(" | ")}`);
  lines.push("");

  lines.push("SUMMARY");
  (r.summary ?? []).slice(0, 3).forEach(x => lines.push(`- ${x}`));
  lines.push("");

  lines.push("SKILLS");
  (r.skills ?? []).forEach(g => {
    const items = (g.items ?? []).slice(0, 10).join(", ");
    if (items) lines.push(`${g.group}: ${items}`);
  });
  lines.push("");

  lines.push("EXPERIENCE");
  (r.experience ?? []).slice(0, 4).forEach(e => {
    lines.push(`${e.title} — ${e.org} | ${e.dates} | ${e.location}`);
    (e.bullets ?? []).slice(0, 4).forEach(b => {
      const oneLine = b.replace(/\s+/g, " ").trim();
      lines.push(`- ${oneLine}`);
    });
    lines.push("");
  });

  lines.push("EDUCATION");
  (r.education ?? []).slice(0, 2).forEach(x => lines.push(`- ${x}`));

  // 粗略“单页”：限制行数
  return clampLines(lines.join("\n"), 58);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const resumeJson = body?.resumeJson as ResumeJSON | null;

  if (!resumeJson) {
    return new Response(JSON.stringify({ error: "Missing resumeJson" }), { status: 400 });
  }

  const resumeText = atsFormat(resumeJson);
  return NextResponse.json({ resumeText });
}
