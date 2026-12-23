import { Bell, Check, X } from 'lucide-react';
import type { NotificationItem } from '../types/opportunity.ts';

interface NotificationsDrawerProps {
  isOpen: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: number) => void;
  onOpenPreferences: () => void;
}

const CATEGORY_LABELS: Record<NotificationItem['category'], string> = {
  certification: 'Certification Alert',
  hackathon: 'Hackathon Alert',
  event: 'Event Reminder',
  deadline: 'Deadline Reminder',
  digest: 'Weekly Digest',
  saved_update: 'Saved Opportunity Update',
};

export function NotificationsDrawer({
  isOpen,
  notifications,
  onClose,
  onMarkRead,
  onOpenPreferences,
}: NotificationsDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Opportunity Alerts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              You are all caught up. Weekly opportunity digests arrive every Monday at 8:00 AM IST.
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`p-5 transition-colors ${
                  item.isRead
                    ? 'bg-white dark:bg-zinc-950'
                    : 'bg-indigo-50/40 dark:bg-indigo-950/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  <span className="font-medium text-indigo-700 dark:text-indigo-400">
                    {CATEGORY_LABELS[item.category] || 'Update'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mb-2.5">
                  {item.message}
                </p>
                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-indigo-700 dark:hover:text-indigo-400"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mark as read</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPreferences();
            }}
            className="w-full py-2 px-4 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Manage Notification &amp; Digest Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
