// סינון מילים פוגעניות בצד הלקוח — רשימה זהה לזו שבשרת (base44/shared/contentSafety.ts).
// מוגן פעמיים: הצד השרת אוכף סופית, הצד הלקוח מספק משוב מיידי למשתמש.

const PROFANITY_WORDS = [
  "זין", "זיין", "זיינת", "כוס אמך", "כוסאמך", "כוס אחותך", "כוסאחותך",
  "זונה", "זונות", "בן זונה", "בןזונה", "בת זונה", "מזדיין", "פוצי",
  "חרא", "פאקינג", "שרמוטה", "טיפש", "אידיוט", "מניאק", "פרא אדם",
  "fuck", "fck", "fuk", "shit", "bitch", "asshole", "cunt", "whore",
  "slut", "dick", "nigg", "wtf",
];

function normalizeText(s) {
  return String(s)
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, "")
    .replace(/[ךכ]/g, "כ").replace(/[םמ]/g, "מ")
    .replace(/[ןנ]/g, "נ").replace(/[ףפ]/g, "פ").replace(/[ץצ]/g, "צ");
}

// פיצול למילים (Unicode-aware) — התאמה לפי מילה שלמה בלבד, לא לפי תת-מחרוזת
const WORD_SPLIT_RE = /[^\p{L}\p{N}]+/u;
function toWords(s) {
  return normalizeText(s).split(WORD_SPLIT_RE).filter(Boolean);
}

// מילה בודדת נחסמת אם היא זהה למילה האסורה, או זהה לה עם prefix ה / ו / וה
function wordMatches(word, banned) {
  return word === banned
    || word === "ה" + banned
    || word === "ו" + banned
    || word === "וה" + banned;
}

export function containsProfanity(text) {
  if (!text) return false;
  const words = toWords(text);
  if (!words.length) return false;
  for (const w of PROFANITY_WORDS) {
    const banned = toWords(w);
    if (!banned.length) continue;
    if (banned.length === 1) {
      if (words.some((word) => wordMatches(word, banned[0]))) return true;
      continue;
    }
    // ביטוי בן כמה מילים — נחסם רק כרצף מילים שלם
    for (let i = 0; i + banned.length <= words.length; i++) {
      let matched = true;
      for (let j = 0; j < banned.length; j++) {
        if (words[i + j] !== banned[j]) { matched = false; break; }
      }
      if (matched) return true;
    }
  }
  return false;
}