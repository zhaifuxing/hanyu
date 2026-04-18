import type { NextApiRequest, NextApiResponse } from "next";
import path from "path";
import { readManagedResources } from "../../../lib/contentResourceStore";
import { readVideoCourses } from "../../../lib/videoCourseStore";

const handler = (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const type = typeof req.query.type === "string" ? req.query.type : undefined;
  const ownerRole = typeof req.query.ownerRole === "string" ? req.query.ownerRole : undefined;
  const publishedOnly = req.query.publishedOnly !== "false";

  const managedResources = readManagedResources()
    .filter((item) => (publishedOnly ? item.isPublished : true))
    .filter((item) => (type ? item.type === type : true))
    .filter((item) => (ownerRole ? item.ownerRole === ownerRole : true))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const includeVideoCourses = !type || type === "video";
  const videoCourses = includeVideoCourses
    ? readVideoCourses()
        .filter((item) => (publishedOnly ? item.isPublished : true))
        .filter((item) => (ownerRole ? item.ownerRole === ownerRole : true))
        .map((item) => ({
          id: item.id,
          title: `[课程 Day ${item.day}] ${item.title}`,
          type: "video" as const,
          description: item.description || "系统课程视频（支持精听）",
          fileUrl: item.fullVideo,
          fileName: path.basename(item.fullVideo),
          fileSize: "-",
          uploadDate: item.updatedAt.slice(0, 10),
          isPublished: item.isPublished,
          ownerRole: item.ownerRole,
          createdAt: item.updatedAt,
        }))
    : [];

  const resources = [...videoCourses, ...managedResources].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return res.status(200).json({ resources });
};

export default handler;
