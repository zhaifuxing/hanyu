import type { NextApiRequest, NextApiResponse } from "next";
import { readVideoCourses } from "../../../lib/videoCourseStore";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const includeUnpublished = req.query.includeUnpublished === "true";
  const courses = readVideoCourses()
    .filter((item) => (includeUnpublished ? true : item.isPublished))
    .sort((a, b) => a.day - b.day);

  return res.status(200).json({ courses });
}

