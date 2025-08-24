import Razorpay from 'razorpay';
import Stripe from 'stripe';
import  config  from '../config.js';

let razorpayInstance = null;
let stripeInstance = null;

if (config.paymentProvider === 'razorpay' && config.razorpay.key_id && config.razorpay.key_secret) {
  razorpayInstance = new Razorpay({
    key_id: config.razorpay.key_id,
    key_secret: config.razorpay.key_secret
  });
}
if (config.stripe.secret) {
  stripeInstance = new Stripe(config.stripe.secret);
}

export async function createOrder({ amount, currency='INR', receipt, notes={} }) {
  if (config.paymentProvider === 'razorpay') {
    const order = await razorpayInstance.orders.create({
      amount: Math.round(amount * 100),
      currency, receipt, notes
    });
    return { provider: 'razorpay', order };
  } else {
    // Stripe PaymentIntent
    const intent = await stripeInstance.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: currency.toLowerCase(),
      metadata: notes
    });
    return { provider: 'stripe', intent };
  }
}

export function getRazorpayInstance() { return razorpayInstance; }
export function getStripeInstance() { return stripeInstance; }
