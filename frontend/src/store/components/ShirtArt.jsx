/** Tên dài thì ngắt làm hai dòng ở khoảng trắng gần giữa nhất. */
function nameLines(name) {
  if (name.length <= 13 || !name.includes(' ')) return [name];
  const spaces = [...name.matchAll(/ /g)].map((match) => match.index);
  const middle = spaces.reduce((best, index) => (Math.abs(index - name.length / 2) < Math.abs(best - name.length / 2) ? index : best));
  return [name.slice(0, middle), name.slice(middle + 1)];
}

/** Áo nhìn từ sau lưng, hiện khi sản phẩm chưa có ảnh: tên đội và số 12 trung tính. Màu xám để không ai hiểu nhầm là màu áo thật. */
export default function ShirtArt({ team = '', className }) {
  const lines = team ? nameLines(team.toUpperCase()) : [];
  const fontSize = Math.min(12, 118 / Math.max(1, ...lines.map((line) => line.length)));
  return (
    <svg viewBox="0 0 200 220" className={className} aria-hidden="true">
      <path fill="var(--border)" d="M76 26c10 9 38 9 48 0l28 10 34 44-27 23-14-14v107H55V89l-14 14L14 80l34-44z" />
      <path fill="none" stroke="var(--background)" strokeWidth="2.5" d="M76 26c10 12 38 12 48 0M55 89V62M145 89V62" />
      {lines.map((line, index) => <text key={line} x="100" y={(lines.length > 1 ? 63 : 71) + index * 14} textAnchor="middle" fontSize={fontSize} fontWeight="600" letterSpacing="0.4" fill="var(--muted-foreground)">{line}</text>)}
      <text x="100" y="146" textAnchor="middle" fontSize="68" fontWeight="600" letterSpacing="-3" fill="var(--background)">12</text>
    </svg>
  );
}
