import { readBody, smoothBody } from '../../utils/try-on-geometry';
import { loadPose } from './pose';
import { createShirtRenderer, prepareShirt } from './render';

const MAX_EDGE = 1280;
/** Mất dấu người vài khung hình thì vẫn giữ áo, để áo không chớp tắt. */
const KEEP_FRAMES = 6;
const CAMERA_PROBLEMS = { NotAllowedError: 'camera-denied', SecurityError: 'camera-denied', NotFoundError: 'camera-missing', OverconstrainedError: 'camera-missing' };

function loadImage(url, shared = false) {
  const image = new Image();
  // Ảnh áo nằm ở máy chủ API: cần crossOrigin mới đọc được điểm ảnh để tìm tay áo.
  if (shared) image.crossOrigin = 'anonymous';
  image.src = url;
  return image.decode().then(() => image);
}

/**
 * Một lần thử áo, từ camera hoặc từ một ảnh. Hình của khách chỉ nằm trong canvas, video và ảnh ở đây:
 * không gửi đi, không lưu lại, và stop() xóa hết.
 * onStatus nhận: starting, searching, ready, hoặc mã lỗi.
 */
export function startTryOn({ canvas, video, source, onStatus }) {
  const context = canvas.getContext('2d');
  const renderer = createShirtRenderer();
  let stopped = false;
  let stream = null;
  let photo = null;
  let photoUrl = '';
  let frame = 0;
  let body = null;
  let missed = 0;
  let shirt = null;
  let lastStatus = '';
  let shirtRequest = null;

  function report(status) {
    if (stopped || status === lastStatus) return;
    lastStatus = status;
    onStatus(status);
  }
  function fitCanvas(width, height) {
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    const size = [Math.round(width * scale), Math.round(height * scale)];
    if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size;
  }
  function draw(picture, mirrored) {
    context.setTransform(mirrored ? -1 : 1, 0, 0, 1, mirrored ? canvas.width : 0, 0);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    context.resetTransform();
  }
  function drawShirt(picture, mirrored) {
    if (shirt && body) renderer.draw({ canvas, context, picture, mirrored, shirt, body });
  }
  function drawPhoto() {
    if (!photo) return;
    draw(photo, false);
    drawShirt(photo, false);
  }

  async function runPhoto() {
    photoUrl = URL.createObjectURL(source.file);
    let image;
    try {
      image = await loadImage(photoUrl);
    } catch {
      report('photo-unreadable');
      return;
    }
    if (stopped) return;
    photo = image;
    fitCanvas(photo.naturalWidth, photo.naturalHeight);
    draw(photo, false);
    const pose = await loadPose();
    if (stopped) return;
    await pose.setOptions({ runningMode: 'IMAGE' });
    if (stopped) return;
    // Nhận diện trên một canvas riêng để áo đã vẽ không lẫn vào hình người.
    const input = document.createElement('canvas');
    [input.width, input.height] = [canvas.width, canvas.height];
    input.getContext('2d').drawImage(photo, 0, 0, input.width, input.height);
    body = readBody(pose.detect(input).landmarks[0], canvas);
    [input.width, input.height] = [0, 0];
    if (!body) { report('photo-no-person'); return; }
    drawPhoto();
    report('ready');
  }

  async function runCamera() {
    if (!navigator.mediaDevices?.getUserMedia) { report('camera-unsupported'); return; }
    let opened;
    try {
      opened = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } });
    } catch (error) {
      report(CAMERA_PROBLEMS[error?.name] || 'camera-busy');
      return;
    }
    // Khách đóng cửa sổ trong lúc trình duyệt đang hỏi quyền: tắt camera ngay.
    if (stopped) { opened.getTracks().forEach((track) => track.stop()); return; }
    stream = opened;
    stream.getVideoTracks()[0].addEventListener('ended', () => report('camera-busy'));
    video.srcObject = stream;
    await video.play();
    const pose = await loadPose();
    if (stopped) return;
    await pose.setOptions({ runningMode: 'VIDEO' });
    if (stopped) return;
    report('searching');
    let lastTime = -1;
    const tick = () => {
      if (stopped) return;
      frame = requestAnimationFrame(tick);
      if (!video.videoWidth || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      try {
        fitCanvas(video.videoWidth, video.videoHeight);
        const found = readBody(pose.detectForVideo(video, performance.now()).landmarks[0], canvas, true);
        missed = found ? 0 : missed + 1;
        if (found) body = smoothBody(body, found);
        else if (missed > KEEP_FRAMES) body = null;
        draw(video, true);
        drawShirt(video, true);
        report(body ? 'ready' : 'searching');
      } catch {
        cancelAnimationFrame(frame);
        report('pose-failed');
      }
    };
    tick();
  }

  onStatus('starting');
  (source.type === 'camera' ? runCamera() : runPhoto()).catch(() => report('pose-failed'));

  return {
    /** Đổi áo đang thử. item: { imageUrl, anchors }. */
    async setShirt(item) {
      const request = { anchors: item.anchors };
      shirtRequest = request;
      try {
        const image = await loadImage(item.imageUrl, true);
        if (stopped || shirtRequest !== request) return;
        shirt = prepareShirt(image, item.anchors);
        drawPhoto();
      } catch {
        if (shirtRequest === request) report('shirt-failed');
      }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      video.pause();
      video.srcObject = null;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      if (photo) photo.src = '';
      // Đặt kích thước về 0 để trình duyệt bỏ hẳn điểm ảnh của canvas.
      [canvas.width, canvas.height] = [0, 0];
      renderer.clear();
      stream = null;
      photo = null;
      photoUrl = '';
      body = null;
      shirt = null;
    },
  };
}
