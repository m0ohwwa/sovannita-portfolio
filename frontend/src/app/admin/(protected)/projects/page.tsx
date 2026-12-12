import React from "react";
import { ProjectsManager } from "@/features/admin/components/ProjectsManager";
import { SectionFrameEditor } from "@/features/customization/components/SectionFrameEditor";
import { PageSaveProvider } from "@/features/admin/components/PageSaveProvider";
import { requireAuthorizedAdmin } from "@backend/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  await requireAuthorizedAdmin();
  return (
    <PageSaveProvider>
      <div className="space-y-6">
        <ProjectsManager />
        <SectionFrameEditor sectionKey="project" title="Projects Frame Style" />
      </div>
    </PageSaveProvider>
  );
}
