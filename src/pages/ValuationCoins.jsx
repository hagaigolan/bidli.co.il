import { useEffect } from "react";
import { Link } from "react-router-dom";
import { setPageMeta } from "@/lib/seo";
import GeoPageHeader from "@/components/geo/GeoPageHeader";
import GeoToc from "@/components/geo/GeoToc";
import GeoGuideSections from "@/components/geo/GeoGuideSections";
import GeoPriceNote from "@/components/geo/GeoPriceNote";
import GeoFaq from "@/components/geo/GeoFaq";
import GeoLinkGrid from "@/components/geo/GeoLinkGrid";
import { PATH, PAGE_NAME, QUICK_ANSWER, PRICE_NOTE, SECTIONS, FAQS, LINKS } from "./geo/valuation-coins";

export default function ValuationCoins() {
  useEffect(() => {
    const origin = window.location.origin;
    setPageMeta({
      title: "הערכת שווי מטבעות — ישראליים וזרים | בידלי",
      description: "הערכת שווי מטבעות: מטבעות ישראליים וזרים, מה קובע שווי כמו נדירות, מצב שימור ושנת טביעה, איך מדרגים מטבע ואיפה בודקים שווי. שווי מטבעות משתנה מאוד, מומלץ להתייעץ עם שמאי — ואין לנקות מטבע לפני הערכה.",
      keywords: ["הערכת שווי מטבעות", "שווי מטבע ישן", "מטבעות ישראליים אספנות", "דירוג מטבעות", "שמאי מטבעות"],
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
        title="הערכת שווי מטבעות — ישראליים וזרים"
        lead="שווי מטבע נקבע לפי נדירות, מצב שימור ושנת טביעה — לא לפי המתכת. בעמוד הזה מפורט איך מזהים מטבע ישראלי או זר, איך מדרגים מצב שימור, איפה בודקים שווי, ולמה אסור לנקות מטבע לפני מכירה."
        quickAnswer={QUICK_ANSWER}
        breadcrumb={[{ name: "הערכת שווי", to: "/valuation" }, { name: PAGE_NAME }]}
      />

      <div className="mx-auto max-w-4xl px-4 py-10">
        <GeoToc items={SECTIONS.map(s => ({ id: s.id, title: s.title }))} />

        <GeoGuideSections sections={SECTIONS} />

        <GeoPriceNote text={PRICE_NOTE} />

        <GeoFaq
          items={FAQS}
          title="הערכת שווי מטבעות — שאלות ותשובות"
          intro="מה קובע שווי של מטבע ישן, איך משפיע מצב שימור, איך מתמחרים אוסף שלם, ומה ההבדל בין מטבע לבול."
        />

        <GeoLinkGrid title="להמשיך מכאן" links={LINKS} />

        <div className="mt-12 flex flex-col gap-3 rounded-2xl border border-gray-100 bg-gray-50/60 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-bold text-gray-800">רוצים הערכה לפני שמפרסמים אוסף או מטבע בודד?</p>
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