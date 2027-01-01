export const EXHIBITOR_LAYOUT_PLAN_MAX_BYTES = 20 * 1024 * 1024;
export const EXHIBITOR_LAYOUT_PLAN_TYPES: string[] = [];

export type UploadedExhibitorLayoutPlan = {
  url: string;
  publicId: string;
  name: string;
  mimeType: string;
};

export type ExhibitorLayoutPlanInfo = {
  url: string;
  name: string;
  mimeType: string;
};

export function validateExhibitorLayoutPlan(file: { type: string; size: number }): string | null {
  if (!file.size) return "The selected file is empty.";
  if (file.size > EXHIBITOR_LAYOUT_PLAN_MAX_BYTES) {
    return "The layout plan must be 20 MB or smaller.";
  }
  return null;
}

export function getExhibitorLayoutPlan(data: { metadata?: unknown }): ExhibitorLayoutPlanInfo | null {
  let metadata = data?.metadata;
  if (typeof metadata === "string") {
    try {
      metadata = JSON.parse(metadata);
    } catch {
      return null;
    }
  }
  if (!metadata || typeof metadata !== "object") return null;
  const meta = metadata as Record<string, unknown>;
  const url = typeof meta.layoutPlanUrl === "string" ? meta.layoutPlanUrl.trim() : "";
  if (!url) return null;
  const name = typeof meta.layoutPlanName === "string" && meta.layoutPlanName.trim()
    ? meta.layoutPlanName.trim()
    : "Exhibitor Layout Plan";
  const mimeType = typeof meta.layoutPlanMimeType === "string" ? meta.layoutPlanMimeType : "";
  return { url, name, mimeType };
}

export function isPdfLayoutPlan(plan: { url: string; mimeType?: string }): boolean {
  if (plan.mimeType === "application/pdf") return true;
  return plan.url.toLowerCase().split("?")[0].endsWith(".pdf");
}
