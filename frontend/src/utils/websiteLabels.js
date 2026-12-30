const WEBSITE_LABELS = [
  ["forest-guard", "ForestGuard Website"],
  ["cap-hostel", "Attendance Website"],
  ["hostel-attendance", "Attendance Website"],
  ["library-website", "Library Website"],
  ["eco-drip", "Eco Drip Website"],
  ["cropguard-ai", "CropGuard AI Website"],
  ["credly.com", "Credly Badge"],
];

/** Return a contextual button label for an external project or hackathon website link. */
export function getWebsiteLabel(url, { openPrefix = false } = {}) {
  const normalized = (url || "").toLowerCase();
  const match = WEBSITE_LABELS.find(([needle]) => normalized.includes(needle));
  const baseLabel = match ? match[1] : "Live Website";
  return openPrefix ? `Open ${baseLabel}` : baseLabel;
}
