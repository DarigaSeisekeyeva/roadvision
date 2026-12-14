import { useEffect, useState } from 'react';
import { CircleCheck, X } from 'lucide-react';
import type { Notice } from '../../shared/domain';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { dismissCompletion } from './state';

const dismissAfterMs = 6500;

export function CompletionNotification() {
  const notice = useAppSelector(({ notifications }) =>
    notifications.completionId ? notifications.entities[notifications.completionId] : undefined,
  );

  return <div className="completion-anchor">
    <div className="sr-only" role="status" aria-atomic="true">
      {notice && `${notice.title}. ${notice.description}`}
    </div>
    {notice && <CompletionBanner key={notice.id} notice={notice} />}
  </div>;
}

function CompletionBanner({ notice }: { notice: Notice }) {
  const dispatch = useAppDispatch();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (hovered || focused) return;
    const timeout = window.setTimeout(() => dispatch(dismissCompletion(notice.id)), dismissAfterMs);
    return () => window.clearTimeout(timeout);
  }, [dispatch, notice.id, hovered, focused]);

  return <div className="completion-banner" role="group" aria-label="Inspection notification"
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
    <span className="soft-icon"><CircleCheck size={20} aria-hidden="true" /></span>
    <div className="completion-banner-copy"><strong>{notice.title}</strong><p>{notice.description}</p></div>
    <button type="button" className="icon-button" aria-label="Dismiss notification"
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      onClick={() => dispatch(dismissCompletion(notice.id))}><X size={17} aria-hidden="true" /></button>
  </div>;
}
