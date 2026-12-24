import { useEffect, useRef, useState } from 'react';

export default function AdminRefreshButton({ loading, onRefresh }) {
  const [locked, setLocked] = useState(false);
  const lockRef = useRef(false);
  const wasLoadingRef = useRef(loading);

  useEffect(() => {
    if (wasLoadingRef.current && !loading) {
      lockRef.current = false;
      setLocked(false);
    }
    wasLoadingRef.current = loading;
  }, [loading]);

  function handleClick() {
    if (lockRef.current || loading) return;
    lockRef.current = true;
    setLocked(true);
    try {
      onRefresh();
    } catch (error) {
      lockRef.current = false;
      setLocked(false);
      throw error;
    }
  }

  const isBusy = loading || locked;
  return (
    <button
      className={"btn btn-outline-secondary admin-refresh" + (isBusy ? " is-refreshing" : "")}
      type="button"
      onClick={handleClick}
      disabled={isBusy}
      aria-busy={isBusy}
    >
      <span className="admin-refresh-icon" aria-hidden="true">↻</span>
      {isBusy ? "Đang làm mới…" : "Làm mới"}
    </button>
  );
}
