// ── גרף הנתונים המובנים (JSON-LD) של בידלי — מקור אמת אחד לכל עמוד ציבורי ──
// Organization + sameAs, WebSite + SearchAction נכתבים בכל עמוד;
// BreadcrumbList, Article (עם מחבר ותאריכים) ו-FAQPage מתווספים לפי העמוד.
// אין להמציא כאן כתובות, תאריכים או מספרים — רק נתונים אמיתיים של האתר.

export const SITE_URL = "https://bidli.co.il";
export const SITE_NAME = "בידלי";
export const SITE_NAME_EN = "bidli";
export const SITE_LANGUAGE = "he";
export const LOGO_URL = "https://media.base44.com/images/public/6a32f31cf5e6cd9c550cedeb/3b6383a35_logo.png";

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

// מחבר המדריכים והמאמרים המערכתיים
export const AUTHOR_NAME = "חגאי גולן";

// פרופילים רשמיים בלבד — אין להוסיף כתובת שלא אומתה
export const SOCIAL_PROFILES = [
  "https://www.facebook.com/bidli24",
  "https://t.me/bidli24",
  "https://www.tiktok.com/@bidli.co.il",
];

// תאריכי שכבת המדריכים: פרסום ראשוני ועדכון אחרון
export const GUIDES_PUBLISHED = "2026-11-18";
export const GUIDES_MODIFIED = "2026-12-16";

const absolute = (path = "") => {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    alternateName: SITE_NAME_EN,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: LOGO_URL },
    description:
      "אתר מכרזים אונליין ישראלי לאמנות, תכשיטים, אספנות ועתיקות — מכרזים חיים של 24 שעות, פרסום חינם ותשלום ישיר בין הזוכה למוכר.",
    sameAs: SOCIAL_PROFILES,
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: SITE_NAME_EN,
    url: SITE_URL,
    inLanguage: SITE_LANGUAGE,
    publisher: { "@id": ORG_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

// items: [{ name, path }] — נתיב יחסי או מלא
export function breadcrumbSchema(items = []) {
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

// faqs: [{ q, a }] — התשובה נכתבת כטקסט רציף אחד
export function faqSchema(faqs = []) {
  const items = (faqs || []).filter(f => f?.q && f?.a);
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(f => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: String(f.a).replace(/\s*\n\s*/g, " ").trim(),
      },
    })),
  };
}

// מאמר/מדריך — headline, description, path, image, author, datePublished, dateModified
export function articleSchema({
  headline,
  description,
  path,
  image,
  author = AUTHOR_NAME,
  datePublished = GUIDES_PUBLISHED,
  dateModified = GUIDES_MODIFIED,
} = {}) {
  if (!headline || !path) return null;
  const url = absolute(path);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    inLanguage: SITE_LANGUAGE,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    ...(image ? { image: [image] } : {}),
    author: { "@type": "Person", name: author, url: `${SITE_URL}/about` },
    publisher: { "@id": ORG_ID },
    datePublished,
    dateModified,
  };
}

// הגרף הבסיסי שמופיע בכל עמוד באתר
export function siteGraph() {
  return [organizationSchema(), websiteSchema()];
}

// גרף מלא לעמוד מדריך: בסיס + פירורי לחם + מאמר + FAQ
export function guideGraph({ path, headline, description, image, breadcrumbs, faqs } = {}) {
  return [
    ...siteGraph(),
    breadcrumbSchema(breadcrumbs),
    articleSchema({ headline, description, path, image }),
    faqSchema(faqs),
  ].filter(Boolean);
}