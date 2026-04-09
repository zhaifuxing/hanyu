import type { NextApiRequest, NextApiResponse } from "next";
import {
  createDefaultExamSession,
  sanitizeExamSession,
  type StoredExamSession,
} from "../../../lib/examSession";
import { getRequestUserId } from "../../../lib/serverAuth";
import { readUserState, writeUserState } from "../../../lib/userStateStore";

type UserExamSessionStore = Record<string, StoredExamSession>;

const NAMESPACE = "exam-sessions";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const userId = await getRequestUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const examId = typeof req.query.examId === "string" ? req.query.examId : "";
  if (!examId) {
    return res.status(400).json({ message: "Missing examId" });
  }

  if (req.method === "GET") {
    const store = (await readUserState<UserExamSessionStore>(NAMESPACE, userId)) ?? {};
    const session = sanitizeExamSession(examId, store[examId]);
    return res.status(200).json({ session });
  }

  if (req.method === "PUT") {
    const store = (await readUserState<UserExamSessionStore>(NAMESPACE, userId)) ?? {};
    const session = sanitizeExamSession(examId, req.body?.session);
    const nextStore = {
      ...store,
      [examId]: {
        ...session,
        updatedAt: new Date().toISOString(),
      },
    };
    await writeUserState(NAMESPACE, userId, nextStore);
    return res.status(200).json({ session: nextStore[examId] });
  }

  if (req.method === "DELETE") {
    const store = (await readUserState<UserExamSessionStore>(NAMESPACE, userId)) ?? {};
    const nextStore = { ...store, [examId]: createDefaultExamSession(examId) };
    await writeUserState(NAMESPACE, userId, nextStore);
    return res.status(200).json({ session: nextStore[examId] });
  }

  return res.status(405).json({ message: "Method not allowed" });
}
