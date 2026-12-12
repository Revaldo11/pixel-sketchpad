import { useEffect, useState } from 'react';
import { useEditor } from '../hooks/context';

export function Toast() {
  const notice = useEditor((s) => s.notice);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!notice) return;
    setOn(true);
    const t = setTimeout(() => setOn(false), 2200);
    return () => clearTimeout(t);
  }, [notice]);
  return <div className={`toast${on ? ' on' : ''}`} role="status" aria-live="polite">{notice?.text}</div>;
}
