import fs from "fs";
import path from "path";
import type formidable from "formidable";

const PUBLIC_DIR = path.join(process.cwd(), "public");

export const TEMP_UPLOAD_DIR = path.join(process.cwd(), "tmp", "uploads");
export const PUBLIC_UPLOAD_DIR = path.join(PUBLIC_DIR, "uploads");
export const PUBLIC_VIDEO_DIR = path.join(PUBLIC_DIR, "video");
export const PUBLIC_VIDEO_COVER_DIR = path.join(PUBLIC_VIDEO_DIR, "covers");

const ensureDir = (dir: string) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

export const ensureUploadStorage = () => {
  ensureDir(TEMP_UPLOAD_DIR);
  ensureDir(PUBLIC_UPLOAD_DIR);
  ensureDir(PUBLIC_VIDEO_DIR);
  ensureDir(PUBLIC_VIDEO_COVER_DIR);
};

const buildStoredFileName = (originalName: string | undefined, fallbackName: string) => {
  const baseName = path.basename(originalName || fallbackName).replace(/\s+/g, "-");
  return `${Date.now()}-${baseName}`;
};

const moveFile = (sourcePath: string, targetPath: string) => {
  try {
    fs.renameSync(sourcePath, targetPath);
  } catch (error: any) {
    if (error?.code !== "EXDEV") throw error;
    fs.copyFileSync(sourcePath, targetPath);
    fs.unlinkSync(sourcePath);
  }
};

export const storeUploadedFile = ({
  file,
  targetDir,
  publicPrefix,
}: {
  file: formidable.File;
  targetDir: string;
  publicPrefix: string;
}) => {
  ensureDir(targetDir);
  const storedFileName = buildStoredFileName(file.originalFilename || undefined, file.newFilename || "upload.bin");
  const targetPath = path.join(targetDir, storedFileName);
  moveFile(file.filepath, targetPath);

  return {
    fileName: file.originalFilename || storedFileName,
    filePath: targetPath,
    fileUrl: `${publicPrefix}/${storedFileName}`,
  };
};
