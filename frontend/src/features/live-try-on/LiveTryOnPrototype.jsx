import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import Jersey3DPreview from './Jersey3DPreview';
import './LiveTryOnPrototype.css';

export default function LiveTryOnPrototype() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraOverlayRef = useRef(null);
  const poseRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const animationRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const [cameraStatus, setCameraStatus] = useState('idle');
  const [poseStatus, setPoseStatus] = useState('idle');
  const [poseError, setPoseError] = useState('');
  const [error, setError] = useState('');
  const [detected, setDetected] = useState(false);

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
    cancelAnimationFrame(animationRef.current);
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setDetected(false);
    poseRef.current = null;
    setPoseStatus('idle');
    setPoseError('');
    setCameraStatus('idle');
  }

  useEffect(() => {
    if (cameraStatus !== 'ready') return undefined;

    let active = true;
    let landmarker;

    async function initializePose() {
      try {
        setPoseStatus('loading');
        setPoseError('');
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm'
        );
        const poseOptions = {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        };

        try {
          landmarker = await PoseLandmarker.createFromOptions(vision, {
            ...poseOptions,
            baseOptions: { ...poseOptions.baseOptions, delegate: 'GPU' },
          });
        } catch {
          landmarker = await PoseLandmarker.createFromOptions(vision, {
            ...poseOptions,
            baseOptions: { ...poseOptions.baseOptions, delegate: 'CPU' },
          });
        }

        if (!active) {
          landmarker.close();
          return;
        }

        landmarkerRef.current = landmarker;
        setPoseStatus('tracking');

        const detectFrame = () => {
          if (!active) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;

          if (video && canvas && video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = video.currentTime;
            const width = video.videoWidth;
            const height = video.videoHeight;
            if (canvas.width !== width || canvas.height !== height) {
              canvas.width = width;
              canvas.height = height;
            }

            const result = landmarker.detectForVideo(video, performance.now());
            const landmarks = result.landmarks?.[0];
            const context = canvas.getContext('2d');
            context.clearRect(0, 0, width, height);

            if (landmarks) {
              poseRef.current = { landmarks, width, height };
              context.lineWidth = Math.max(3, width * 0.003);
              context.strokeStyle = '#35e0a1';
              context.fillStyle = '#ffffff';
              const connections = [
                [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
                [11, 23], [12, 24], [23, 24],
              ];

              connections.forEach(([start, end]) => {
                const a = landmarks[start];
                const b = landmarks[end];
                if (a.visibility > 0.35 && b.visibility > 0.35) {
                  context.beginPath();
                  context.moveTo(a.x * width, a.y * height);
                  context.lineTo(b.x * width, b.y * height);
                  context.stroke();
                }
              });

              [11, 12, 13, 14, 15, 16, 23, 24].forEach((index) => {
                const point = landmarks[index];
                if (point.visibility > 0.35) {
                  context.beginPath();
                  context.arc(point.x * width, point.y * height, Math.max(5, width * 0.006), 0, Math.PI * 2);
                  context.fill();
                }
              });
              setDetected(true);
            } else {
              poseRef.current = null;
              setDetected(false);
            }
          }

          animationRef.current = requestAnimationFrame(detectFrame);
        };

        detectFrame();
      } catch (err) {
        if (!active) return;
        setPoseStatus('error');
        setPoseError(`Không thể khởi tạo nhận diện cơ thể: ${err.message}`);
      }
    }

    initializePose();

    return () => {
      active = false;
      cancelAnimationFrame(animationRef.current);
      landmarker?.close();
      if (landmarkerRef.current === landmarker) landmarkerRef.current = null;
    };
  }, [cameraStatus]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    cancelAnimationFrame(animationRef.current);
    landmarkerRef.current?.close();
  }, []);

  return (
    <main className="live-try-on">
      <header className="try-on-header">
        <div>
          <p className="try-on-eyebrow">12SPORT / EXPERIMENTAL</p>
          <h1>Live 3D Try-On</h1>
          <p>Thử nghiệm camera và nhận diện tư thế thân trên bằng MediaPipe Pose.</p>
        </div>
        <span className="try-on-status">
          {cameraStatus === 'ready' ? 'Camera đang hoạt động' : 'Camera chưa hoạt động'}
        </span>
      </header>

      <section className="try-on-workspace">
        <div className="try-on-camera">
          <video ref={videoRef} autoPlay muted playsInline />
          <canvas ref={canvasRef} className="try-on-pose-canvas" />
          <div ref={cameraOverlayRef} className="try-on-jersey-overlay" aria-label="Áo 3D bám theo cơ thể" />
          {cameraStatus !== 'ready' && (
            <div className="try-on-camera-placeholder">
              <span>CAMERA PREVIEW</span>
              <p>Đặt camera ở góc nhìn nửa thân trên</p>
            </div>
          )}
          {error && <div className="try-on-error" role="alert">{error}</div>}
          {poseError && <div className="try-on-error" role="alert">{poseError}</div>}
        </div>

        <aside className="try-on-controls">
          <h2>Điều khiển</h2>
          <p>Bước 1: Camera và khung hình cơ thể.</p>
          <button type="button" onClick={startCamera} disabled={cameraStatus === 'loading' || cameraStatus === 'ready'}>
            {cameraStatus === 'loading' ? 'Đang mở camera...' : 'Bật camera'}
          </button>
          <button type="button" className="try-on-stop" onClick={stopCamera} disabled={cameraStatus !== 'ready'}>
            Tắt camera
          </button>
          <div className="try-on-next">
            <strong>Nhận diện cơ thể</strong>
            <p>
              {poseStatus === 'loading' && 'Đang tải mô hình nhận diện...'}
              {poseStatus === 'tracking' && (detected ? 'Đã nhận diện vai, tay và hông.' : 'Đang tìm cơ thể trong khung hình...')}
              {poseStatus === 'error' && 'Không thể chạy nhận diện. Kiểm tra kết nối mạng và tải lại trang.'}
              {poseStatus === 'idle' && 'Bật camera để bắt đầu nhận diện tư thế.'}
            </p>
          </div>
          <div className="try-on-next">
            <strong>Bước tiếp theo</strong>
            <p>Áo 3D sẽ bám theo vai, hông và tư thế đang được camera nhận diện.</p>
          </div>
          <Jersey3DPreview poseRef={poseRef} overlayHostRef={cameraOverlayRef} />
        </aside>
      </section>
    </main>
  );
}
