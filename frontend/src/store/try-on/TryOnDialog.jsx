import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { CameraIcon, ImageUpIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useLoad } from '../../hooks/use-load';
import { listPublicProducts, resolveApiAssetUrl } from '../../services/api';
import { releasePose } from './pose';
import { startTryOn } from './session';

const PRIVACY_NOTICE = 'Ảnh của bạn chỉ dùng để thử áo trên trình duyệt này. Chúng tôi không tải ảnh lên máy chủ, không lưu và không chia sẻ. Khi bạn rời trang hoặc tắt camera, ảnh sẽ bị xóa.';
const STATUS = {
  starting: 'Đang chuẩn bị, lần đầu có thể mất vài giây…',
  searching: 'Chưa thấy bạn. Hãy đứng lùi lại để thấy rõ hai vai và hông.',
  ready: '',
  'shirt-failed': 'Không tải được ảnh áo này. Hãy chọn áo khác.',
};
/** Những lỗi phải quay lại bước chọn cách thử. */
const PROBLEMS = {
  'camera-denied': 'Bạn chưa cho phép dùng camera. Hãy cấp quyền trong trình duyệt rồi thử lại, hoặc tải ảnh toàn thân.',
  'camera-missing': 'Không tìm thấy camera trên thiết bị này. Hãy tải ảnh toàn thân.',
  'camera-busy': 'Không mở được camera, có thể ứng dụng khác đang dùng. Hãy thử lại hoặc tải ảnh toàn thân.',
  'camera-unsupported': 'Trình duyệt không cho mở camera ở trang này. Hãy tải ảnh toàn thân.',
  'photo-unreadable': 'Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG khác.',
  'photo-no-person': 'Không thấy rõ hai vai trong ảnh. Hãy thử ảnh toàn thân, đứng thẳng, nhìn về phía trước.',
  'pose-failed': 'Không nhận diện được dáng người. Hãy thử lại hoặc tải ảnh toàn thân khác.',
};

function Stage({ source, shirt, onStatus }) {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const sessionRef = useRef(null);
  const report = useEffectEvent(onStatus);

  useEffect(() => {
    const session = startTryOn({ canvas: canvasRef.current, video: videoRef.current, source, onStatus: (status) => report(status) });
    sessionRef.current = session;
    const leave = () => { session.stop(); report('left'); };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); session.stop(); sessionRef.current = null; };
  }, [source]);
  useEffect(() => { sessionRef.current?.setShirt(shirt); }, [source, shirt]);

  return <>
    <canvas ref={canvasRef} width={0} height={0} role="img" aria-label="Hình của bạn đang mặc thử áo" className="block max-h-full max-w-full" />
    <video ref={videoRef} muted playsInline aria-hidden="true" className="pointer-events-none absolute size-px opacity-0" />
  </>;
}

const toShirt = (product) => ({ id: product.id, name: product.name, imageUrl: resolveApiAssetUrl(product.tryOn.imageUrl), anchors: product.tryOn.anchors });

/** Cửa sổ thử áo. Đóng cửa sổ là tắt camera và xóa mọi hình của khách. */
export default function TryOnDialog({ product, onClose }) {
  const [agreed, setAgreed] = useState(false);
  const [source, setSource] = useState(null);
  const [status, setStatus] = useState('');
  const [current] = useState(() => toShirt(product));
  const [shirt, setShirt] = useState(current);
  const fileRef = useRef(null);
  const { data } = useLoad(product.shirtType, (signal) => listPublicProducts({ tryOn: true, shirtType: product.shirtType, limit: 20, page: 1 }, { signal }));
  const shirts = [current, ...(data?.items || []).filter((item) => item.tryOn && item.id !== product.id).map(toShirt)];

  useEffect(() => releasePose, []);

  function handleStatus(next) {
    if (next === 'left') { setSource(null); setStatus(''); return; }
    if (PROBLEMS[next]) setSource(null);
    setStatus(next);
  }
  function start(next) { setStatus('starting'); setSource(next); }
  function pickPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) start({ type: 'photo', file });
  }

  const footer = !agreed ? <>
    <Button variant="outline" onClick={onClose}>Không, cảm ơn</Button>
    <Button onClick={() => setAgreed(true)}>Đồng ý</Button>
  </> : source ? <>
    <Button variant="outline" onClick={() => { setSource(null); setStatus(''); }}>{source.type === 'camera' ? 'Tắt camera' : 'Xóa ảnh'}</Button>
    <Button onClick={onClose}>Đóng</Button>
  </> : undefined;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent size="lg" title="Thử áo trên bạn" footer={footer} className="max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:translate-0 max-sm:rounded-none">
        {!agreed ? <p className="max-w-[65ch]">{PRIVACY_NOTICE}</p> : (
          <div className="flex h-full flex-col gap-4">
            {source ? <>
              <div className="relative flex min-h-48 flex-1 items-center justify-center overflow-hidden bg-muted sm:h-[44dvh] sm:flex-none"><Stage source={source} shirt={shirt} onStatus={handleStatus} /></div>
              <p role="status" className="min-h-5 text-sm text-muted-foreground">{STATUS[status]}</p>
            </> : <>
              {PROBLEMS[status] && <Alert>{PROBLEMS[status]}</Alert>}
              <p>Đứng thẳng, nhìn về phía trước, thấy rõ hai vai và hông.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Button size="lg" onClick={() => start({ type: 'camera' })}><CameraIcon aria-hidden="true" />{PROBLEMS[status] && status.startsWith('camera') ? 'Thử lại camera' : 'Bật camera'}</Button>
                <Button size="lg" variant="outline" onClick={() => fileRef.current?.click()}><ImageUpIcon aria-hidden="true" />Tải ảnh toàn thân</Button>
              </div>
            </>}
            {shirts.length > 1 && <fieldset className="min-w-0 shrink-0">
              <legend className="mb-2 text-sm font-semibold">Chọn áo khác</legend>
              <div className="flex gap-2 overflow-x-auto p-0.5 pb-2">
                {shirts.map((item) => <Choice key={item.id} name="try-on-shirt" checked={shirt.id === item.id} onChange={() => { setShirt(item); if (status === 'shirt-failed') setStatus('ready'); }} className="w-24 shrink-0 flex-col gap-1 p-2 text-xs"><img src={item.imageUrl} alt="" className="h-16 w-full object-contain" /><span className="line-clamp-2">{item.name}</span></Choice>)}
              </div>
            </fieldset>}
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Chọn ảnh toàn thân" onChange={pickPhoto} />
      </DialogContent>
    </Dialog>
  );
}
