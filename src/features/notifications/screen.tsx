import { ArrowUpRight, Bell, Check, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dateTime } from '../../shared/domain';
import type { Notice } from '../../shared/domain';
import type { Operation } from '../../shared/async';
import { useAppDispatch, useAppSelector } from '../../shared/hooks';
import { EmptyCard, InlineFeedback, PageHeading, StatusCard } from '../../shared/ui';
import { loadNotifications, markNotificationsRead, notificationSelectors } from './state';

export function NotificationsScreen() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(notificationSelectors.selectAll);
  const { list, mark } = useAppSelector((state) => state.notifications);
  return <>
    <PageHeading title="Notifications" description="Review updates from your road surface inspections." action={
      <button className="button secondary" disabled={mark.status === 'loading' || !items.some((item) => !item.read)} onClick={() => void dispatch(markNotificationsRead(null))}><CheckCheck size={18} /> Mark all as read</button>
    } />
    {list.status !== 'ready' ? <StatusCard operation={list} onRetry={() => void dispatch(loadNotifications())} pending="Loading notifications…" /> :
      !items.length ? <EmptyCard title="You’re all caught up">New inspection notifications will appear here when enabled.</EmptyCard> :
      <NotificationList items={items} operation={mark} markRead={(id) => void dispatch(markNotificationsRead(id))} />}
  </>;
}

function NotificationList({ items, operation, markRead }: { items: Notice[]; operation: Operation; markRead: (id: string) => void }) {
  return <section className="card notice-list">
    <InlineFeedback operation={operation} />
    {items.map((item) => <article className={`notice ${item.read ? '' : 'unread'}`} key={item.id}>
      <span className="soft-icon"><Bell size={19} /></span>
      <div><h2>{item.title}{!item.read && <span className="notice-dot"><span className="sr-only">Unread</span></span>}</h2><p>{item.description}</p><time dateTime={item.createdAt}>{dateTime(item.createdAt)}</time></div>
      <div className="notice-actions">
        {!item.read && <button className="button secondary small" disabled={operation.status === 'loading'} onClick={() => markRead(item.id)}><Check size={15} /> Mark as read</button>}
        <Link className="button secondary small" to={`/inspections/${item.inspectionId}`}>View inspection <ArrowUpRight size={15} /></Link>
      </div>
    </article>)}
  </section>;
}
