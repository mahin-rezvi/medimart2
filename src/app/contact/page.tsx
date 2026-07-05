import { getSiteSettings } from "@/lib/store";

export default async function ContactPage() {
  const settings = await getSiteSettings();

  return (
    <div className="card grid gap-8 rounded-3xl p-8 lg:grid-cols-[1fr_0.9fr]">
      <div>
        <p className="text-sm uppercase tracking-[0.3em] text-emerald-700">Contact</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">We are happy to help</h1>
        <p className="mt-4 text-slate-600">{settings.contact.message}</p>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
        <h2 className="text-xl font-semibold text-slate-950">Get in touch</h2>
        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <p>Email: {settings.contact.email}</p>
          <p>Phone: {settings.contact.phone}</p>
          <p>Address: {settings.contact.address}</p>
        </div>
      </div>
    </div>
  );
}
