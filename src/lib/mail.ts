import nodemailer from 'nodemailer';
import type { StoreOrder } from './store';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendInvoiceEmail(order: StoreOrder) {
  const storeEmail = process.env.STORE_EMAIL;
  const invoiceCopyEmail = process.env.INVOICE_COPY_EMAIL;

  if (!storeEmail) {
    console.warn('STORE_EMAIL is not configured. Skipping invoice email.');
    return;
  }

  const itemsHtml = order.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">
        <p style="margin: 0; font-weight: bold; color: #0f172a;">${item.name}</p>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: center;">
        ${item.quantity}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: right;">
        ৳${(item.price * item.quantity).toFixed(2)}
      </td>
    </tr>
  `
    )
    .join('');

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-w-2xl; margin: 0 auto; color: #333;">
      <div style="background-color: #f8fafc; padding: 30px; text-align: center; border-bottom: 2px solid #0f172a;">
        <h1 style="margin: 0; color: #0f172a;">Order Confirmation</h1>
        <p style="margin: 10px 0 0 0; color: #64748b;">Thank you for your purchase!</p>
      </div>
      
      <div style="padding: 30px;">
        <p style="font-size: 16px;">Hi <strong>${order.shipping_name}</strong>,</p>
        <p>We've received your order <strong>#${order.id.split('-')[0].toUpperCase()}</strong> and are getting it ready for shipment.</p>
        
        <h3 style="margin-top: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Order Details</h3>
        
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
          <thead>
            <tr>
              <th style="text-align: left; padding: 12px; border-bottom: 2px solid #cbd5e1;">Item</th>
              <th style="text-align: center; padding: 12px; border-bottom: 2px solid #cbd5e1;">Qty</th>
              <th style="text-align: right; padding: 12px; border-bottom: 2px solid #cbd5e1;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="text-align: right; padding: 12px; font-weight: bold;">Shipping:</td>
              <td style="text-align: right; padding: 12px;">৳${Number(order.shipping_cost || 0).toFixed(2)}</td>
            </tr>
            <tr>
              <td colspan="2" style="text-align: right; padding: 12px; font-weight: bold; font-size: 18px;">Total:</td>
              <td style="text-align: right; padding: 12px; font-weight: bold; font-size: 18px;">৳${Number(order.total).toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>

        <div style="margin-top: 40px; background-color: #f1f5f9; padding: 20px; border-radius: 8px;">
          <h4 style="margin-top: 0;">Shipping Information</h4>
          <p style="margin: 5px 0;"><strong>${order.shipping_name}</strong></p>
          <p style="margin: 5px 0;">${order.shipping_address}</p>
          <p style="margin: 5px 0;">Payment Method: <strong>${order.payment_method || 'COD'}</strong></p>
        </div>
        
        <p style="margin-top: 30px; text-align: center; color: #64748b; font-size: 14px;">
          If you have any questions, reply to this email or contact us at ${storeEmail}.
        </p>
      </div>
    </div>
  `;

  try {
    const bccList = invoiceCopyEmail ? [invoiceCopyEmail] : [];
    
    await transporter.sendMail({
      from: `"Anikka Shop" <${storeEmail}>`,
      to: order.shipping_email,
      bcc: bccList,
      subject: `Order Confirmation - #${order.id.split('-')[0].toUpperCase()}`,
      html: htmlContent,
    });
    
    console.log(`Invoice email sent for order ${order.id}`);
  } catch (error) {
    console.error('Failed to send invoice email:', error);
  }
}
