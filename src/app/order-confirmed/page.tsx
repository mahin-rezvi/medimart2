import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId } = await searchParams;
  
  // Format the ID so it's a bit shorter and cleaner (e.g. taking the first segment of UUID)
  const displayId = orderId ? `#${orderId.split('-')[0].toUpperCase()}` : "Pending";

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-slate-50 py-12 px-6">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center space-y-6">
        <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </div>
        
        <h1 className="text-3xl font-semibold text-slate-900">Thank you!</h1>
        
        <div className="space-y-2 text-slate-600">
          <p className="text-base">Your order has been confirmed.</p>
          <p className="text-sm">
            Order ID: <span className="font-semibold text-slate-900">{displayId}</span>
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 my-6 border border-slate-100">
          <p className="text-sm text-slate-600">
            We've sent a detailed invoice to your email address. We will notify you when your order is out for delivery.
          </p>
        </div>

        <div className="pt-4">
          <Link
            href="/"
            className="inline-flex items-center justify-center w-full bg-[#0058a3] hover:bg-[#004a89] text-white px-8 py-3.5 rounded-lg font-medium transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
