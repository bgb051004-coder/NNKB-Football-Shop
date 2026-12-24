/** Áo số 12 nhìn từ sau lưng, hiện khi sản phẩm chưa có ảnh. Màu trung tính để không ai hiểu nhầm là màu áo thật. */
export default function ShirtArt({ className }) {
  return (
    <svg viewBox="0 0 200 220" className={className} aria-hidden="true">
      <path fill="var(--border)" d="M76 26c10 9 38 9 48 0l28 10 34 44-27 23-14-14v107H55V89l-14 14L14 80l34-44z" />
      <path fill="none" stroke="var(--background)" strokeWidth="2.5" d="M76 26c10 12 38 12 48 0M55 89V62M145 89V62" />
      <text x="100" y="142" textAnchor="middle" fontSize="68" fontWeight="600" letterSpacing="-3" fill="var(--background)">12</text>
    </svg>
  );
}
