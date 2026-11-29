import { notFound } from "next/navigation";
import AdminConsole, { AdminSection } from "../_components/AdminConsole";

const SECTION_MAP: Record<string, AdminSection> = {
  "stories": "stories",
  "stories & articles": "stories",
  "stories-and-articles": "stories",
  "games": "games",
  "trending games": "games",
  "analysis": "analysis",
  "deep industry analysis": "analysis",
  "hardware": "hardware",
  "hardware & gear": "hardware",
  "pitches": "pitches",
  "writer pitches": "pitches",
  "media": "media",
  "media library": "media",
};

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const decoded = decodeURIComponent(section).trim().toLowerCase();
  const mappedSection = SECTION_MAP[decoded];

  if (!mappedSection) {
    notFound();
  }

  return <AdminConsole initialSection={mappedSection} />;
}
