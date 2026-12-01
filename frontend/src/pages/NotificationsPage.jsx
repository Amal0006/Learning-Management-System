import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout.jsx';
import api from '../services/api.js';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data?.data?.notifications || []);
        setUnreadCount(res.data?.data?.unreadCount || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    load();
  };

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  return (
    <DashboardLayout title="Notifications" unreadCount={unreadCount}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-[#5B6472]">{unreadCount} unread notifications</p>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F1E36] text-white text-xs font-medium cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          )}
        </div>

        {loading ? (
          <div className="card-luxury p-8 text-center text-sm text-[#5B6472]">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="card-luxury p-12 text-center">
            <Bell className="w-8 h-8 text-[#5B6472] mx-auto mb-2" />
            <p className="text-sm text-[#5B6472]">No notifications yet.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n._id}
                onClick={() => !n.isRead && markRead(n._id)}
                className={`card-luxury p-4 flex items-start justify-between gap-4 cursor-pointer ${
                  !n.isRead ? 'border-l-4 border-l-[#1D4ED8]' : 'opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-[#1D4ED8]">
                      {n.type}
                    </span>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />}
                  </div>
                  <h3 className="font-semibold text-sm mt-0.5">{n.title}</h3>
                  <p className="text-sm text-[#5B6472] mt-0.5">{n.message}</p>
                </div>
                <span className="text-xs text-[#5B6472] shrink-0">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
