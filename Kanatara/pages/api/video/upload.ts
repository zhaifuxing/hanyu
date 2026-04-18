import type { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable";
import { upsertVideoCourse, type VideoSentence } from "../../../lib/videoCourseStore";
import {
  PUBLIC_VIDEO_COVER_DIR,
  PUBLIC_VIDEO_DIR,
  TEMP_UPLOAD_DIR,
  ensureUploadStorage,
  storeUploadedFile,
} from "../../../lib/uploadStorage";

export const config = {
  api: {
    bodyParser: false,
  },
};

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
    ensureUploadStorage();
    const form = formidable({
      uploadDir: TEMP_UPLOAD_DIR,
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
    const fullVideoSaved = storeUploadedFile({
      file: fullVideo,
      targetDir: PUBLIC_VIDEO_DIR,
      publicPrefix: "/video",
    });
    const segmentVideoSaved =
      segmentVideo.filepath === fullVideo.filepath
        ? fullVideoSaved
        : storeUploadedFile({
            file: segmentVideo,
            targetDir: PUBLIC_VIDEO_DIR,
            publicPrefix: "/video",
          });
    const coverSaved = cover
      ? storeUploadedFile({
          file: cover,
          targetDir: PUBLIC_VIDEO_COVER_DIR,
          publicPrefix: "/video/covers",
        })
      : null;
    const saved = upsertVideoCourse({
      day,
      title,
      description: firstField(fields.description) || undefined,
      level: firstField(fields.level, "中级"),
      originUrl: firstField(fields.originUrl) || undefined,
      cover: coverSaved?.fileUrl,
      fullVideo: fullVideoSaved.fileUrl,
      segment: segmentVideoSaved.fileUrl,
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
