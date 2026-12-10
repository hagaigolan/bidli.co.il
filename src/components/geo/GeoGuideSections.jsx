/** גוף מדריך ארוך: מקטעים עם פסקאות ותבליטים, כל מקטע עם עוגן משלו. */
export default function GeoGuideSections({ sections }) {
  return (
    <div className="space-y-10">
      {sections.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-24">
          <h2 className="mb-3 text-2xl font-black text-gray-900 md:text-3xl">{section.title}</h2>
          {(section.paragraphs || []).map((p, i) => (
            <p key={i} className="mb-3 text-[15px] leading-8 text-gray-700 md:text-base">{p}</p>
          ))}
          {section.bullets?.length > 0 && (
            <ul className="mt-2 space-y-2">
              {section.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2 text-[15px] leading-8 text-gray-700">
                  <span className="mt-3 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: "#e5893d" }} aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}