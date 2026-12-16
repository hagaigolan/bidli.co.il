import { useEffect } from "react";
import { Link } from "react-router-dom";
import { setPageMeta } from "@/lib/seo";
import GeoPageHeader from "@/components/geo/GeoPageHeader";
import GeoToc from "@/components/geo/GeoToc";
import GeoGuideSections from "@/components/geo/GeoGuideSections";
import GeoPriceNote from "@/components/geo/GeoPriceNote";
import GeoFaq from "@/components/geo/GeoFaq";
import GeoLinkGrid from "@/components/geo/GeoLinkGrid";
import { PATH, PAGE_NAME, QUICK_ANSWER, PRICE_NOTE, SECTIONS, FAQS, LINKS } from "./geo/valuation-antiques";

export default function ValuationAntiques() {
  useEffect(() => {
    const origin = window.location.origin;
    setPageMeta({
      title: "הערכת שווי עתיקות — רהיטים, אמנות וכלי כסף | בידלי",
      description: "הערכת שווי עתיקות: מה הופך פריט לעתיק יקר, תקופות וסגנונות, רהיטים, חפצי אמנות וכלי כסף עם מחירי סגירה אמיתיים, ומתי כדאי להזמין שמאי. שווי עתיקות משתנה מאוד, מומלץ להתייעץ עם שמאי לפני שקובעים מחיר.",
      keywords: ["הערכת שווי עתיקות", "שווי רהיט עתיק", "הערכת שווי כלי כסף", "שמאי עתיקות", "מכירת עתיקות"],
      guide: true,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "בידלי", item: origin },
            { "@type": "ListItem", position: 2, name: "הערכת שווי", item: `${origin}/valuation` },
            { "@type": "ListItem", position: 3, name: PAGE_NAME, item: `${origin}${PATH}` },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map(f => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      ],
    });
  }, []);

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <GeoPageHeader
        title="הערכת שווי עתיקות — רהיטים, אמנות וכלי כסף"
        lead="עתיקות אינה שם נרדף לערך: זהות, מקוריות, מצב ונדירות הם שקובעים. בעמוד הזה מפורט מה הופך פריט לעתיק יקר, איך משפיעים תקופות וסגנונות, מה בודקים ברהיטים ובכלי כסף, ומתי שווה להזמין שמאי."
        quickAnswer={QUICK_ANSWER}
        breadcrumb={[{ name: "הערכת שווי", to: "/valuation" }, { name: PAGE_NAME }]}
      />

      <div className="mx-auto max-w-4xl px-4 py-10">
        <GeoToc items={SECTIONS.map(s => ({ id: s.id, title: s.title }))} />

        <GeoGuideSections sections={SECTIONS} />

        <GeoPriceNote text={PRICE_NOTE} />

        <GeoFaq
          items={FAQS}
          title="הערכת שווי עתיקות — שאלות ותשובות"
          intro="מה קובע שווי של רהיט עתיק, איך מתומחרים חפצי אמנות וכלי כסף, ומתי כדאי לפנות לשמאי לפני מכירה."
        />

        <GeoLinkGrid title="להמשיך מכאן" links={LINKS} />

        <div className="mt-12 flex flex-col gap-3 rounded-2xl border border-gray-100 bg-gray-50/60 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-bold text-gray-800">יש לכם פריט עתיק ואתם רוצים הערכה?</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to="/valuation" className="btn-neon rounded-xl px-6 py-3 text-center text-sm font-bold">למחשבון הערכת השווי</Link>
            <Link to="/how-much-is-it-worth" className="rounded-xl border-2 px-6 py-3 text-center text-sm font-bold"
              style={{ borderColor: "#3e6b8a44", color: "#3e6b8a", background: "#3e6b8a08" }}>
              למחירי סגירה אמיתיים
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}