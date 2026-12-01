import { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, FileText, HelpCircle } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout.jsx';
import api from '../services/api.js';

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/calendar')
      .then((res) => setEvents(res.data?.data?.events || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Academic Calendar">
      {loading ? (
        <div className="card-luxury p-8 text-center text-sm text-[#5B6472]">Loading schedule...</div>
      ) : events.length === 0 ? (
        <div className="card-luxury p-12 text-center">
          <CalendarIcon className="w-8 h-8 text-[#5B6472] mx-auto mb-2" />
          <p className="text-sm text-[#5B6472]">No upcoming assignment deadlines or quiz schedules.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <div key={`${ev.type}-${ev.id}`} className="card-luxury p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#F2EFE9] flex items-center justify-center text-[#1D4ED8]">
                  {ev.type === 'assignment' ? <FileText className="w-5 h-5" /> : <HelpCircle className="w-5 h-5" />}
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#1D4ED8]">
                    {ev.type} • {ev.courseTitle}
                  </span>
                  <h3 className="font-semibold text-sm">{ev.title}</h3>
                  <p className="text-xs text-[#5B6472]">{ev.meta}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-medium">{new Date(ev.date).toLocaleDateString()}</p>
                <p className="text-xs text-[#5B6472]">
                  {new Date(ev.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
