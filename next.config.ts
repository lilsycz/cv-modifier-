import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {},
  // 让 pdfjs-dist 以 Node.js 原生方式运行，避免 Turbopack 打包后 worker 路径解析失败
  serverExternalPackages: ["pdfjs-dist", "pdf-parse"],
};

export default nextConfig;
