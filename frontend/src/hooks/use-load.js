import { useEffect, useEffectEvent, useState } from 'react';

/**
 * Tải dữ liệu theo `key`: đổi key là tải lại, dữ liệu cũ vẫn hiện trong lúc chờ.
 * key = null thì chưa tải. delay: chờ người dùng gõ xong rồi mới gọi API.
 * error chỉ có khi lần tải mới nhất hỏng; reload() xóa lỗi và tải lại.
 */
export function useLoad(key, load, { delay = 0 } = {}) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState({ key: null, data: null, error: '', status: 0 });
  const requestKey = key === null ? null : key + '#' + attempt;
  const run = useEffectEvent((signal) => load(signal));

  useEffect(() => {
    if (requestKey === null) return undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const data = await run(controller.signal);
        if (!controller.signal.aborted) setSettled({ key: requestKey, data, error: '', status: 0 });
      } catch (error) {
        if (!controller.signal.aborted) setSettled((current) => ({ ...current, key: requestKey, error: error.message || 'Hãy thử lại.', status: error.status || 0 }));
      }
    }, delay);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [requestKey, delay]);

  const loading = requestKey !== null && settled.key !== requestKey;
  return {
    data: settled.data,
    error: loading ? '' : settled.error,
    errorStatus: loading ? 0 : settled.status,
    loading,
    reload: () => setAttempt((value) => value + 1),
    setData: (update) => setSettled((current) => ({ ...current, data: typeof update === 'function' ? update(current.data) : update })),
  };
}
