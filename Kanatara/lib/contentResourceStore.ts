import fs from "fs";
import path from "path";

export type ManagedResourceType = "video" | "exam" | "document" | "vocab";
export type ResourceOwnerRole = "teacher" | "creator";

export type ManagedResource = {
  id: number;
  title: string;
  type: ManagedResourceType;
  description?: string;
  fileUrl: string;
  fileName: string;
  fileSize: string;
  uploadDate: string;
  isPublished: boolean;
  ownerRole: ResourceOwnerRole;
  createdAt: string;
};

type ResourceSeed = Omit<ManagedResource, "id" | "createdAt" | "uploadDate"> & {
  uploadDate?: string;
};

const STATE_DIR = path.join(process.cwd(), "Users", "state");
const RESOURCE_FILE = path.join(STATE_DIR, "content-resources.json");

const ensureStore = () => {
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
  if (!fs.existsSync(RESOURCE_FILE)) {
    fs.writeFileSync(RESOURCE_FILE, "[]", "utf-8");
  }
};

const safeParse = (raw: string): ManagedResource[] => {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ManagedResource[]) : [];
  } catch {
    return [];
  }
};

export const readManagedResources = (): ManagedResource[] => {
  ensureStore();
  const raw = fs.readFileSync(RESOURCE_FILE, "utf-8");
  return safeParse(raw);
};

export const writeManagedResources = (items: ManagedResource[]) => {
  ensureStore();
  fs.writeFileSync(RESOURCE_FILE, JSON.stringify(items, null, 2), "utf-8");
};

export const addManagedResource = (input: ResourceSeed): ManagedResource => {
  const now = new Date();
  const record: ManagedResource = {
    id: Date.now(),
    uploadDate: input.uploadDate ?? now.toISOString().slice(0, 10),
    createdAt: now.toISOString(),
    ...input,
  };

  const all = readManagedResources();
  all.unshift(record);
  writeManagedResources(all);
  return record;
};

