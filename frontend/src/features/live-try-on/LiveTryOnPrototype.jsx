import { useEffect, useRef, useState } from 'react';
import './LiveTryOnPrototype.css';

export default function LiveTryOnPrototype() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraStatus, setCameraStatus] = useState('idle');
  const [error, setError] = useState('');

  async function startCamera() {
    setError('');

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Trình duyệt không hỗ trợ camera hoặc trang chưa chạy trên localhost/HTTPS.');
      setCameraStatus('error');
      return;
    }

    try {
      setCameraStatus('loading');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStatus('ready');
    } catch (err) {
      setCameraStatus('error');
      setError(
        err.name === 'NotAllowedError'
          ? 'Bạn chưa cấp quyền sử dụng camera.'
          : err.name === 'NotFoundError'
            ? 'Không tìm thấy camera.'
            : `Không thể mở camera: ${err.message}`
      );
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraStatus('idle');
  }

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  return (
    <main className="live-try-on">
      <header className="try-on-header">
        <div>
          <p className="try-on-eyebrow">12SPORT / EXPERIMENTAL</p>
          <h1>Live 3D Try-On</h1>
          <p>Thử nghiệm camera trước khi tích hợp nhận diện cơ thể và hiển thị áo 3D.</p>
        </div>
        <span className="try-on-status">
          {cameraStatus === 'ready' ? 'Camera đang hoạt động' : 'Camera chưa hoạt động'}
        </span>
      </header>

      <section className="try-on-workspace">
        <div className="try-on-camera">
          <video ref={videoRef} autoPlay muted playsInline />
          {cameraStatus !== 'ready' && (
            <div className="try-on-camera-placeholder">
              <span>CAMERA PREVIEW</span>
              <p>Đặt camera ở góc nhìn nửa thân trên</p>
            </div>
          )}
          {error && <div className="try-on-error" role="alert">{error}</div>}
        </div>

        <aside className="try-on-controls">
          <h2>Điều khiển</h2>
          <p>Bước 1: Kiểm tra quyền truy cập camera và khung hình cơ thể.</p>
          <button type="button" onClick={startCamera} disabled={cameraStatus === 'loading' || cameraStatus === 'ready'}>
            {cameraStatus === 'loading' ? 'Đang mở camera...' : 'Bật camera'}
          </button>
          <button type="button" className="try-on-stop" onClick={stopCamera} disabled={cameraStatus !== 'ready'}>
            Tắt camera
          </button>
          <div className="try-on-next">
            <strong>Bước tiếp theo</strong>
            <p>Tích hợp MediaPipe Pose để nhận diện vai, hông và tư thế thân trên.</p>
          </div>
        </aside>
      </section>
    </main>
  );
}
