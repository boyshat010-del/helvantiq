"use client";

import { useParams } from "next/navigation";
import { ModulePage } from "@/components/ModulePage";
import { getModule } from "@/lib/modules";

export default function DynamicModulePage() {
  const params = useParams<{ module: string }>();
  const moduleDefinition = getModule(params.module);

  if (!moduleDefinition) {
    return (
      <div className="grid min-h-[70vh] place-items-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">Module unavailable</h1>
          <p className="mt-2 text-[#61706b]">
            This module is not configured in the current workspace.
          </p>
        </div>
      </div>
    );
  }

  return <ModulePage module={moduleDefinition} />;
}
