import express from 'express';
import ExcelJS from 'exceljs';
import  TicketSale  from '../models/TicketSale.js';

export const analyticsRouter = express.Router();

analyticsRouter.get('/:eventId/metrics', async (req, res) => {
  const { eventId } = req.params;
  const [totalSales, totalAmount, paidSales] = await Promise.all([
    TicketSale.countDocuments({ eventId }),
    TicketSale.aggregate([
      { $match: { eventId: new (await import('mongoose')).default.Types.ObjectId(eventId) } },
      { $group: { _id: null, sum: { $sum: '$amount' } } }
    ]),
    TicketSale.countDocuments({ eventId, status: 'paid' })
  ]);
  res.json({
    totalSales,
    totalAmount: totalAmount?.[0]?.sum || 0,
    paidSales
  });
});

analyticsRouter.get('/:eventId/export.csv', async (req, res) => {
  const rows = await TicketSale.find({ eventId: req.params.eventId }).lean();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="tickets.csv"');
  const keys = ['_id','status','amount','currency','qty','createdAt','attendee.name','attendee.email','attendee.phone','payment.orderId','payment.paymentId'];
  const header = keys.join(',') + '\n';
  const lines = rows.map(r => {
    const get = (obj, path) => path.split('.').reduce((o,k)=>o?.[k], obj);
    return keys.map(k => JSON.stringify(get(r,k) ?? '')).join(',');
  }).join('\n');
  res.send(header + lines);
});

analyticsRouter.get('/:eventId/export.xlsx', async (req, res) => {
  const rows = await TicketSale.find({ eventId: req.params.eventId }).lean();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Tickets');
  const cols = [
    { header:'ID', key:'_id'},
    { header:'Status', key:'status'},
    { header:'Amount', key:'amount'},
    { header:'Currency', key:'currency'},
    { header:'Qty', key:'qty'},
    { header:'Created', key:'createdAt'},
    { header:'Name', key:'name'},
    { header:'Email', key:'email'},
    { header:'Phone', key:'phone'},
    { header:'OrderID', key:'orderId'},
    { header:'PaymentID', key:'paymentId'}
  ];
  ws.columns = cols;
  rows.forEach(r => ws.addRow({
    _id: String(r._id),
    status: r.status,
    amount: r.amount,
    currency: r.currency,
    qty: r.qty,
    createdAt: r.createdAt,
    name: r.attendee?.name,
    email: r.attendee?.email,
    phone: r.attendee?.phone,
    orderId: r.payment?.orderId,
    paymentId: r.payment?.paymentId
  }));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="tickets.xlsx"');
  const buf = await wb.xlsx.writeBuffer();
  res.end(Buffer.from(buf));
});
