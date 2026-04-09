import type { NextApiRequest, NextApiResponse } from "next";
import {
  createDefaultStoredLadderState,
  sanitizeStoredLadderState,
} from "../../../lib/ladderState";
import { getRequestUserId } from "../../../lib/serverAuth";
import { readUserState, writeUserState } from "../../../lib/userStateStore";

const NAMESPACE = "ladder-progress";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const userId = await getRequestUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (req.method === "GET") {
    const state = (await readUserState(NAMESPACE, userId)) ?? createDefaultStoredLadderState();
    return res.status(200).json({ state: sanitizeStoredLadderState(state) });
  }

  if (req.method === "PUT") {
    const state = sanitizeStoredLadderState(req.body?.state);
    const nextState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    await writeUserState(NAMESPACE, userId, nextState);
    return res.status(200).json({ state: nextState });
  }

  return res.status(405).json({ message: "Method not allowed" });
}
