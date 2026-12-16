import { GUIDES_PUBLISHED, GUIDES_MODIFIED, AUTHOR_NAME } from "@/lib/seoGraph";

const fmt = (iso) =>
  new Date(iso).toLocaleDateString("he-IL", { day: "2-digit", month: "2-digit", year: "numeric" });

/** חתימת מחבר ותאריכי פרסום/עדכון גלויים בראש כל מדריך (E-E-A-T). */
export default function GuideByline() {
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
      <span>מאת <span className="font-bold text-gray-700">{AUTHOR_NAME}</span></span>
      <span aria-hidden="true">·</span>
      <span>פורסם {fmt(GUIDES_PUBLISHED)}</span>
      <span aria-hidden="true">·</span>
      <span>עודכן לאחרונה {fmt(GUIDES_MODIFIED)}</span>
    </p>
  );
}