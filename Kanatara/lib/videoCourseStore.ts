import fs from "fs";
import path from "path";

export type VideoSentence = {
  korean: string;
  chinese: string;
  words: string[];
  note?: string;
};

export type UploadedVideoCourse = {
  id: number;
  day: number;
  title: string;
  description?: string;
  level: string;
  cover?: string;
  originUrl?: string;
  fullVideo: string;
  segment: string;
  sentences: VideoSentence[];
  ownerRole: "teacher" | "creator";
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

const STATE_DIR = path.join(process.cwd(), "Users", "state");
const STORE_FILE = path.join(STATE_DIR, "video-courses.json");

const ensureStoreFile = () => {
  if (!fs.existsSync(STATE_DIR)) fs.mkdirSync(STATE_DIR, { recursive: true });
  if (!fs.existsSync(STORE_FILE)) fs.writeFileSync(STORE_FILE, "[]", "utf-8");
};

export const readVideoCourses = (): UploadedVideoCourse[] => {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeVideoCourses = (items: UploadedVideoCourse[]) => {
  ensureStoreFile();
  fs.writeFileSync(STORE_FILE, JSON.stringify(items, null, 2), "utf-8");
};

export const upsertVideoCourse = (
  input: Omit<UploadedVideoCourse, "id" | "createdAt" | "updatedAt">
): UploadedVideoCourse => {
  const now = new Date().toISOString();
  const all = readVideoCourses();
  const existing = all.find((item) => item.day === input.day);

  if (existing) {
    const updated: UploadedVideoCourse = {
      ...existing,
      ...input,
      updatedAt: now,
    };
    writeVideoCourses(all.map((item) => (item.id === existing.id ? updated : item)));
    return updated;
  }

  const created: UploadedVideoCourse = {
    ...input,
    id: Date.now(),
    createdAt: now,
    updatedAt: now,
  };
  all.push(created);
  writeVideoCourses(all);
  return created;
};
