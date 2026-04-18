import type { NextApiRequest, NextApiResponse } from "next";
import { videoList } from "../../../data/videoData";
import { readManagedResources } from "../../../lib/contentResourceStore";
import { readVideoCourses } from "../../../lib/videoCourseStore";

const buildLegacyVideoCourses = (includeUnpublished: boolean) => {
  const explicitCourses = readVideoCourses().filter((item) => (includeUnpublished ? true : item.isPublished));
  const explicitUrls = new Set(
    explicitCourses.flatMap((item) => [item.fullVideo, item.segment]).filter(Boolean)
  );
  const staticMaxDay = videoList.reduce((max, item) => Math.max(max, item.day), 0);
  let nextDay = Math.max(staticMaxDay, ...explicitCourses.map((item) => item.day), 0) + 1;

  return readManagedResources()
    .filter((item) => item.type === "video")
    .filter((item) => (includeUnpublished ? true : item.isPublished))
    .filter((item) => !explicitUrls.has(item.fileUrl))
    .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
    .map((item) => ({
      id: item.id,
      day: nextDay++,
      title: item.title,
      description: item.description,
      level: "中级",
      fullVideo: item.fileUrl,
      segment: item.fileUrl,
      sentences: [
        {
          korean: "이 영상은 아직 문장 해설이 등록되지 않았습니다.",
          chinese: "该视频暂未录入逐句精听内容。",
          words: ["문장 해설", "등록되다"],
          note: item.description || `${item.title} 通过资源管理上传，可先进入视频模块播放。`,
        },
      ],
      ownerRole: item.ownerRole,
      isPublished: item.isPublished,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    }));
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const includeUnpublished = req.query.includeUnpublished === "true";
  const courses = [...readVideoCourses(), ...buildLegacyVideoCourses(includeUnpublished)]
    .filter((item) => (includeUnpublished ? true : item.isPublished))
    .sort((a, b) => a.day - b.day);

  return res.status(200).json({ courses });
}
