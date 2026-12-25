import { useRef, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Choice } from '@/components/ui/choice';
import { cn } from '@/lib/utils';
import LocalImage from '../../components/LocalImage';
import { resolveApiAssetUrl } from '../../services/api';
import { TRY_ON_POINTS, anchorProblem, placeAnchor, tryOnReady } from './try-on-draft';

const MAX_BYTES = 10 * 1024 * 1024;
const MIN_LONG_EDGE = 800;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Kiểm tra ngay trên máy để admin không phải bấm xong ba điểm mới biết ảnh hỏng. Backend vẫn kiểm tra lại. */
async function checkFile(file) {
  if (file.type !== 'image/png') return 'Ảnh thử áo phải là file PNG.';
  if (file.size > MAX_BYTES) return 'Ảnh vượt quá 10 MB.';
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return 'File ảnh bị hỏng hoặc không đọc được.';
  }
  const { width, height } = bitmap;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 400 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  if (Math.max(width, height) < MIN_LONG_EDGE) return `Cạnh dài của ảnh cần ít nhất ${MIN_LONG_EDGE}px. Ảnh này là ${width} × ${height}px.`;
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let index = 3; index < data.length; index += 4) if (data[index] < 255) return '';
  return 'Ảnh chưa có nền trong suốt. Hãy tách nền áo rồi tải lại.';
}

/** Ảnh áo tách nền và ba điểm neo để khách thử áo. Chỉ có hiệu lực khi lưu sản phẩm. */
export default function TryOnManager({ value, onChange }) {
  const inputRef = useRef(null);
  const [active, setActive] = useState(() => TRY_ON_POINTS.find(({ key }) => !value.anchors[key])?.key || 'leftShoulder');
  const [error, setError] = useState('');
  const { file, imageUrl, anchors, enabled } = value;
  const hasImage = Boolean(file || imageUrl);
  const ready = tryOnReady(value);
  const problem = anchorProblem(anchors);

  async function pickFile(event) {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    const message = await checkFile(picked);
    setError(message);
    if (message) return;
    setActive('leftShoulder');
    onChange({ file: picked, imageUrl: '', anchors: {}, enabled: false });
  }
  function update(next, nextActive = active) {
    const nextValue = { ...value, anchors: next };
    onChange({ ...nextValue, enabled: enabled && tryOnReady(nextValue) });
    setActive(nextActive);
  }
  function handlePick(event) {
    const box = event.currentTarget.getBoundingClientRect();
    // Bấm bằng bàn phím không có tọa độ, nên đặt giữa ảnh rồi chỉnh bằng phím mũi tên.
    const point = event.detail === 0 ? { x: 50, y: 50 } : { x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 };
    const next = placeAnchor(anchors, active, point);
    update(next, TRY_ON_POINTS.find(({ key }) => !next[key])?.key || active);
  }
  function handleMove(event, key) {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const size = event.shiftKey ? 5 : 0.5;
    // Không tự đổi vai khi đang dịch bằng phím, nếu không điểm đang giữ sẽ nhảy sang bên kia.
    update(placeAnchor(anchors, key, { x: anchors[key].x + step[0] * size, y: anchors[key].y + step[1] * size }, { swap: false }), key);
  }

  const picture = { alt: 'Ảnh thử áo', draggable: false, className: 'block max-h-[60dvh] w-auto max-w-full' };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">Không bắt buộc. Ảnh PNG chụp thẳng mặt trước áo, nền trong suốt, cạnh dài từ {MIN_LONG_EDGE}px, tối đa 10 MB.</p>
      {error && <Alert>{error}</Alert>}
      {hasImage && <>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">Chọn điểm rồi bấm lên ảnh</legend>
          <div className="grid grid-cols-3 gap-2">
            {TRY_ON_POINTS.map(({ key, label }, index) => <Choice key={key} name="try-on-point" checked={active === key} onChange={() => setActive(key)} className="min-h-10 items-center justify-center px-2 text-center text-sm">{index + 1}. {label}{anchors[key] ? ' ✓' : ''}</Choice>)}
          </div>
          <p className="text-sm text-muted-foreground">Trái, phải tính theo người mặc: vai trái nằm bên phải ảnh. Bấm nhầm bên thì hai vai tự đổi chỗ. Chỉnh từng chút: chọn chấm tròn rồi dùng phím mũi tên.</p>
        </fieldset>
        <div className="flex justify-center border bg-muted p-3">
          <div className="relative">
            <button type="button" onClick={handlePick} aria-label={'Đặt điểm ' + TRY_ON_POINTS.find(({ key }) => key === active).label.toLowerCase() + ' trên ảnh'} className="block cursor-crosshair">
              {file ? <LocalImage file={file} {...picture} /> : <img src={resolveApiAssetUrl(imageUrl)} {...picture} />}
            </button>
            {TRY_ON_POINTS.map(({ key, label }, index) => anchors[key] && <button key={key} type="button" onFocus={() => setActive(key)} onKeyDown={(event) => handleMove(event, key)} aria-label={`${label}: ngang ${Math.round(anchors[key].x)}%, dọc ${Math.round(anchors[key].y)}%. Dùng phím mũi tên để dịch.`} style={{ left: anchors[key].x + '%', top: anchors[key].y + '%' }} className={cn('absolute flex size-6 -translate-1/2 items-center justify-center rounded-full border-2 border-background bg-foreground text-xs font-semibold text-background', active === key && 'ring-2 ring-foreground')}>{index + 1}</button>)}
          </div>
        </div>
        {problem && <Alert>{problem}</Alert>}
      </>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => inputRef.current?.click()}>{hasImage ? 'Đổi ảnh thử áo' : 'Tải ảnh thử áo'}</Button>
        {hasImage && <Button variant="ghost" onClick={() => { setError(''); onChange({ file: null, imageUrl: '', anchors: {}, enabled: false }); }}>Bỏ ảnh thử áo</Button>}
      </div>
      <input ref={inputRef} type="file" accept="image/png" hidden aria-label="Chọn ảnh thử áo" onChange={pickFile} />
      <Checkbox label="Cho phép thử áo" checked={enabled} disabled={!ready} onChange={(event) => onChange({ ...value, enabled: event.target.checked })} />
      {!ready && <p className="-mt-2 text-sm text-muted-foreground">Cần có ảnh và đủ ba điểm mới bật được.</p>}
    </div>
  );
}
