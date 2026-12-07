import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/sheetApi';

const DEFAULT_META = {
  hasSaleDate: false,
  plans: ['Pro', 'Max', 'Ultra'],
  statuses: ['Đang hoạt động', 'Tạm khóa'],
  devices: [],
  sellers: [],
};

function appendMeta(meta, item) {
  const add = (arr, val) => {
    const v = String(val || '').trim();
    return v && !arr.includes(v) ? [...arr, v] : arr;
  };
  return {
    ...meta,
    plans: add(meta.plans, item.plan),
    statuses: add(meta.statuses, item.status),
    devices: add(meta.devices, item.device),
    sellers: add(meta.sellers, item.seller),
  };
}

/** State + thao tác CRUD với danh sách acc. */
export function useAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [meta, setMeta] = useState(DEFAULT_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const accountsRef = useRef(accounts);

  useEffect(() => {
    accountsRef.current = accounts;
  }, [accounts]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.list();
      setAccounts(res.items);
      if (res.meta) setMeta(res.meta);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(async (data) => {
    const created = await api.create(data);
    setAccounts((list) => [...list, created]);
    setMeta((m) => appendMeta(m, created));
    return created;
  }, []);

  /** optimistic = cập nhật giao diện ngay, lỗi thì hoàn tác. */
  const update = useCallback(async (id, patch, { optimistic = false } = {}) => {
    const previous = accountsRef.current.find((a) => a.id === id);
    if (optimistic) setAccounts((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    try {
      const updated = await api.update(id, patch);
      setAccounts((list) => list.map((a) => (a.id === id ? updated : a)));
      setMeta((m) => appendMeta(m, updated));
      return updated;
    } catch (e) {
      if (optimistic && previous) setAccounts((list) => list.map((a) => (a.id === id ? previous : a)));
      throw e;
    }
  }, []);

  const remove = useCallback(async (id) => {
    await api.remove(id);
    setAccounts((list) => list.filter((a) => a.id !== id));
  }, []);

  return { accounts, meta, loading, error, refresh, create, update, remove };
}
