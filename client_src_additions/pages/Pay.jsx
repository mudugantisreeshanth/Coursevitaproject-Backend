import { useEffect, useState } from 'react';
import { api } from '../apiClient';

export default function Pay() {
  const params = new URLSearchParams(location.search);
  const saleId = params.get('saleId');
  const orderId = params.get('orderId');

  const [key, setKey] = useState(null);

  useEffect(() => {
    async function loadKey() {
      const { data } = await api.get('/api/payments/razorpay/key');
      setKey(data.key);
    }
    loadKey();
  }, []);

  useEffect(() => {
    if (!key || !orderId) return;
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      const options = {
        key,
        order_id: orderId,
        handler: async function (response) {
          // verify
          const { data } = await api.post('/api/payments/razorpay/verify', {
            saleId,
            ...response
          });
          if (data.ok) {
            alert('Payment successful! Check your email for your ticket.');
            location.href = '/thanks';
          } else {
            alert('Verification failed.');
          }
        },
        theme: { color: '#2E7D32' }
      };
      const rz = new window.Razorpay(options);
      rz.open();
    };
    document.body.appendChild(script);
  }, [key, orderId]);

  return <div className="p-6">Loading payment...</div>;
}
