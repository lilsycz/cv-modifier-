import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ rawText: "" }, { status: 400 });
  }

  try {
    if (file.type === "application/pdf") {
      const arrayBuffer = await file.arrayBuffer();
      const parser = new PDFParse({ data: arrayBuffer });
      const result = await parser.getText();
      return NextResponse.json({ rawText: result.text });
    } else if (file.type.startsWith("image/")) {
      return NextResponse.json({
        rawText: `[图片文件: ${file.name}]\n暂不支持图片 OCR，请将简历内容粘贴为文本。`,
      });
    } else {
      return NextResponse.json({
        rawText: `[不支持的文件格式: ${file.name}]\n请上传 PDF 文件或直接粘贴文本。`,
      });
    }
  } catch (error) {
    console.error("File parsing error:", error);
    return NextResponse.json({ error: "文件解析失败" }, { status: 500 });
  }
}
