// MediaPipe ghim ở 0.10.21: từ bản 1.0.0 thư viện tự gửi số liệu sử dụng về Google và không có cách tắt.
// File wasm và mô hình lấy từ chính trang web, nên lúc thử áo không gọi máy chủ nào khác.
import wasmLoaderPath from '../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url';
import wasmBinaryPath from '../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url';

const MODEL_PATH = import.meta.env.BASE_URL + 'models/pose_landmarker_lite.task';
let current = null;

/** Mở bộ nhận diện tư thế, dùng chung cho tới khi gọi releasePose. */
export function loadPose() {
  if (!current) {
    const loading = import('@mediapipe/tasks-vision').then(({ PoseLandmarker }) => PoseLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      { baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 1 },
    ));
    current = loading;
    loading.catch(() => { if (current === loading) current = null; });
  }
  return current;
}

/** Đóng bộ nhận diện để không giữ lại khung hình nào trong bộ nhớ. */
export function releasePose() {
  const loading = current;
  current = null;
  loading?.then((pose) => pose.close()).catch(() => {});
}
