import fs from "fs";
import path from "path";

const STORE_ROOT = path.join(process.cwd(), "Users", "state");

const ensureDir = async (dirPath: string) => {
  await fs.promises.mkdir(dirPath, { recursive: true });
};

const getNamespaceDir = (namespace: string) => path.join(STORE_ROOT, namespace);

const getUserFilePath = (namespace: string, userId: number) =>
  path.join(getNamespaceDir(namespace), `user-${userId}.json`);

export const readUserState = async <T>(namespace: string, userId: number): Promise<T | null> => {
  const filePath = getUserFilePath(namespace, userId);
  try {
    const raw = await fs.promises.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (error: any) {
    if (error?.code === "ENOENT") {
      return null;
    }
    throw error;
  }
};

export const writeUserState = async <T>(namespace: string, userId: number, data: T) => {
  const namespaceDir = getNamespaceDir(namespace);
  await ensureDir(namespaceDir);
  const filePath = getUserFilePath(namespace, userId);
  const tempPath = `${filePath}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  await fs.promises.writeFile(tempPath, payload, "utf-8");
  await fs.promises.rename(tempPath, filePath);
};
