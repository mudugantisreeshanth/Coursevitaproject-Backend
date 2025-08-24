import { useEffect, useMemo, useState } from 'react';
import { api } from '../apiClient';
import { connectSocket } from '../socket';
import { KPI } from '../components/KPI';
import SalesOverTime from '../components/Charts/SalesOverTime';

export default function Dashboard() {
  const params = new URLSearchParams(location.search);
  const eventId = params.get('eventId');
  const [metrics, setMetrics] = useState({ totalSales: 0, paidSales: 0, totalAmount: 0 });
  const socket = useMemo(() => eventId ? connectSocket(eventId) : null, [eventId]);

  async function fetchMetrics() {
    if (!eventId) return;
    const { data } = await api.get(`/api/analytics/${eventId}/metrics`);
    setMetrics(data);
  }

  useEffect(() => { fetchMetrics(); }, [eventId]);
  useEffect(() => {
    if (!socket) return;
    const handler = () => fetchMetrics();
    socket.on('metrics:update', handler);
    return () => socket.off('metrics:update', handler);
  }, [socket]);

  if (!eventId) return <div className="p-6">Provide ?eventId=&lt;id&gt; in URL.</div>;

  return (
    <div className="p-6 grid gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPI label="Total Submissions" value={metrics.totalSales} />
        <KPI label="Paid Tickets" value={metrics.paidSales} />
        <KPI label="Revenue" value={`₹ ${metrics.totalAmount}`} />
      </div>
      <SalesOverTime eventId={eventId} socket={socket} />
      <div className="flex gap-3">
        <a className="px-4 py-2 rounded-xl shadow bg-gray-100" href={`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/api/analytics/${eventId}/export.csv`} target="_blank">Export CSV</a>
        <a className="px-4 py-2 rounded-xl shadow bg-gray-100" href={`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/api/analytics/${eventId}/export.xlsx`} target="_blank">Export Excel</a>
      </div>
    </div>
  );
}
