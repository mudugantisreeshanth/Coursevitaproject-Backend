import express from 'express';
import crypto from 'crypto';
import  TicketSale  from '../models/TicketSale.js';
import  Event  from '../models/Event.js';
import  {getRazorpayInstance, getStripeInstance}  from '../services/paymentProvider.js';
import  { emitEventUpdate } from '../services/realtime.js';
import  config  from '../config.js';

export const paymentsRouter = express.Router();

// For Razorpay Checkout from frontend
paymentsRouter.get('/razorpay/key', (req, res) => {
  res.json({ key: process.env.RAZORPAY_KEY_ID });
});

// Verify Razorpay payment
paymentsRouter.post('/razorpay/verify', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, saleId } = req.body;
    const signer = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
    signer.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const digest = signer.digest('hex');
    if (digest !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }
    const sale = await TicketSale.findById(saleId);
    sale.status = 'paid';
    sale.payment.paymentId = razorpay_payment_id;
    sale.payment.signature = razorpay_signature;
    await sale.save();

    const event = await Event.findById(sale.eventId);
    emitEventUpdate(event._id.toString(), { type: 'sale:paid', saleId: sale._id, amount: sale.amount });

    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

// Stripe webhook (optional)
paymentsRouter.post('/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const stripe = getStripeInstance();
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, config.stripe.webhookSecret);
  } catch (err) {
    console.error('Stripe webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const saleId = paymentIntent.metadata?.saleId;
    if (saleId) {
      const sale = await TicketSale.findById(saleId);
      if (sale) {
        sale.status = 'paid';
        sale.payment.paymentId = paymentIntent.id;
        await sale.save();
        emitEventUpdate(sale.eventId.toString(), { type: 'sale:paid', saleId: sale._id, amount: sale.amount });
      }
    }
  }
  res.json({ received: true });
});
