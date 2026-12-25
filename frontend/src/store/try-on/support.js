// Module WebAssembly nhỏ nhất có một lệnh SIMD: trình duyệt nào nhận thì chạy được bản MediaPipe đang dùng.
const SIMD_PROBE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
let supported;

/** Trình duyệt có chạy được nhận diện tư thế không. Không được thì ẩn nút thử áo. */
export function canTryOn() {
  if (supported === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      supported = Boolean(gl) && typeof WebAssembly === 'object' && WebAssembly.validate(SIMD_PROBE);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}
