import { useState } from 'react';

/** Bộ lọc và số trang của một danh sách. Đổi bộ lọc thì về trang 1. */
export function useListQuery(initialFilters, initialLimit = 10) {
  const [state, setState] = useState({ filters: initialFilters, page: 1, limit: initialLimit });
  return {
    ...state,
    /** Có bộ lọc nào khác mặc định không. */
    filtered: Object.keys(initialFilters).some((key) => state.filters[key] !== initialFilters[key]),
    setFilter: (key, value) => setState((current) => ({ ...current, page: 1, filters: { ...current.filters, [key]: value } })),
    resetFilters: () => setState((current) => ({ ...current, page: 1, filters: initialFilters })),
    setPage: (page) => setState((current) => ({ ...current, page })),
    setLimit: (limit) => setState((current) => ({ ...current, page: 1, limit })),
  };
}
