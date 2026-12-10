/** תוכן עניינים פנימי לעמודי מדריך ארוכים — קישורי עוגן לכל מקטע. */
export default function GeoToc({ items, title = "בעמוד הזה" }) {
  if (!items?.length) return null;
  return (
    <nav aria-label="תוכן העניינים" className="mb-10 rounded-2xl border border-gray-100 bg-gray-50/60 p-5">
      <p className="mb-3 text-xs font-black text-gray-500">{title}</p>
      <ol className="grid gap-1.5 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={item.id} className="text-sm">
            <a href={`#${item.id}`} className="flex items-start gap-2 text-gray-700 transition-colors hover:text-[#c9722c]">
              <span className="text-xs font-bold text-gray-400">{i + 1}.</span>
              <span>{item.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}