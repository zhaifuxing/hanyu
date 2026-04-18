import type { NextApiRequest, NextApiResponse } from "next";
import path from "path";
import { videoList } from "../../../data/videoData";
import { curriculumPhases } from "../../../data/sampleData";
import { readManagedResources } from "../../../lib/contentResourceStore";
import { readVideoCourses } from "../../../lib/videoCourseStore";

type ResourceType = "video" | "exam" | "document";

type ResourceItem = {
  id: number;
  title: string;
  type: ResourceType;
  description?: string;
  fileUrl: string;
  fileName: string;
  fileSize: string;
  uploadDate: string;
  isPublished: boolean;
  ownerRole?: "teacher" | "creator";
};

const handler = (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const includeStatic = req.query.includeStatic !== "false";
  const roleFilter = typeof req.query.role === "string" ? req.query.role : undefined;
  const resources: ResourceItem[] = [];

  if (includeStatic) {
    videoList.forEach((video, index) => {
      resources.push({
        id: index + 1,
        title: video.title,
        type: "video",
        description: `韩语综艺精听课程 - Day ${video.day}`,
        fileUrl: video.fullVideo,
        fileName: `day${video.day}_full.mp4`,
        fileSize: "约 150 MB",
        uploadDate: "2026-03-01",
        isPublished: true,
      });
    });

    curriculumPhases.forEach((phase) => {
      phase.units.forEach((unit) => {
        if (!unit.videoUrl) return;
        resources.push({
          id: resources.length + 1,
          title: `${phase.title} - ${unit.title}`,
          type: "video",
          description: "阶梯学习课程视频",
          fileUrl: unit.videoUrl,
          fileName: `phase${phase.id}_unit${unit.id}.mp4`,
          fileSize: "约 100 MB",
          uploadDate: "2026-03-01",
          isPublished: true,
        });
      });
    });
  }

  const managed = readManagedResources()
    .filter((item) => item.isPublished)
    .filter((item) => (roleFilter ? item.ownerRole === roleFilter : true))
    .map<ResourceItem>((item) => ({
      id: item.id,
      title: item.title,
      type: item.type === "vocab" ? "document" : (item.type as ResourceType),
      description: item.description,
      fileUrl: item.fileUrl,
      fileName: item.fileName,
      fileSize: item.fileSize,
      uploadDate: item.uploadDate,
      isPublished: item.isPublished,
      ownerRole: item.ownerRole,
    }));

  const courseResources: ResourceItem[] = readVideoCourses()
    .filter((item) => item.isPublished)
    .map((item) => ({
      id: item.id,
      title: `[课程 Day ${item.day}] ${item.title}`,
      type: "video",
      description: item.description || "可接入视频精听流程的系统课程视频",
      fileUrl: item.fullVideo,
      fileName: path.basename(item.fullVideo),
      fileSize: "-",
      uploadDate: item.updatedAt.slice(0, 10),
      isPublished: true,
      ownerRole: item.ownerRole,
    }));

  return res.status(200).json({
    resources: [...courseResources, ...managed, ...resources],
  });
};

export default handler;
