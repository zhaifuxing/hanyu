import type { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable";
import fs from "fs";
import path from "path";
import { upsertVideoCourse, type VideoSentence } from "../../../lib/videoCourseStore";

export const config = {
  api: {
    bodyParser: false,
  },
};

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const firstField = (v: string[] | undefined, fallback = "") => (v && v.length ? String(v[0]) : fallback);

const normalizeSentences = (raw: string): VideoSentence[] => {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => ({
        korean: String(item?.korean ?? ""),
        chinese: String(item?.chinese ?? ""),
        words: Array.isArray(item?.words) ? item.words.map((w: unknown) => String(w)) : [],
        note: item?.note ? String(item.note) : undefined,
      }))
      .filter((item) => item.korean && item.chinese);
  } catch {
    return [];
  }
};

const pickFile = (input: formidable.File | formidable.File[] | undefined) => (Array.isArray(input) ? input[0] : input);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const form = formidable({
      uploadDir: UPLOAD_DIR,
      keepExtensions: true,
      maxFileSize: 500 * 1024 * 1024,
      filename: (_name, _ext, part) => `${Date.now()}-${part.originalFilename}`,
    });

    const [fields, files] = await new Promise<[formidable.Fields, formidable.Files]>((resolve, reject) => {
      form.parse(req, (err, parsedFields, parsedFiles) => {
        if (err) reject(err);
        resolve([parsedFields, parsedFiles]);
      });
    });

    const fullVideo = pickFile(files.fullVideo) || pickFile(files.file);
    const segmentVideo = pickFile(files.segmentVideo) || pickFile(files.file);
    const cover = pickFile(files.cover);

    if (!fullVideo || !segmentVideo) {
      return res.status(400).json({ message: "缺少完整视频或精听片段视频" });
    }

    const day = parseInt(firstField(fields.day, "0"), 10);
    const title = firstField(fields.title).trim();
    if (!day || day < 1 || !title) {
      return res.status(400).json({ message: "请提供合法的 day 和 title" });
    }

    const sentences = normalizeSentences(firstField(fields.sentences, "[]"));
    const saved = upsertVideoCourse({
      day,
      title,
      level: firstField(fields.level, "中级"),
      originUrl: firstField(fields.originUrl) || undefined,
      cover: cover ? `/uploads/${path.basename(cover.filepath)}` : undefined,
      fullVideo: `/uploads/${path.basename(fullVideo.filepath)}`,
      segment: `/uploads/${path.basename(segmentVideo.filepath)}`,
      sentences,
      ownerRole: firstField(fields.ownerRole, "teacher") === "creator" ? "creator" : "teacher",
      isPublished: firstField(fields.isPublished, "true") === "true",
    });

    return res.status(200).json({
      success: true,
      data: saved,
    });
  } catch (error: any) {
    return res.status(500).json({
      message: "上传失败",
      error: error?.message ?? "unknown",
    });
  }
}

