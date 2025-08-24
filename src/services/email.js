import nodemailer from "nodemailer";
import QRCode from "qrcode";

const transporter = nodemailer.createTransport({
  service: "gmail", // or configure custom SMTP
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

export async function sendTicketEmail(ticket, event) {
  const qrData = JSON.stringify({
    ticketId: ticket._id.toString(),
    eventId: event._id.toString(),
    email: ticket.attendee.email
  });

  const qrImage = await QRCode.toDataURL(qrData);

  const mailOptions = {
    from: process.env.SMTP_USER,
    to: ticket.attendee.email,
    subject: `Your Ticket for ${event.name}`,
    html: `
      <h2>Thanks for booking ${event.name}</h2>
      <p><b>Name:</b> ${ticket.attendee.name}</p>
      <p><b>Ticket Type:</b> ${ticket.ticketTypeName}</p>
      <p><b>Quantity:</b> ${ticket.qty}</p>
      <p><b>Status:</b> ${ticket.status}</p>
      <p>Please show this QR at entry:</p>
      <img src="${qrImage}" />
    `
  };

  await transporter.sendMail(mailOptions);
}
