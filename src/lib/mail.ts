import nodemailer from 'nodemailer';
import type { StoreOrder } from './store';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]!));
}

function escapeHtmlMultiline(str: string): string {
  return escapeHtml(str).replace(/\n/g, '<br>');
}

// --- Admin notification: full internal breakdown, separate from the customer email ---

function buildAdminOrderHtml(
  order: StoreOrder,
  orderNumber: string,
  shippingPhone: string | undefined,
  productIds: (string | undefined)[]
): string {
  const itemsHtml = order.items
    .map(
      (item, i) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(item.name)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 13px;">${escapeHtml(productIds[i] ?? 'N/A')}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">৳${item.price.toFixed(2)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">৳${(item.price * item.quantity).toFixed(2)}</td>
    </tr>`
    )
    .join('');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; color: #333;">
      <div style="background-color: #0f172a; padding: 20px 30px;">
        <h2 style="margin: 0; color: #fff;">New Order #${orderNumber}</h2>
      </div>

      <div style="padding: 30px;">
        <p style="margin: 6px 0;">Customer Name: <strong>${escapeHtml(order.shipping_name)}</strong></p>
        <p style="margin: 6px 0;">Customer Address: ${escapeHtmlMultiline(order.shipping_address)}</p>
        <p style="margin: 6px 0;">Customer Phone No.: <strong>${shippingPhone ? escapeHtml(String(shippingPhone)) : 'N/A'}</strong></p>
        <p style="margin: 6px 0;">Customer Email Address: ${escapeHtml(order.shipping_email)}</p>
        <p style="margin: 6px 0 20px 0;">Total Items Ordered: <strong>${order.items.length}</strong></p>

        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <thead>
            <tr style="background: #f8fafc;">
              <th style="text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1;">Product Name</th>
              <th style="text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1;">Product ID</th>
              <th style="text-align: center; padding: 10px; border-bottom: 2px solid #cbd5e1;">Quantity</th>
              <th style="text-align: right; padding: 10px; border-bottom: 2px solid #cbd5e1;">Price</th>
              <th style="text-align: right; padding: 10px; border-bottom: 2px solid #cbd5e1;">Total Price</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="4" style="text-align: right; padding: 10px; font-weight: bold;">Shipping:</td>
              <td style="text-align: right; padding: 10px;">৳${Number(order.shipping_cost || 0).toFixed(2)}</td>
            </tr>
            <tr>
              <td colspan="4" style="text-align: right; padding: 10px; font-weight: bold; font-size: 16px;">Total:</td>
              <td style="text-align: right; padding: 10px; font-weight: bold; font-size: 16px;">৳${Number(order.total).toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>

        <p style="margin-top: 20px; font-size: 12px; color: #94a3b8;">Order ID: ${escapeHtml(order.id)} &nbsp;|&nbsp; Payment: ${escapeHtml(order.payment_method || 'COD')}</p>
      </div>
    </div>
  `;
}

function buildAdminOrderText(
  order: StoreOrder,
  orderNumber: string,
  shippingPhone: string | undefined,
  productIds: (string | undefined)[]
): string {
  return [
    `New Order #${orderNumber}`,
    ``,
    `Customer Name: ${order.shipping_name}`,
    `Customer Address: ${order.shipping_address}`,
    `Customer Phone No.: ${shippingPhone ?? 'N/A'}`,
    `Customer Email Address: ${order.shipping_email}`,
    `Total Items Ordered: ${order.items.length}`,
    ``,
    `Order Items`,
    ...order.items.map(
      (item, i) =>
        `- ${item.name} [${productIds[i] ?? 'N/A'}] x${item.quantity} @ ৳${item.price.toFixed(2)} = ৳${(item.price * item.quantity).toFixed(2)}`
    ),
    ``,
    `Shipping: ৳${Number(order.shipping_cost || 0).toFixed(2)}`,
    `Total: ৳${Number(order.total).toFixed(2)}`,
    ``,
    `Order ID: ${order.id}`,
    `Payment Method: ${order.payment_method || 'COD'}`,
  ].join('\n');
}

async function sendAdminOrderNotification(
  order: StoreOrder,
  orderNumber: string,
  shippingPhone: string | undefined,
  storeEmail: string
): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;
  const invoiceCopyEmail = process.env.INVOICE_COPY_EMAIL;

  if (!adminEmail) {
    console.warn('ADMIN_EMAIL is not configured. Skipping admin order notification.');
    return;
  }

  // Assumes each item has an `id` (or `product_id`) field — adjust below if yours is named differently.
  const productIds = order.items.map((item) => (item as any).id ?? (item as any).product_id);

  await transporter.sendMail({
    from: `"Anikka Shop" <${storeEmail}>`,
    to: adminEmail,
    bcc: invoiceCopyEmail ? [invoiceCopyEmail] : [],
    subject: `New Order #${orderNumber} - ${order.shipping_name}`,
    html: buildAdminOrderHtml(order, orderNumber, shippingPhone, productIds),
    text: buildAdminOrderText(order, orderNumber, shippingPhone, productIds),
  });
}

// --- Customer-facing order confirmation ---

export async function sendInvoiceEmail(order: StoreOrder): Promise<boolean> {
  const storeEmail = process.env.STORE_EMAIL;

  if (!storeEmail) {
    console.warn('STORE_EMAIL is not configured. Skipping invoice email.');
    return false;
  }

  if (!order.shipping_email) {
    console.warn(`Order ${order.id} has no shipping_email. Skipping invoice email.`);
    return false;
  }

  const orderNumber = order.id.split('-')[0].toUpperCase();
  // Assumes StoreOrder has a `shipping_phone` field — rename if yours differs.
  const shippingPhone = (order as any).shipping_phone as string | undefined;

  const itemsHtml = order.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">
        <p style="margin: 0; font-weight: bold; color: #0f172a;">${escapeHtml(item.name)}</p>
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
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
      <div style="background-color: #f8fafc; padding: 30px; text-align: center; border-bottom: 2px solid #0f172a;">
        <h1 style="margin: 0; color: #0f172a;">Order Confirmation</h1>
        <p style="margin: 10px 0 0 0; color: #64748b;">Thank you for your purchase!</p>
      </div>
      
      <div style="padding: 30px;">
        <p style="font-size: 16px;">Hi <strong>${escapeHtml(order.shipping_name)}</strong>,</p>
        <p>We've received your order <strong>#${orderNumber}</strong> and are getting it ready for shipment.</p>
        <p>Your order will be delivered within <strong>24-48 hours</strong>.</p>
        
        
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
          <p style="margin: 5px 0;"><strong>${escapeHtml(order.shipping_name)}</strong></p>
          <p style="margin: 5px 0;">${escapeHtmlMultiline(order.shipping_address)}</p>
          ${shippingPhone ? `<p style="margin: 5px 0;">Phone: <strong>${escapeHtml(String(shippingPhone))}</strong></p>` : ''}
          <p style="margin: 5px 0;">Payment Method: <strong>${escapeHtml(order.payment_method || 'COD')}</strong></p>
        </div>
        
        <p style="margin-top: 30px; text-align: center; color: #64748b; font-size: 14px;">
          If you have any questions, reply to this email or contact us at ${storeEmail}.
        </p>
      </div>
    </div>
  `;

  const textContent = [
    `Order Confirmation - #${orderNumber}`,
    ``,
    `Hi ${order.shipping_name},`,
    `We've received your order #${orderNumber} and are getting it ready for shipment.`,
    `Your order will be delivered within 24-48 hours.`,
    ``,
    `Order Details:`,
    ...order.items.map((item) => `- ${item.name} x${item.quantity}: ৳${(item.price * item.quantity).toFixed(2)}`),
    ``,
    `Shipping: ৳${Number(order.shipping_cost || 0).toFixed(2)}`,
    `Total: ৳${Number(order.total).toFixed(2)}`,
    ``,
    `Shipping Information:`,
    order.shipping_name,
    order.shipping_address,
    ...(shippingPhone ? [`Phone: ${shippingPhone}`] : []),
    `Payment Method: ${order.payment_method || 'COD'}`,
    ``,
    `If you have any questions, reply to this email or contact us at ${storeEmail}.`,
  ].join('\n');

  try {
    await transporter.sendMail({
      from: `"Anikka Shop" <${storeEmail}>`,
      to: order.shipping_email,
      subject: `Order Confirmation - #${orderNumber}`,
      html: htmlContent,
      text: textContent,
    });

    console.log(`Invoice email sent for order ${order.id}`);

    // Admin notification failing shouldn't undo the fact the customer email succeeded.
    try {
      await sendAdminOrderNotification(order, orderNumber, shippingPhone, storeEmail);
    } catch (adminError) {
      console.error('Failed to send admin order notification:', adminError);
    }

    return true;
  } catch (error) {
    console.error('Failed to send invoice email:', error);
    return false;
  }
}