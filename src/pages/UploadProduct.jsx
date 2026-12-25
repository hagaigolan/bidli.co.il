import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Upload, Image, DollarSign, CheckCircle, Plus, X, Zap, Sparkles } from "lucide-react";
import { improveDescription } from "@/functions/improveDescription";
import { AI_FEATURES_ENABLED } from "@/lib/aiFeatures";
import { SellerFomoBanner, SellerFomoBlock } from "@/components/SellerFomo";
import GuidedPublishChat from "@/components/GuidedPublishChat";
import { useAuth } from "@/lib/AuthContext";
import LoginRequiredModal from "@/components/LoginRequiredModal";

import { CATEGORIES, CONDITIONS } from "@/lib/productMeta";
import { SUBCATEGORIES } from "@/lib/subcategories";
import { isAnyEmailBanned } from "@/lib/banCheck";
import { setPageMeta } from "@/lib/seo";
import UploadTrustStrip from "@/components/UploadTrustStrip";
import UploadProgress from "@/components/UploadProgress";
import MobileSelect from "@/components/MobileSelect";
import CategoryAttributesFields from "@/components/CategoryAttributesFields";
const PAYMENT_METHOD_LABELS = { kashcash: "קש", bit: "ביט", bank: "העברה בנקאית" };

export default function UploadProduct() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "", description: "", category: "", subcategory: "", condition: "מצב מעולה",
    seller_display_name:"",
    seller_type: "private",
    starting_price: "", buy_now_price: "", location: "", seller_name: "", seller_email: "", seller_phone: "",
    seller_payment_methods: [], seller_payme_phone: "", seller_bank_details: "",
    is_stock: false, attributes: {},
  });
  // סוג המוכר מאותחל מהפרופיל, אלא אם הטיוטה השמורה קבעה ערך משלה
  const sellerTypeFromDraft = useRef(false);
  const profileSellerTypeRef = useRef(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [isRepublish, setIsRepublish] = useState(false);
  const [republishLoading, setRepublishLoading] = useState(false);
  const [republishMissing, setRepublishMissing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [agreedCopyright, setAgreedCopyright] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const { isAuthenticated, user } = useAuth(); const isOwner = user?.email === "hagaigol1@gmail.com";
  const [improving, setImproving] = useState(false);
  // המרת micro-conversion חד-פעמית: "התחלת פרסום מוצר" — נורה עם הפוקוס הראשון על הטופס
  const startPublishFiredRef = useRef(false);
  const [aiError, setAiError] = useState("");

  // מטא-תגיות SEO ייעודיות לעמוד הפרסום (רק לעמוד זה)
  useEffect(() => {
    setPageMeta({
      title: "פרסום מוצר למכרז אונליין — מכירה תוך 24 שעות | bidli.co.il",
      description: "פרסמו מוצר למכרז אונליין ב-bidli — המכרז נפתח מיד ורץ 24 שעות בלבד. פרסום חינם, בלי עמלות.",
    });
  }, []);

  useEffect(() => {
    // משתמש שאינו מחובר מנסה לפרסם — פופאפ התחברות במקום העברה שקטה
    if (!isAuthenticated) setShowLoginModal(true);
    setAuthChecked(true);
  }, [isAuthenticated]);

  // שמירה אוטומטית — שחזור טיוטה שמורה מהמכשיר (אם אין טיוטת פרסום חוזר או בקשת "פרסם שוב" מהמייל)
  useEffect(() => {
    if (localStorage.getItem("republish_draft")) return;
    if (new URLSearchParams(window.location.search).get("republish")) return;
    try {
      const d = JSON.parse(localStorage.getItem("bidli_upload_draft") || "null");
      if (!d) return;
      sellerTypeFromDraft.current = true;
      setForm(f => ({
        ...f,
        ...d,
        seller_payment_methods: Array.isArray(d.seller_payment_methods) ? d.seller_payment_methods : [],
      }));
    } catch {}
  }, []);

  // שמירה אוטומטית — שמירת הטופס למכשיר בכל שינוי (עם דיליי קצר)
  useEffect(() => {
    // בזמן טעינת מכרז לפרסום חוזר (או אם הפריט לא נמצא) — לא דורסים את הטיוטה בטופס ריק
    if (republishLoading || republishMissing) return;
    const t = setTimeout(() => {
      try { localStorage.setItem("bidli_upload_draft", JSON.stringify(form)); } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [form, republishLoading, republishMissing]);

  // פרסום חוזר — טעינת פרטי מכרז קודם לעריכה מחדש
  useEffect(() => {
    const draft = localStorage.getItem("republish_draft");
    if (!draft) return;
    localStorage.removeItem("republish_draft");
    try {
      const d = JSON.parse(draft);
      setForm(f => ({
        ...f,
        title: d.title || "",
        description: d.description || "",
        category: d.category || "",
        subcategory: d.subcategory || "",
        condition: d.condition || f.condition,
        seller_type: d.seller_type || "private",
        location: d.location || "",
        starting_price: d.starting_price != null ? String(d.starting_price) : "",
        buy_now_price: d.buy_now_price != null ? String(d.buy_now_price) : "",
        attributes: d.attributes && typeof d.attributes === "object" ? d.attributes : {},
        ...(d.seller_name ? { seller_name: d.seller_name, seller_email: d.seller_email, seller_phone: d.seller_phone } : {}),
      }));
      const urls = (Array.isArray(d.image_urls) && d.image_urls.length ? d.image_urls : (d.image_url ? [d.image_url] : [])).filter(Boolean);
      setExistingImages(urls);
      setIsRepublish(true);
    } catch {}
  }, []);

  // "פרסם שוב" מהמייל — טעינת המכרז שהסתיים עם התמונות והפרטים, לעריכה ולפרסום מחדש בלחיצה
  useEffect(() => {
    const republishId = new URLSearchParams(window.location.search).get("republish");
    if (!republishId) return;
    setRepublishLoading(true);
    base44.entities.Product.get(republishId).then(p => {
      if (!p?.id) { setRepublishMissing(true); return; }
      setForm(f => ({
        ...f,
        title: p.title || "",
        description: p.description || "",
        category: p.category || "",
        subcategory: p.subcategory || "",
        condition: p.condition || f.condition,
        seller_type: p.seller_type || "private",
        location: p.location || "",
        starting_price: p.starting_price != null ? String(p.starting_price) : "",
        buy_now_price: p.buy_now_price != null ? String(p.buy_now_price) : "",
        seller_name: f.seller_name || p.seller_name || "",
        seller_email: f.seller_email || p.seller_email || "",
        seller_phone: f.seller_phone || p.seller_phone || "",
        seller_payment_methods: Array.isArray(p.seller_payment_methods) && p.seller_payment_methods.length
          ? p.seller_payment_methods
          : (p.seller_payment_method ? [p.seller_payment_method] : []),
        seller_payme_phone: p.seller_payme_phone || "",
        seller_bank_details: p.seller_bank_details || "",
        attributes: p.attributes && typeof p.attributes === "object" ? p.attributes : {},
      }));
      const urls = (Array.isArray(p.image_urls) && p.image_urls.length ? p.image_urls : (p.image_url ? [p.image_url] : [])).filter(Boolean);
      setExistingImages(urls);
      setIsRepublish(true);
    }).catch(() => setRepublishMissing(true))
      .finally(() => setRepublishLoading(false));
  }, []);

  // איתור אוטומטי של פרטי המוכר מהפרופיל האישי (אין לדרוס פרטים שכבר מולאו — למשל בפרסום חוזר)
  useEffect(() => {
    base44.auth.me().then(me => {
      if (!me) return;
      // טלפון החשבון המחובר — משמש גם לטלפון ליצירת קשר וגם לטלפון לקבלת ההעברה (ביט/מזומן)
      const accountPhone = (me.phone || "").trim() || (localStorage.getItem("profile_phone") || "").trim();
      profileSellerTypeRef.current = me.seller_type === "dealer" ? "dealer" : "private";
      setForm(f => ({
        ...f,
        seller_type: sellerTypeFromDraft.current
          ? f.seller_type
          : (me.seller_type === "dealer" ? "dealer" : "private"),
        seller_name: f.seller_name || localStorage.getItem("bidder_name") || me.full_name || "",
        seller_email: f.seller_email || me.email || "",
        seller_phone: f.seller_phone || accountPhone,
        seller_payme_phone: f.seller_payme_phone || accountPhone,
      }));
    }).catch(() => {});
  }, []);

  // טלפון החשבון המחובר — משלים שדות טלפון שנשארו ריקים ברגע שהמשתמש נטען (למשל טיוטה שנשמרה ריקה)
  useEffect(() => {
    const accountPhone = (user?.phone || "").trim();
    if (!accountPhone) return;
    setForm(f => ({
      ...f,
      seller_phone: f.seller_phone || accountPhone,
      seller_payme_phone: f.seller_payme_phone || accountPhone,
    }));
  }, [user?.phone]);

  if (!authChecked) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-[#e5893d] rounded-full animate-spin" />
      </div>
    );
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // מעקב Google Ads: "התחלת פרסום מוצר" — פעם אחת בלבד בכל טעינת עמוד
  const fireStartPublishConversion = () => {
    if (startPublishFiredRef.current) return;
    startPublishFiredRef.current = true;
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'conversion', { 'send_to': 'AW-997724217/EfS8CNbasaAdELmg4NsD' });
    }
  };

  // ── שדרוג תיאור המוצר באמצעות AI ──
  const handleImproveDescription = async () => {
    if (!form.description.trim() || !form.title.trim()) {
      setAiError("יש למלא כותרת ותיאור קצר לפני השדרוג");
      return;
    }
    setImproving(true); setAiError("");
    try {
      const res = await improveDescription({
        title: form.title,
        description: form.description,
        category: form.category,
        condition: form.condition,
      });
      if (res?.data?.description) set("description", res.data.description);
      else setAiError(res?.data?.error || "שדרוג התיאור נכשל, נסה שנית");
    } catch { setAiError("שדרוג התיאור נכשל, נסה שנית"); }
    finally { setImproving(false); }
  };

  const handleImage = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setImageFiles(prev => [...prev, ...files].slice(0, 8));
    setImagePreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))].slice(0, 8));
    e.target.value = "";
  };

  const removeImage = (i) => {
    setImageFiles(prev => prev.filter((_, idx) => idx !== i));
    setImagePreviews(prev => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // המחירים מפוענחים פעם אחת בלבד, בדיוק כפי שהוזנו — בלי עיגול, בלי קיזוז ובלי עמלה
    const parsePrice = (v) => {
      const n = parseFloat(String(v ?? "").replace(/,/g, "").trim());
      return Number.isFinite(n) ? n : null;
    };
    const startingPrice = parsePrice(form.starting_price);
    const buyNowPrice = String(form.buy_now_price ?? "").trim() ? parsePrice(form.buy_now_price) : null;
    // חסימת פרסום למשתמש שאינו מחובר
    if (!isAuthenticated) {
      setShowLoginModal(true);
      return;
    }
    if (!form.title || startingPrice === null || startingPrice <= 0) { setError("יש למלא כותרת ומחיר התחלתי"); return; }
    if (imageFiles.length + existingImages.length === 0) { setError("יש להעלות לפחות תמונה אחת של המוצר"); return; }
    if (buyNowPrice !== null && buyNowPrice <= startingPrice) {
      setError("מחיר היעד ל'קנה עכשיו' חייב להיות גבוה מהמחיר ההתחלתי"); return;
    }
    if (!form.seller_name || !form.seller_email || !form.seller_phone) {
      setError("לצורך פרסום חובה להירשם עם שם, אימייל וטלפון"); return;
    }
    if (!form.seller_payment_methods.length) {
      setError("יש לבחור לפחות אמצעי תשלום אחד לקבלת הכסף מהזוכה"); return;
    }
    if (form.seller_payment_methods.some(m => ["kashcash", "bit"].includes(m)) && !form.seller_payme_phone) {
      setError("יש להזין מספר טלפון לקבלת ההעברה"); return;
    }
    if (form.seller_payment_methods.includes("bank") && !form.seller_bank_details) {
      setError("יש להזין פרטי חשבון בנק לקבלת ההעברה"); return;
    }
    if (!agreedCopyright) {
      setError("יש לאשר את ההצהרה על זכויות יוצרים בתמונות ובתיאור המוצר"); return;
    }
    if (!agreedTerms) {
      setError("יש לאשר את תנאי השימוש ומדיניות הפרטיות"); return;
    }
    // חסימת משתמש מושהה מפרסום מכרזים
    try {
      let authEmail = "";
      try { authEmail = (await base44.auth.me())?.email || ""; } catch {}
      if (await isAnyEmailBanned([form.seller_email, authEmail])) {
        setError("חשבונך מושהה — אין אפשרות לפרסם מכרזים. לפניות: mitugplus@gmail.com");
        return;
      }
    } catch {}
    setLoading(true);
    setError("");
    try {
      let image_urls = [...existingImages];
      for (const f of imageFiles) {
        const res = await base44.integrations.Core.UploadPublicFile({ file: f });
        image_urls.push(res.file_url);
      }
      const image_url = image_urls[0] || "";
      // הפרסום עובר בשרת — זהות המוכר (שם, אימייל, מזהה) נגזרת שם מהחשבון המחובר
      // ושדות זהות שהוזנו בטופס לא נשלחים כלל ואינם יכולים לשמש להתחזות.
      const res = await base44.functions.invoke("publishProduct", {
        title: form.title,
        description: form.description,
        category: form.category,
        subcategory: form.subcategory,
        condition: form.condition,
        seller_type: form.seller_type || "private",
        is_stock: form.is_stock,
        starting_price: startingPrice,
        buy_now_price: buyNowPrice,
        location: form.location,
        seller_phone: form.seller_phone,            seller_display_name: form.seller_display_name,
        seller_payment_method: form.seller_payment_methods[0] || "",
        seller_payment_methods: form.seller_payment_methods,
        seller_payme_phone: form.seller_payme_phone,
        seller_bank_details: form.seller_bank_details,
        attributes: form.attributes,
        image_urls,
      });
      if (res?.seller_email) localStorage.setItem("seller_email", res.seller_email);
      // סוג המוכר שנבחר נשמר גם בפרופיל — best effort, אינו חוסם ואינו מעכב את הפרסום
      const chosenSellerType = form.seller_type === "dealer" ? "dealer" : "private";
      if (chosenSellerType !== profileSellerTypeRef.current) {
        profileSellerTypeRef.current = chosenSellerType;
        base44.auth.updateMe({ seller_type: chosenSellerType }).catch(() => {});
      }
      // מעקב אירועים: פרסום מוצר שהסתיים בהצלחה (ללא נתונים מזהים)
      // המעקב לא יכול להפיל את הפרסום — track אינו מחזיר Promise בכל גרסה
      try { base44.analytics.track({ eventName: "product_listing_submitted" }); } catch {}
      // מדידת KPI: מכרז שנוצר בפועל (ללא נתונים מזהים)
      try {
        base44.analytics.track({
          eventName: "auction_published",
          properties: { category: form.category || "" },
        });
      } catch {}
      // אירוע המרה של Google Ads — נשלח רק לאחר פרסום מוצלח (המוצר נוצר בפועל בשרת)
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'conversion', {
          send_to: 'AW-997724217/zz41CLG2z40dELmg4NsD',
          value: 0.0,
          currency: 'ILS',
        });
      }
      // ניקוי טיוטת השמירה האוטומטית — הפרסום הושלם
      localStorage.removeItem("bidli_upload_draft");
      setDone(true);
    } catch (err) {
      // הצגת הסיבה האמיתית: העלאת תמונה נכשלה / השרת דחה את הפרסום / תקלת תקשורת
      const data = err?.response?.data ?? err?.data ?? err?.body ?? {};
      const code = String((data && (data.error || data.message)) || "").trim();
      const codeMessages = {
        profanity: "הטקסט מכיל מילה שאינה מורשית — נא לערוך את הכותרת או התיאור ולנסות שוב",
        "invalid condition": "מצב המוצר שנבחר אינו תקין — נא לבחור מצב מהרשימה",
        "invalid payment method": "אמצעי התשלום שנבחר אינו תקין — נא לבחור אמצעי תשלום מהרשימה",
        "bank details required": "יש להזין פרטי חשבון בנק לקבלת ההעברה",
        "missing title or starting_price": "יש למלא כותרת ומחיר התחלתי",
        "buy_now_price must be above starting_price": "מחיר 'קנה עכשיו' חייב להיות גבוה מהמחיר ההתחלתי",
      };
      const reason = err?.message ? String(err.message) : "";
      setError(codeMessages[code]
        || (reason
          ? `שגיאה בהעלאה, נסה שנית — ${reason}`
          : "שגיאה בהעלאה, נסה שנית"));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6" dir="rtl">
        <div className="max-w-md w-full">
          <div className="text-center mb-5">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: "linear-gradient(135deg, #e5893d22, #3e6b8a11)", border: "2px solid #e5893d44" }}>
              <CheckCircle className="h-8 w-8" style={{ color: "#e5893d" }} />
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">המוצר פורסם!</h2>
            <p className="text-gray-500 text-sm mb-5">המכרז יפתח מיידית ויסתיים בעוד 24 שעות. ההצעה הגבוהה ביותר תזכה.</p>
          </div>

          {/* קבלת התשלום בהעברה ישירה */}
          <div className="mb-5 p-4 rounded-2xl border border-green-200" style={{ background: "#00c85308" }} dir="rtl">
            <h3 className="text-sm font-bold text-green-800 mb-1">התשלום יתקבל בהעברה ישירה</h3>
            <p className="text-xs text-green-700">הזוכה יעביר אליך את סכום הזכייה דרך {form.seller_payment_methods.map(m => PAYMENT_METHOD_LABELS[m]).filter(Boolean).join(" / ") || "האמצעי שהגדרת"}, וההזמנה תסומן כשולמה לאחר שתאשר את קבלת הכסף באזור האישי. הכל ללא כרטיס אשראי וללא עמלות.</p>
          </div>

          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate("/auctions")}
              className="text-white text-sm px-6 py-2.5 rounded-xl font-semibold"
              style={{ background: "linear-gradient(135deg, #e5893d, #3e6b8a)" }}>
              לכל המכרזים
            </button>
            <button onClick={() => { setDone(false); setForm({ title:"",description:"",category:"",subcategory:"",condition:"מצב מעולה",seller_type:"private",starting_price:"",buy_now_price:"",location:"",seller_name:"",seller_email:"",seller_phone:"",seller_payment_methods:[],seller_payme_phone:"",seller_bank_details:"",is_stock:false,attributes:{} }); setImageFiles([]); setImagePreviews([]); setExistingImages([]); setIsRepublish(false); }}
              className="text-gray-600 text-sm px-6 py-2.5 rounded-xl font-semibold border border-gray-200 hover:bg-gray-50">
              העלה מוצר נוסף
            </button>
          </div>
        </div>
      </div>
    );
  }




  return (
    <div className="min-h-screen bg-white" dir="rtl">
      {/* Header */}
      <div className="border-b border-gray-100 px-4 py-5">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div>
            <h1 className="text-xl font-black text-gray-900">פרסמו את המוצר שלכם למכרז אונליין</h1>
            <p className="text-xs text-gray-400 mt-0.5">המכרז נפתח מיד ונסגר תוך 24 שעות — פרסום חינם לחלוטין, בלי עמלות ובלי התחייבות.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} onFocusCapture={fireStartPublishConversion} className="max-w-2xl mx-auto px-4 py-8 space-y-6 pb-28 sm:pb-8">
        <UploadTrustStrip />
        <UploadProgress
          hasDetails={!!(form.title && form.starting_price)}
          hasImages={imageFiles.length + existingImages.length > 0}
          publishing={loading}
        />
        <SellerFomoBanner />
        <GuidedPublishChat
          onApply={(fields) => setForm(f => ({
            ...f,
            ...(fields.title ? { title: fields.title } : {}),
            ...(fields.description ? { description: fields.description } : {}),
            ...(fields.category ? { category: fields.category } : {}),
            ...(fields.condition ? { condition: fields.condition } : {}),
            ...(fields.starting_price ? { starting_price: fields.starting_price } : {}),
            ...(fields.buy_now_price ? { buy_now_price: fields.buy_now_price } : {}),
            ...(fields.location ? { location: fields.location } : {}),
          }))}
        />
        {republishLoading && (
          <div className="flex items-center gap-2 p-4 rounded-2xl bg-gray-50 border border-gray-100 text-sm text-gray-500">
            <div className="w-4 h-4 border-2 border-gray-200 border-t-[#e5893d] rounded-full animate-spin" />
            טוען את פרטי המכרז לפרסום חוזר...
          </div>
        )}
        {republishMissing && (
          <div className="p-4 rounded-2xl" style={{ background: "#fffbeb", border: "1px solid #fde68a" }} dir="rtl">
            <p className="text-sm font-bold text-amber-800 mb-0.5">לא הצלחנו לטעון את המכרז לפרסום חוזר</p>
            <p className="text-xs text-amber-700">הפריט אינו זמין במערכת. אפשר למלא את הפרטים ידנית, או לפתוח את המכרז שלך מתוך "המכירות שלי".</p>
          </div>
        )}
        {isRepublish && (
          <div className="p-4 rounded-2xl" style={{ background: "#e5893d08", border: "1px solid #e5893d33" }} dir="rtl">
            <p className="text-sm font-bold text-gray-800 mb-0.5">🔄 מכרז חוזר</p>
            <p className="text-xs text-gray-500">כל פרטי המכרז הקודם הועתקו לטופס — ערוך את הפרטים ופרסם מחדש.</p>
          </div>
        )}
        {/* Image Upload */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            תמונות המוצר
            <span className="text-xs text-gray-400 font-normal"> — עד 8 תמונות. תמונות נוספות מגדילות את סיכויי המכירה</span>
          </label>
          {imagePreviews.length + existingImages.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {existingImages.map((src, i) => (
                <div key={`ex-${i}`} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 group">
                  <img src={src} alt={`תמונה קיימת ${i + 1}`} loading="lazy" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setExistingImages(prev => prev.filter((_, idx) => idx !== i))}
                    aria-label={`הסר תמונה ${i + 1}`}
                    className="absolute top-1 left-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {i === 0 && (
                    <span className="absolute bottom-1 right-1 text-xs px-1.5 py-0.5 rounded-full text-white font-bold"
                      style={{ background: "linear-gradient(135deg, #e5893d, #3e6b8a)" }}>ראשית</span>
                  )}
                </div>
              ))}
              {imagePreviews.map((src, i) => (
                <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 group">
                  <img src={src} alt={`preview ${i + 1}`} loading="lazy" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImage(i)}
                    aria-label={`הסר preview ${i + 1}`}
                    className="absolute top-1 left-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {existingImages.length === 0 && i === 0 && (
                    <span className="absolute bottom-1 right-1 text-xs px-1.5 py-0.5 rounded-full text-white font-bold"
                      style={{ background: "linear-gradient(135deg, #e5893d, #3e6b8a)" }}>ראשית</span>
                  )}
                </div>
              ))}
              {imageFiles.length + existingImages.length < 8 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 cursor-pointer hover:border-[#e5893d66] hover:text-[#e5893d] transition-all bg-gray-50">
                  <Plus className="h-6 w-6" />
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleImage} />
                </label>
              )}
            </div>
          ) : (
            <label className="relative flex flex-col items-center justify-center w-full h-48 rounded-2xl border-2 border-dashed border-gray-200 cursor-pointer hover:border-[#e5893d66] transition-all bg-gray-50 overflow-hidden">
              <div className="flex flex-col items-center gap-2 text-gray-400">
                <Image className="h-10 w-10" />
                <p className="text-sm">לחץ להעלאת תמונות</p>
                <p className="text-xs">JPG, PNG — אפשר לבחור כמה תמונות ביחד</p>
              </div>
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleImage} />
            </label>
          )}
        </div>

        {/* Basic Info */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">כותרת המוצר *</label>
            <input value={form.title} onChange={e => set("title", e.target.value)}
              placeholder="לדוגמה: ציור שמן מקורי של אמן ישראלי"
              className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] focus:ring-2 focus:ring-[#e5893d22] transition-all text-right" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">תיאור המוצר (אופציונלי)</label>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              placeholder="תאר את המוצר בפירוט — מצב, גיל, מידות, היסטוריה..."
              rows={4}
              className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] focus:ring-2 focus:ring-[#e5893d22] transition-all text-right resize-none" />
            <div className={AI_FEATURES_ENABLED ? "flex items-center justify-between gap-2 mt-1.5" : "hidden"}>
              <span className="text-xs text-gray-400">{aiError ? "" : "ה-AI ירחיב את התיאור שלך לכמה שורות מפורטות"}</span>
              <button type="button" onClick={handleImproveDescription} disabled={improving}
                aria-label="לשפר באמצעות AI את תיאור המוצר"
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border transition-all hover:scale-[1.02] disabled:opacity-60"
                style={{ borderColor: "#e5893d44", color: "#e5893d", background: "#e5893d08" }}>
                {improving
                  ? (<><div className="w-3 h-3 border-2 border-[#e5893d44] border-t-[#e5893d] rounded-full animate-spin" /> משפר תיאור...</>)
                  : (<><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> לשפר באמצעות AI</>)}
              </button>
            </div>
            {aiError && <p className="text-xs text-red-500 mt-1">{aiError}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">קטגוריה</label>
              <MobileSelect value={form.category} onChange={v => { set("category", v); set("subcategory", ""); set("attributes", {}); }}
                options={CATEGORIES} placeholder="בחר קטגוריה" title="בחירת קטגוריה"
                className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">מצב המוצר</label>
              <MobileSelect value={form.condition} onChange={v => set("condition", v)}
                options={CONDITIONS} title="מצב המוצר"
                className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">תת קטגוריה
              <span className="text-xs text-gray-400 font-normal"> — מיקוד המכרז לקונים הרלוונטיים</span>
            </label>
            <MobileSelect value={form.subcategory} onChange={v => set("subcategory", v)} disabled={!form.category}
              options={SUBCATEGORIES[form.category] || []}
              placeholder={form.category ? "בחר תת קטגוריה (אופציונלי)" : "בחר קטגוריה תחילה"}
              title="תת קטגוריה"
              className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right disabled:bg-gray-50 disabled:text-gray-400" />
          </div>

          {/* מאפיינים ייעודיים לפי הקטגוריה — אופציונליים */}
          <CategoryAttributesFields
            category={form.category}
            value={form.attributes || {}}
            onChange={v => set("attributes", v)}
          />

          {/* סימון כסטוק */}
          <button type="button" onClick={() => set("is_stock", !form.is_stock)} aria-pressed={form.is_stock}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all"
            style={form.is_stock
              ? { borderColor: "#e5893d", background: "#e5893d0f" }
              : { borderColor: "#e5e7eb", background: "white" }}>
            <span className="text-right">
              <span className="block text-sm font-semibold text-gray-700">פרסום בעמוד הסטוקים</span>
              <span className="block text-xs text-gray-400 mt-0.5">המוצר יוצג בעמוד הסטוקים למכירה מהירה</span>
            </span>
            <span className="w-10 h-6 rounded-full flex items-center flex-shrink-0 transition-all p-0.5"
              style={{ background: form.is_stock ? "#e5893d" : "#d1d5db", justifyContent: form.is_stock ? "flex-end" : "flex-start" }}>
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </span>
          </button>
        </div>

        {/* Price */}
        <div className="p-4 rounded-2xl" style={{ background: "linear-gradient(135deg, #e5893d08, #3e6b8a05)", border: "1px solid #e5893d22" }}>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-2">
            <DollarSign className="h-4 w-4" style={{ color: "#e5893d" }} />
            מחיר התחלתי (₪) *
          </label>
          <input type="text" inputMode="decimal" value={form.starting_price} onChange={e => set("starting_price", e.target.value)}
            placeholder="0"
            className="w-full px-4 py-3 text-lg font-bold bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] focus:ring-2 focus:ring-[#e5893d22] transition-all text-right" />
          <p className="text-xs text-gray-400 mt-2">המכרז יפתח במחיר זה ויימשך 24 שעות. ההצעה הגבוהה ביותר בסיום תזכה.</p>
          <p className="text-xs font-semibold mt-1" style={{ color: "#e5893d" }}>טיפ: מחיר התחלתי נמוך מושך יותר מציעים</p>

          <label className="block text-sm font-semibold text-gray-700 mb-1.5 mt-4 flex items-center gap-2">
            <Zap className="h-4 w-4" style={{ color: "#00c853" }} />
            מחיר יעד ל"קנה עכשיו" (₪)
            <span className="text-xs text-gray-400 font-normal">— אופציונלי</span>
          </label>
          <input type="text" inputMode="decimal" value={form.buy_now_price} onChange={e => set("buy_now_price", e.target.value)}
            placeholder="לדוגמה: 1500"
            className="w-full px-4 py-3 text-lg font-bold bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#00c85388] focus:ring-2 focus:ring-[#00c85322] transition-all text-right" />
          <p className="text-xs text-gray-400 mt-2">רכישה מיידית ללא מכרז: רוכש שילחץ "קנה עכשיו" יזכה במוצר במחיר זה, והמכרז יסתיים באופן מיידי.</p>
        </div>

        {/* Seller Info */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            פרטי המוכר <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "#e5893d15", color: "#e5893d" }}>חובה לפרסום</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">שם מלא *</label>
              <input value={form.seller_name} onChange={e => set("seller_name", e.target.value)}
                placeholder="שם מלא"
                className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">אימייל *</label>
              <input type="email" value={form.seller_email} onChange={e => set("seller_email", e.target.value)}
                placeholder="email@example.com"
                className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right" dir="ltr" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">טלפון *</label>
            <input type="tel" value={form.seller_phone} onChange={e => set("seller_phone", e.target.value)}
              placeholder="050-1234567"
              className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right" dir="ltr" />
          </div>
          {isOwner && (
            <div>
              <label className="block text-xs text-gray-500 mb-1">שם מוכר לתצוגה</label>
              <input value={form.seller_display_name} onChange={e => set("seller_display_name", e.target.value)}
                placeholder="למשל: דני מזרחי" maxLength={80}
                className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right" />
              <p className="text-xs text-gray-400 mt-1">אופציונלי — השם שיוצג בעמוד המכרז במקום שם החשבון (עד 80 תווים)</p>
            </div>
          )}
          {/* סוג מוכר — ברירת מחדל "פרטי"; אינו חוסם פרסום גם אם לא נבחר במפורש */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">סוג מוכר</label>
            <div className="grid grid-cols-2 gap-2">
              {[["private", "פרטי"], ["dealer", "עוסק"]].map(([value, label]) => {
                const selected = (form.seller_type || "private") === value;
                return (
                  <button key={value} type="button" onClick={() => set("seller_type", value)} aria-pressed={selected}
                    className="py-3 rounded-xl text-sm font-bold border transition-all"
                    style={selected
                      ? { borderColor: "#e5893d", color: "#e5893d", background: "#e5893d10" }
                      : { borderColor: "#e5e7eb", color: "#6b7280", background: "#fff" }}>
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-gray-400 mt-1">עוסק מחויב בביטול עסקה תוך 14 יום לפי חוק; מוכר פרטי — אין החזרה אלא אם הוצהר אחרת</p>
          </div>
          {/* אמצעי תשלום לקבלת הכסף */}
          <div className="p-4 rounded-2xl" style={{ background: "linear-gradient(135deg, #00c85308, #00e67605)", border: "1px solid #00c85322" }}>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">אמצעי תשלום לקבלת הכסף *</label>
            <p className="text-xs text-gray-400 mb-3">אפשר לבחור יותר מאמצעי אחד — הזוכה יעביר אליך את סכום הזכייה ישירות, ללא כרטיס אשראי וללא עמלות.</p>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[["kashcash", "קש"], ["bit", "ביט"], ["bank", "העברה בנקאית"]].map(([value, label]) => {
                const selected = form.seller_payment_methods.includes(value);
                return (
                  <button key={value} type="button"
                    onClick={() => set("seller_payment_methods", selected
                      ? form.seller_payment_methods.filter(m => m !== value)
                      : [...form.seller_payment_methods, value])}
                    className="py-4 rounded-xl text-xs font-bold border transition-all"
                    style={selected
                      ? { borderColor: "#00c853", color: "#00c853", background: "#00c85310" }
                      : { borderColor: "#e5e7eb", color: "#6b7280", background: "white" }}>
                    {selected ? "✓ " : ""}{label}
                  </button>
                );
              })}
            </div>
            {form.seller_payment_methods.some(m => ["kashcash", "bit"].includes(m)) && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">מספר הטלפון לקבלת ההעברה *</label>
                <input type="tel" value={form.seller_payme_phone} onChange={e => set("seller_payme_phone", e.target.value)}
                  placeholder="050-1234567"
                  className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#00c85388] transition-all" dir="ltr" />
              </div>
            )}
            {form.seller_payment_methods.includes("bank") && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">פרטי חשבון בנק *</label>
                <textarea value={form.seller_bank_details} onChange={e => set("seller_bank_details", e.target.value)}
                  placeholder="שם בנק, מספר סניף, מספר חשבון, שם החשבון" rows={3}
                  className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#00c85388] transition-all text-right resize-none" />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">מיקום</label>
            <input value={form.location} onChange={e => set("location", e.target.value)}
              placeholder="עיר / אזור"
              className="w-full px-4 py-3.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] transition-all text-right" />
          </div>
        </div>

        {/* Free publishing */}
        <div className="p-4 rounded-2xl" style={{ background: "linear-gradient(135deg, #00c85308, #00e67605)", border: "1px solid #00c85322" }}>
          <p className="text-sm font-semibold text-gray-800 mb-1">✅ פרסום בחינם</p>
          <p className="text-xs text-gray-500">פרסום המכרז והמכירה ללא עלות עבור המוכר</p>
        </div>

        {/* Timer info */}
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-gray-50 border border-gray-100">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
            style={{ background: "linear-gradient(135deg, #6aa3cd, #2d4f68)" }}>
            <span className="text-white text-xs font-bold">24</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800">טיימר 24 שעות</p>
            <p className="text-xs text-gray-500 mt-0.5">המכרז יתחיל מיד עם הפרסום ויסתיים בדיוק 24 שעות לאחר מכן. כל המציעים יוכלו לראות את הטיימר בזמן אמת.</p>
          </div>
        </div>

        <SellerFomoBlock />

        {/* הצהרות הסכמה חובה לפרסום */}
        <div className="space-y-3">
          <label className="flex items-start gap-2.5 text-xs text-gray-500 leading-relaxed cursor-pointer">
            <input type="checkbox" checked={agreedCopyright} onChange={e => setAgreedCopyright(e.target.checked)}
              className="mt-0.5 accent-[#e5893d]" />
            <span>אני מצהיר/ה כי התמונות ותיאור המוצר הינם שלי או שברשותי הזכויות לפרסומם, וכי פרסומם אינו מפר זכויות יוצרים של צד שלישי.</span>
          </label>
          <div className="flex items-start gap-2.5 text-xs text-gray-500 leading-relaxed">
            <input id="agreed-terms" type="checkbox" checked={agreedTerms} onChange={e => setAgreedTerms(e.target.checked)}
              className="mt-0.5 accent-[#e5893d]" />
            <span><label htmlFor="agreed-terms" className="cursor-pointer">קראתי ואני מסכים/ה ל</label>{" "}
              <Link to="/terms?tab=terms" className="underline font-semibold" style={{ color: "#e5893d" }}>תנאי השימוש</Link>
              {" "}ול{" "}
              <Link to="/terms?tab=privacy" className="underline font-semibold" style={{ color: "#e5893d" }}>מדיניות הפרטיות</Link> של bidli.</span>
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl text-sm text-red-600 bg-red-50 border border-red-100" role="alert">{error}</div>
        )}

        {/* CTA ראשי — דביק בתחתית המסך במובייל, רגיל בדסקטופ */}
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-gray-100 p-3 sm:static sm:bg-transparent sm:backdrop-blur-none sm:border-0 sm:p-0">
          <button type="submit" disabled={loading}
            className="w-full text-white text-sm py-3.5 rounded-xl font-bold transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{ background: "linear-gradient(135deg, #e5893d, #3e6b8a)", boxShadow: "0 0 20px #e5893d44" }}>
            {loading ? (
              <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> מפרסם...</>
            ) : (
              <><Upload className="h-4 w-4" /> פרסמו מכרז עכשיו — חינם</>
            )}
          </button>
        </div>
        <p className="text-[11px] text-gray-400 text-center">הפרטים שמילאת נשמרים אוטומטית במכשיר שלך — גם אם תצא מהעמוד</p>
      </form>

      {showLoginModal && (
        <LoginRequiredModal action="publish" onClose={() => setShowLoginModal(false)} />
      )}
    </div>
  );
}