import { notFound } from "next/navigation";
import AdminConsole, { AdminSection } from "../../_components/AdminConsole";

const CATEGORY_SECTION_MAP: Record<string, AdminSection> = {
  "stories": "stories",
  "stories & articles": "stories",
  "stories-and-articles": "stories",
  "games": "games",
  "trending games": "games",
  "analysis": "analysis",
  "deep industry analysis": "analysis",
  "hardware": "hardware",
  "hardware & gear": "hardware",
};

export default async function AdminSectionCategoriesPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const decoded = decodeURIComponent(section).trim().toLowerCase();
  const mappedSection = CATEGORY_SECTION_MAP[decoded];

  if (!mappedSection) {
    notFound();
  }

  return <AdminConsole initialSection={mappedSection} initialSubView="categories" />;
}
