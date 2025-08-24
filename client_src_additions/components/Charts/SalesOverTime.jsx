import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function SalesOverTime({ eventId, socket }) {
  const [data, setData] = useState([]);
  useEffect(() => {
    if (!socket) return;
    const handler = (payload) => {
      if (payload.type === 'sale:paid') {
        setData(d => [...d, { time: new Date().toLocaleTimeString(), amount: payload.amount }]);
      }
    };
    socket.on('metrics:update', handler);
    return () => socket.off('metrics:update', handler);
  }, [socket]);

  return (
    <div className="p-4 rounded-2xl shadow h-80">
      <div className="font-semibold mb-2">Sales Over Time</div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="amount" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
