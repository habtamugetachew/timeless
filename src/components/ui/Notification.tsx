import React, { useEffect } from 'react';
import { X, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export const NotificationCenter: React.FC = () => {
  const notifications = useAppStore((s) => s.notifications);
  const dismissNotification = useAppStore((s) => s.dismissNotification);

  useEffect(() => {
    if (notifications.length === 0) return;
    const latest = notifications[notifications.length - 1];
    const timer = setTimeout(() => {
      dismissNotification(latest.id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [notifications, dismissNotification]);

  if (notifications.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {notifications.map((item) => {
        const Icon =
          item.type === 'success'
            ? CheckCircle2
            : item.type === 'warning'
              ? AlertTriangle
              : Info;
        return (
          <div
            key={item.id}
            className="flex items-start gap-3 p-4 bg-[#100E0A] border border-[#D8B46A]/40 shadow-2xl"
          >
            <Icon className="w-4 h-4 text-[#D8B46A] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs uppercase tracking-[0.18em] text-[#D8B46A] font-medium">
                {item.title}
              </p>
              <p className="text-xs text-[#E8DDC6]/85 mt-1 leading-relaxed">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(item.id)}
              aria-label="Dismiss notification"
              className="text-[#E8DDC6]/50 hover:text-[#D8B46A] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
