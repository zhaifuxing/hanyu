import type { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable";
import fs from "fs";
import path from "path";
import {
  addManagedResource,
  type ManagedResourceType,
  type ResourceOwnerRole,
} from "../../../lib/contentResourceStore";

export const config = {
  api: {
    bodyParser: false,
  },
};

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const normalizeType = (raw: string): ManagedResourceType => {
  if (raw === "video" || raw === "exam" || raw === "document" || raw === "vocab") return raw;
  return "document";
};

const normalizeRole = (raw: string): ResourceOwnerRole => {
  if (raw === "creator") return "creator";
  return "teacher";
};

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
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

    const saved = addManagedResource({
      title,
      description: String(fields.description?.[0] ?? "").trim() || undefined,
      type,
      ownerRole,
      fileUrl: `/uploads/${path.basename(uploadedFile.filepath)}`,
      fileName: uploadedFile.originalFilename || uploadedFile.newFilename || "upload.bin",
      fileSize: formatFileSize(uploadedFile.size || 0),
      isPublished: String(fields.isPublished?.[0] ?? "true") === "true",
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

