import type { GetStaticProps, InferGetStaticPropsType } from "next";
import { ExamPracticePanel, type ClientExam } from "../components/ExamPracticePanel";
import { useAuthGuard } from "../hooks/useAuthGuard";
import { listExamManifests } from "../lib/exams";

type ExamPageProps = {
  exams: ClientExam[];
};

const toFileUrl = (examId: string, relativePath?: string | null) =>
  relativePath
    ? `/api/exams/file?exam=${encodeURIComponent(examId)}&file=${encodeURIComponent(
        relativePath.replace(/\\/g, "/"),
      )}`
    : null;

export const getStaticProps: GetStaticProps<ExamPageProps> = async () => {
  const manifests = listExamManifests();

  const exams: ClientExam[] = manifests.map((manifest) => ({
    id: manifest.id,
    title: manifest.id,
    pdfUrl: toFileUrl(manifest.id, manifest.pdfFile),
    answerUrl: toFileUrl(manifest.id, manifest.answerFile),
    audioFiles: manifest.audioFiles.map((file) => ({
      name: file,
      url: toFileUrl(manifest.id, [manifest.audioFolder, file].filter(Boolean).join("/"))!,
    })),
    answerKey: manifest.answerKey.map((item) => ({
      ...item,
      points: item.points ?? null,
      section: item.section ?? null,
    })),
    meta: manifest.examInfo ?? null,
  }));

  return { props: { exams } };
};

const ExamPage = ({ exams }: InferGetStaticPropsType<typeof getStaticProps>) => {
  const { user, initializing } = useAuthGuard();

  if (!user && !initializing) {
    return null;
  }

  return <ExamPracticePanel exams={exams} userId={user?.user_id} />;
};

export default ExamPage;
