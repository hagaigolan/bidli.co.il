// ── מיפוי קטגוריות האתר לטקסונומיית המוצרים של גוגל (google_product_category) ──
// משמש אך ורק לנתונים מובנים (JSON-LD) של Product בעמוד מכרז.
// קטגוריה שאין לה התאמה סבירה בטקסונומיה (למשל "אחר", נדל"ן) — מושמטת ולא ממופה לערך שגוי.
const CATEGORY_MAP = {
  "אמנות": "Arts & Entertainment > Hobbies & Creative Arts > Artwork",
  "יודאיקה": "Arts & Entertainment > Hobbies & Creative Arts > Collectibles",
  "אספנות": "Arts & Entertainment > Hobbies & Creative Arts > Collectibles",
  "נומיסמטיקה": "Arts & Entertainment > Hobbies & Creative Arts > Collectibles > Collectible Coins & Currency",
  "מטבעות": "Arts & Entertainment > Hobbies & Creative Arts > Collectibles > Collectible Coins & Currency",
  "בולים": "Arts & Entertainment > Hobbies & Creative Arts > Collectibles > Postage Stamps",
  "תכשיטים": "Apparel & Accessories > Jewelry",
  "שעונים": "Apparel & Accessories > Jewelry > Watches",
  "עיצוב הבית": "Home & Garden > Decor",
  "אופנה": "Apparel & Accessories",
  "ספרים": "Media > Books",
  "כלי נגינה": "Arts & Entertainment > Hobbies & Creative Arts > Musical Instruments",
  "יין ואלכוהול": "Food, Beverages & Tobacco > Beverages > Alcoholic Beverages",
  "אלקטרוניקה": "Electronics",
  "רכבים": "Vehicles & Parts",
};

// תתי-קטגוריה שמדייקות את ההתאמה — רק היכן שיש התאמה בטוחה בטקסונומיה
const SUBCATEGORY_MAP = {
  "עיצוב הבית": {
    "תאורה": "Home & Garden > Lighting",
    "רהיטים": "Furniture",
  },
};

export function getGoogleProductCategory(category, subcategory) {
  if (!category) return undefined;
  const sub = subcategory ? SUBCATEGORY_MAP[category]?.[subcategory] : undefined;
  return sub || CATEGORY_MAP[category] || undefined;
}