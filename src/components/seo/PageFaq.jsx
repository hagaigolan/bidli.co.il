// ── בלוק שאלות נפוצות לכל סוג עמוד ──
// מציג את השאלות לגולש, ואותו תוכן משמש גם לנתוני FAQPage (JSON-LD) דרך toFaqJsonLd.
export function toFaqJsonLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: (items || []).map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export default function PageFaq({ items, title = "שאלות נפוצות", intro }) {
  if (!items?.length) return null;
  return (
    <section className="max-w-6xl mx-auto px-4 py-8" dir="rtl">
      <h2 className="text-lg font-black text-gray-900 mb-1">{title}</h2>
      {intro && <p className="text-sm text-gray-500 mb-5">{intro}</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {items.map((item) => (
          <div key={item.q} className="rounded-2xl border border-gray-100 p-4">
            <h3 className="text-sm font-bold text-gray-900 mb-1.5">{item.q}</h3>
            <p className="text-sm leading-relaxed text-gray-600">{item.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}