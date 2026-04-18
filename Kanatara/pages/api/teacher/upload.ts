import type { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable";
import {
  addManagedResource,
  type ManagedResourceType,
  type ResourceOwnerRole,
} from "../../../lib/contentResourceStore";
import { videoList } from "../../../data/videoData";
import { readVideoCourses, upsertVideoCourse, type VideoSentence } from "../../../lib/videoCourseStore";
import {
  PUBLIC_UPLOAD_DIR,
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

const normalizeType = (raw: string): ManagedResourceType => {
  if (raw === "video" || raw === "exam" || raw === "document" || raw === "vocab") return raw;
  return "document";
};

const normalizeRole = (raw: string): ResourceOwnerRole => {
  if (raw === "creator") return "creator";
  return "teacher";
};

const buildFallbackSentences = (title: string, description?: string): VideoSentence[] => [
  {
    korean: "이 영상은 아직 문장 해설이 등록되지 않았습니다.",
    chinese: "该视频暂未录入逐句精听内容。",
    words: ["문장 해설", "등록되다"],
    note: description || `${title} 已上传到视频模块。当前可先进行完整观看，后续可再补充片段和逐句讲解。`,
  },
];

const getNextVideoDay = () => {
  const staticMaxDay = videoList.reduce((max, item) => Math.max(max, item.day), 0);
  const uploadedMaxDay = readVideoCourses().reduce((max, item) => Math.max(max, item.day), 0);
  return Math.max(staticMaxDay, uploadedMaxDay) + 1;
};

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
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

    const fileField = files.file;
    const uploadedFile = Array.isArray(fileField) ? fileField[0] : fileField;
    if (!uploadedFile) {
      return res.status(400).json({ message: "缺少上传文件" });
    }

    const type = normalizeType(String(fields.type?.[0] ?? "document"));
    const ownerRole = normalizeRole(String(fields.ownerRole?.[0] ?? "teacher"));
    const title = String(fields.title?.[0] ?? "").trim();
    if (!title) {
      return res.status(400).json({ message: "缺少资源标题" });
    }

    const description = String(fields.description?.[0] ?? "").trim() || undefined;
    const isPublished = String(fields.isPublished?.[0] ?? "true") === "true";

    if (type === "video") {
      const savedVideo = storeUploadedFile({
        file: uploadedFile,
        targetDir: PUBLIC_VIDEO_DIR,
        publicPrefix: "/video",
      });

      const saved = upsertVideoCourse({
        day: getNextVideoDay(),
        title,
        description,
        level: "中级",
        fullVideo: savedVideo.fileUrl,
        segment: savedVideo.fileUrl,
        sentences: buildFallbackSentences(title, description),
        ownerRole,
        isPublished,
      });

      return res.status(200).json({
        success: true,
        data: saved,
      });
    }

    const savedFile = storeUploadedFile({
      file: uploadedFile,
      targetDir: PUBLIC_UPLOAD_DIR,
      publicPrefix: "/uploads",
    });

    const saved = addManagedResource({
      title,
      description,
      type,
      ownerRole,
      fileUrl: savedFile.fileUrl,
      fileName: savedFile.fileName,
      fileSize: formatFileSize(uploadedFile.size || 0),
      isPublished,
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
};

function formatFileSize(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
}

export default handler;
