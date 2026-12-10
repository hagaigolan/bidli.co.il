/** הבהרת מחירים חוזרת בעמודי הערכה — מחירי סגירה אמיתיים בלבד, בלי התחייבות. */
export default function GeoPriceNote({ text }) {
  return (
    <div className="mt-10 rounded-2xl border p-5" style={{ borderColor: "#3e6b8a33", background: "#3e6b8a08" }}>
      <p className="mb-2 text-xs font-black" style={{ color: "#3e6b8a" }}>על המחירים בעמוד הזה</p>
      <p className="text-sm leading-7 text-gray-700">{text}</p>
    </div>
  );
}