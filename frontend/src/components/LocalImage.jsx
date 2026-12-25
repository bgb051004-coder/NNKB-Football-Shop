import { useCallback } from 'react';

/** Hiện ảnh người dùng vừa chọn trên máy, chưa tải lên. Tự giải phóng bộ nhớ khi ảnh rời khỏi trang. */
export default function LocalImage({ file, alt, ...props }) {
  const attach = useCallback((node) => {
    if (!node) return undefined;
    const url = URL.createObjectURL(file);
    node.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={attach} alt={alt} {...props} />;
}
