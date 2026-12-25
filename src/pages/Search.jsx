import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Search as SearchIcon, ArrowRight, MapPin, Tag, Clock, Camera, X } from "lucide-react";
import LiveCardStats from "@/components/LiveCardStats";
import { visualSearch } from "@/functions/visualSearch";
import { addRecentSearch, getRecentSearches } from "@/lib/searchHistory";
import { searchProducts } from "@/lib/smartSearch";
import { setPageMeta } from "@/lib/seo";
import SellerTypeBadge from "@/components/SellerTypeBadge";
import { isLiveAuction } from "@/lib/countdown";

function useCountdown(endsAt) {
  const calcLeft = () => {
    const diff = new Date(endsAt) - Date.now();
    if (diff <= 0) return null;
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return { h, m, s, total: diff };
  };
  const [left, setLeft] = useState(calcLeft);
  useEffect(() => {
    const t = setInterval(() => setLeft(calcLeft()), 1000);
    return () => clearInterval(t);
  }, [endsAt]);
  return left;
}

function CountdownBadge({ endsAt }) {
  const left = useCountdown(endsAt);
  if (!left) return <span className="text-xs font-bold text-gray-400">הסתיים</span>;
  const urgent = left.total < 3600000;
  return (
    <span className="font-mono font-bold text-xs" style={{ color: urgent ? "#e5893d" : "#2d4f68" }}>
      {String(left.h).padStart(2,"0")}:{String(left.m).padStart(2,"0")}:{String(left.s).padStart(2,"0")}
    </span>
  );
}

function ResultCard({ product }) {
  const ended = new Date(product.ends_at) < new Date();
  const isLive = isLiveAuction(product);
  return (
    <Link to={`/auction/${product.id}`} className="block bg-white border border-gray-100 rounded-2xl overflow-hidden group hover:shadow-md transition-all duration-300 card-neon"
      style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-50">
        {product.image_url
          ? <img src={product.image_url} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          : <div className="w-full h-full flex items-center justify-center text-4xl bg-gradient-to-br from-gray-50 to-gray-100">🏺</div>}
        <div className="absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1"
          style={{ background: ended ? "#f3f4f6" : "linear-gradient(135deg,#e5893d,#3e6b8a)", color: ended ? "#6b7280" : "white" }}>
          <Clock className="h-3 w-3" />
          {ended ? "הסתיים" : <CountdownBadge endsAt={product.ends_at} />}
        </div>
      </div>
      <div className="p-3" dir="rtl">
        <h3 className="font-bold text-gray-900 text-xs mb-1 line-clamp-1">{product.title}</h3>
        <SellerTypeBadge sellerType={product.seller_type} className="mb-1" />
        {product.category && (
          <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
            <Tag className="h-3 w-3" /><span>{product.category}</span>
          </div>
        )}
        {product.location && (
          <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
            <MapPin className="h-3 w-3" /><span>{product.location}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400">{isLive ? "מחיר נוכחי" : "מחיר אחרון"}</p>
            <p className="font-black text-base text-gray-900">₪{(product.current_price || product.starting_price || 0).toLocaleString()}</p>
          </div>
          <span className="text-xs text-gray-400">{product.bid_count || 0} הצעות</span>
        </div>
        <LiveCardStats product={product} />
      </div>
    </Link>
  );
}

export default function Search() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQ = searchParams.get("q") || "";
  const [q, setQ] = useState(initialQ);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSuggest, setShowSuggest] = useState(false);
  // חיפוש לפי תמונה — העלאת תמונה וזיהוי פריטים דומים בקטלוג
  const [visual, setVisual] = useState(null);
  const [visualLoading, setVisualLoading] = useState(false);
  const [visualError, setVisualError] = useState("");
  const visualInputRef = useRef(null);
  const [recentSearches, setRecentSearches] = useState(() => getRecentSearches());

  // עמוד תוצאות חיפוש — לא לאינדוקס, כדי שמנועי חיפוש לא יסרקו עמודים ריקים או כפולים
  useEffect(() => {
    setPageMeta({
      title: "חיפוש מכרזים | bidli",
      description: "חיפוש מכרזים פעילים לפי מילה חופשית, קטגוריה, מחיר ומיקום — כולל חיפוש לפי תמונה.",
      noindex: true,
    });
  }, []);

  const saveRecent = (term) => {
    setRecentSearches(addRecentSearch(term));
  };

  // כל חיפוש שהתבצע בפועל (מכותרת האתר, מדף הבית או מדף זה) נרשם להיסטוריה האישית
  const qParam = searchParams.get("q") || "";
  useEffect(() => {
    if (qParam) setRecentSearches(addRecentSearch(qParam));
  }, [qParam]);

  // Fetch all products once
  useEffect(() => {
    base44.entities.Product.list("-created_date", 100)
      .then(setAllProducts)
      .catch(() => setAllProducts([]))
      .finally(() => setLoading(false));
  }, []);

  // Build a unique word index from searchable fields
  const wordIndex = useMemo(() => {
    const words = new Set();
    allProducts.forEach((p) => {
      [p.title, p.description, p.category, p.location, p.seller_name, p.condition]
        .filter(Boolean)
        .forEach((field) => {
          field.split(/\s+/).forEach((w) => {
            const clean = w.replace(/[(),.״""']/g, "").trim();
            if (clean.length >= 2) words.add(clean);
          });
        });
    });
    return [...words].sort((a, b) => a.localeCompare(b, "he"));
  }, [allProducts]);

  // Suggestions matching the current term (from the 2nd letter)
  const suggestions = (() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    return wordIndex.filter((w) => w.toLowerCase().includes(term)).slice(0, 8);
  })();

  // מכרזים תואמים — תצוגה מקדימה עם תמונה ומחיר בתוך תיבת ההצעות
  const productMatches = (() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    return allProducts.filter((p) => (p.title || "").toLowerCase().includes(term)).slice(0, 3);
  })();

  // סינון חי לפי מילות מפתח — מתחיל מהתו השני, עם דירוג רלוונטיות
  const results = (() => {
    const term = q.trim();
    if (!term || term.length < 2) return allProducts;
    return searchProducts(allProducts, term);
  })();

  const submit = (e) => {
    e.preventDefault();
    setShowSuggest(false);
    const term = q.trim();
    if (term) saveRecent(term);
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  };

  const pickSuggestion = (word) => {
    setQ(word);
    setShowSuggest(false);
  };

  // חיפוש לפי תמונה — העלאה, זיהוי הפריט והצגת מכרזים דומים
  const handleVisualUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { setVisualError("אפשר להעלות תמונת מוצר בלבד"); return; }
    setVisualLoading(true);
    setVisualError("");
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      const res = await visualSearch({ image_url: file_url });
      const data = res?.data || {};
      if (data.error) throw new Error(data.error);
      setVisual({ items: data.items || [], analysis: data.analysis || {} });
    } catch (err) {
      setVisualError(err?.response?.data?.error || err?.message || "החיפוש לפי תמונה נכשל, נסו שוב");
    } finally {
      setVisualLoading(false);
    }
  };

  const active = results.filter((p) => p.status !== "cancelled" && new Date(p.ends_at) > new Date());
  const ended = results.filter((p) => new Date(p.ends_at) <= new Date());

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      {/* Header */}
      <div className="border-b border-gray-100 py-8 px-4" style={{ background: "linear-gradient(135deg, #e5893d08, #ffffff)" }}>
        <div className="max-w-6xl mx-auto">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-600 mb-4">
            <ArrowRight className="h-4 w-4 rotate-180" /> חזרה
          </button>
          <h1 className="text-2xl font-black text-gray-900 mb-3">חיפוש מכרזים</h1>
          <form onSubmit={submit} className="max-w-lg relative">
            <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              autoFocus
              value={q}
              onChange={(e) => { setQ(e.target.value); setShowSuggest(true); }}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 150)}
              placeholder="למשל: גיטרה אקוסטית עד 3000 במרכז"
              className="w-full pr-10 pl-4 py-3 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#e5893d88] focus:ring-2 focus:ring-[#e5893d22] transition-all text-right"
            />
            {showSuggest && (suggestions.length > 0 || productMatches.length > 0 || (q.trim().length < 2 && recentSearches.length > 0)) && (
              <div className="absolute z-30 top-full right-0 left-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden" dir="rtl">
                {q.trim().length < 2 && recentSearches.length > 0 && (
                  <div className="py-1">
                    <p className="px-4 py-1.5 text-xs font-bold text-gray-400">חיפושים אחרונים</p>
                    {recentSearches.map((term) => (
                      <button key={term} type="button"
                        onMouseDown={(e) => { e.preventDefault(); setQ(term); }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-right hover:bg-[#e5893d0a] transition-colors">
                        <Clock className="h-3.5 w-3.5 text-gray-300" />
                        <span className="text-gray-700">{term}</span>
                      </button>
                    ))}
                  </div>
                )}
                {suggestions.map((word) => {
                  const idx = word.toLowerCase().indexOf(q.trim().toLowerCase());
                  return (
                    <button
                      key={word}
                      type="button"
                      onMouseDown={(e) => { e.preventDefault(); pickSuggestion(word); }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-right hover:bg-[#e5893d0a] transition-colors border-b border-gray-50 last:border-0"
                    >
                      <SearchIcon className="h-3.5 w-3.5 text-gray-300" />
                      <span className="text-gray-700">
                        {idx >= 0 ? (
                          <>
                            {word.slice(0, idx)}
                            <span className="font-bold" style={{ color: "#e5893d" }}>{word.slice(idx, idx + q.trim().length)}</span>
                            {word.slice(idx + q.trim().length)}
                          </>
                        ) : word}
                      </span>
                    </button>
                  );
                })}
                {productMatches.length > 0 && (
                  <div className="py-1 border-t border-gray-100">
                    <p className="px-4 py-1.5 text-xs font-bold text-gray-400">מכרזים תואמים</p>
                    {productMatches.map((p) => (
                      <Link key={p.id} to={`/auction/${p.id}`} onClick={() => setShowSuggest(false)}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-[#e5893d0a] transition-colors">
                        {p.image_url
                          ? <img src={p.image_url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                          : <span className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">🏺</span>}
                        <span className="flex-1 min-w-0 text-xs font-semibold text-gray-700 truncate">{p.title}</span>
                        <span className="text-xs font-black" style={{ color: "#e5893d" }}>₪{(p.current_price || p.starting_price || 0).toLocaleString()}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </form>

          {/* חיפוש לפי תמונה */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => visualInputRef.current?.click()}
              disabled={visualLoading}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border transition-all hover:scale-[1.02] disabled:opacity-60"
              style={{ borderColor: "#2d4f6844", color: "#2d4f68", background: "#2d4f6808" }}
            >
              {visualLoading
                ? <span className="w-3.5 h-3.5 border-2 border-[#2d4f6844] border-t-[#2d4f68] rounded-full animate-spin" />
                : <Camera className="h-3.5 w-3.5" aria-hidden="true" />}
              {visualLoading ? "מנתח את התמונה..." : "חיפוש לפי תמונה"}
            </button>
            <span className="text-xs text-gray-400">העלו תמונה של פריט — נמצא לכם מכרזים דומים</span>
            <input ref={visualInputRef} type="file" accept="image/*" className="hidden" onChange={handleVisualUpload} />
          </div>
          {visualError && <p className="text-xs text-red-500 mt-2" role="alert">{visualError}</p>}

          {!loading && q.trim().length >= 2 && (
            <p className="text-sm text-gray-400 mt-3">
              {results.length} תוצאות עבור «{q.trim()}»
            </p>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {visual && (
          <section className="mb-10">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                  <Camera className="h-4 w-4" style={{ color: "#2d4f68" }} aria-hidden="true" />
                  פריטים דומים לתמונה שהעלית ({visual.items.length})
                </h2>
                {(visual.analysis?.item_type || visual.analysis?.category) && (
                  <p className="text-xs text-gray-400 mt-1">
                    זוהה: {[visual.analysis.item_type, visual.analysis.category].filter(Boolean).join(" · ")}
                    {visual.analysis.keywords?.length > 0 && ` — ${visual.analysis.keywords.slice(0, 4).join(", ")}`}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => setVisual(null)} aria-label="סגור תוצאות חיפוש לפי תמונה"
                className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-gray-50 flex-shrink-0">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {visual.items.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {visual.items.map((p) => <ResultCard key={p.id} product={p} />)}
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5 text-center">
                <p className="text-sm font-semibold text-gray-700 mb-1">לא מצאנו פריט דומה בקטלוג כרגע</p>
                <p className="text-xs text-gray-500 mb-3">אפשר לנסות תמונה נוספת, או לעלעל במכרזים הפעילים</p>
                <Link to="/auctions" className="inline-block text-white text-xs font-bold px-4 py-2 rounded-xl"
                  style={{ background: "linear-gradient(135deg, #e5893d, #3e6b8a)" }}>לכל המכרזים</Link>
              </div>
            )}
          </section>
        )}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-gray-100 border-t-[#e5893d] rounded-full animate-spin" />
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🔍</p>
            <h2 className="text-lg font-bold text-gray-700 mb-2">לא נמצאו תוצאות</h2>
            <p className="text-sm text-gray-400 mb-6">נסה מילות חיפוש אחרות או דפדף בכל המכרזים</p>
            <Link to="/auctions" className="text-white text-sm px-6 py-2.5 rounded-xl font-bold inline-block"
              style={{ background: "linear-gradient(135deg, #e5893d, #3e6b8a)" }}>
              לכל המכרזים
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {active.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  מכרזים פעילים ({active.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {active.map((p) => <ResultCard key={p.id} product={p} />)}
                </div>
              </div>
            )}
            {ended.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-700 mb-4">מכרזים שהסתיימו ({ended.length})</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 opacity-80">
                  {ended.map((p) => <ResultCard key={p.id} product={p} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}