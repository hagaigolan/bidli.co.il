// תג "עוסק" לכרטיסי מכרזים — מוצג רק כשסוג המוכר של המכרז עצמו הוא dealer
export default function SellerTypeBadge({ sellerType, className = "" }) {
  if (sellerType !== "dealer") return null;
  return (
    <span dir="rtl"
      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none align-middle ${className}`}
      style={{ background: "#3e6b8a", color: "#ffffff" }}>
      עוסק
    </span>
  );
}