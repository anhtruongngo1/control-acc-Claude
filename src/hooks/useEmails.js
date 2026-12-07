import { useCallback, useEffect, useRef, useState } from 'react';
import { emailApi } from '../api/emailApi';

const DEFAULT_META = {
  statuses: ['Đang hoạt động', 'Chưa dùng', 'Tạm khóa', 'Đã hủy'],
  registrars: [],
};

function appendMeta(meta, item) {
  const add = (arr, val) => {
    const v = String(val || '').trim();
    return v && !arr.includes(v) ? [...arr, v] : arr;
  };
  return {
    statuses: add(meta.statuses, item.status),
    registrars: add(meta.registrars, item.registrar),
  };
}

/** State + thao tác CRUD với danh sách Email trên tab "test mail". */
export function useEmails() {
  const [emails, setEmails] = useState([]);
  const [meta, setMeta] = useState(DEFAULT_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const emailsRef = useRef(emails);

  useEffect(() => {
    emailsRef.current = emails;
  }, [emails]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await emailApi.list();
      setEmails(res.items);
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
    const created = await emailApi.create(data);
    setEmails((list) => [...list, created]);
    setMeta((m) => appendMeta(m, created));
    return created;
  }, []);

  const update = useCallback(async (id, patch, { optimistic = false } = {}) => {
    const previous = emailsRef.current.find((a) => a.id === id);
    if (optimistic) setEmails((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    try {
      const updated = await emailApi.update(id, patch);
      setEmails((list) => list.map((a) => (a.id === id ? updated : a)));
      setMeta((m) => appendMeta(m, updated));
      return updated;
    } catch (e) {
      if (optimistic && previous) setEmails((list) => list.map((a) => (a.id === id ? previous : a)));
      throw e;
    }
  }, []);

  const remove = useCallback(async (id) => {
    await emailApi.remove(id);
    setEmails((list) => list.filter((a) => a.id !== id));
  }, []);

  return { emails, meta, loading, error, refresh, create, update, remove };
}
