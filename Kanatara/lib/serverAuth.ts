import type { NextApiRequest } from "next";
import { getUserIdFromSession } from "./auth";

const DEV_USER_HEADER = "x-kanatara-user-id";

const parseUserId = (value: string | string[] | undefined): number | null => {
  if (typeof value !== "string") return null;
  const numeric = Number.parseInt(value, 10);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
};

export const getRequestUserId = async (req: NextApiRequest): Promise<number | null> => {
  const headerUserId = parseUserId(req.headers[DEV_USER_HEADER]);

  if (process.env.NEXT_PUBLIC_USE_MOCK_AUTH === "true") {
    return headerUserId ?? 1;
  }

  try {
    const sessionUserId = await getUserIdFromSession(req);
    if (sessionUserId) {
      return sessionUserId;
    }
  } catch (error) {
    console.error("Failed to resolve user from session:", error);
  }

  return headerUserId;
};
