import { useEffect } from 'react';
import { CircleCheck, TriangleAlert } from 'lucide-react';

export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onDone, toast.type === 'error' ? 5000 : 2500);
    return () => clearTimeout(t);
  }, [toast, onDone]);

  if (!toast) return null;
  return (
    <div className={`toast toast--${toast.type}`} role="status">
      {toast.type === 'error' ? <TriangleAlert size={18} /> : <CircleCheck size={18} />}
      <span>{toast.message}</span>
    </div>
  );
}
