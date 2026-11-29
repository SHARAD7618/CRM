import { useState } from "react";
import { registerUser } from "../services/authService";
import { features, stats, leads, labelClass, inputClass, buttonClass } from "../constants/loginPageData";

export default function Register() {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await registerUser({
        username: form.username.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      if (data.accessToken) localStorage.setItem("accessToken", data.accessToken);
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      window.location.assign("/home");
    } catch (err) {
      setError(err.response?.data?.message || (err.request
        ? "Could not reach the server. Check the API URL and try again."
        : "Could not create your account. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-start justify-center overflow-x-hidden overflow-y-auto bg-gradient-to-br from-blue-100 via-indigo-100 to-sky-200 p-3 sm:items-center sm:p-5">
      <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-300/40 blur-3xl" />
      <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-indigo-300/40 blur-3xl" />
      <div className="relative my-auto grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white/70 shadow-2xl backdrop-blur sm:rounded-[2.5rem] lg:grid-cols-2">
        <div className="relative z-10 hidden flex-col bg-gradient-to-br from-[#06153a] to-[#0b3a96] p-8 text-white lg:flex lg:rounded-r-[5rem]">
          <div className="text-2xl font-bold">AI CRM</div>
          <h1 className="mt-10 text-3xl font-bold leading-tight">Grow your business with <span className="text-blue-400">AI-powered CRM</span></h1>
          <ul className="mt-6 space-y-2 text-blue-100">{features.map((feature) => <li key={feature}>✓ {feature}</li>)}</ul>
          <div className="mt-auto rounded-2xl bg-white p-4 text-slate-800">
            <div className="grid grid-cols-3 gap-2">{stats.map((stat) => <div key={stat.label} className="rounded-xl border border-slate-100 p-2"><p className="text-[11px] text-slate-500">{stat.label}</p><p className="text-xl font-bold">{stat.value}</p></div>)}</div>
            <p className="mb-1 mt-3 text-xs font-semibold">Recent Leads</p>
            {leads.map((lead) => <div key={lead.name} className="flex justify-between border-t border-slate-100 py-1.5 text-xs"><span>{lead.name}</span><span className="text-slate-500">{lead.company}</span><span className="text-blue-600">{lead.status}</span></div>)}
          </div>
        </div>
        <div className="min-w-0 bg-gradient-to-br from-white/90 via-blue-50/90 to-indigo-100/90 p-5 sm:p-8 lg:-ml-20 lg:pl-28 xl:p-10 xl:pl-28">
          <div className="flex items-center justify-between gap-3"><div className="text-base font-bold tracking-tight text-slate-900 lg:hidden">AI<span className="text-blue-600">CRM</span></div><p className="ml-auto text-right text-xs text-slate-500 sm:text-sm">Already have an account? <a href="/login" className="font-semibold text-blue-600">Login</a></p></div>
          <form onSubmit={handleSubmit} className="mt-7 space-y-5 sm:mt-9">
            <div><h2 className="text-2xl font-bold tracking-tight text-[#0a1f52] sm:text-3xl">Create your account</h2><p className="mt-1 text-sm text-slate-600">Sign up with your email and password.</p></div>
            <div><label className={labelClass} htmlFor="username">Username</label><input id="username" name="username" autoComplete="username" value={form.username} onChange={handleChange} required placeholder="Enter your username" className={inputClass} /></div>
            <div><label className={labelClass} htmlFor="email">Email</label><input id="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} type="email" required placeholder="you@example.com" className={inputClass} /></div>
            <div><label className={labelClass} htmlFor="password">Password</label><input id="password" name="password" autoComplete="new-password" value={form.password} onChange={handleChange} type="password" minLength={8} required placeholder="At least 8 characters" className={inputClass} /></div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={loading} className={`${buttonClass} min-h-11 disabled:cursor-wait disabled:opacity-60`}>{loading ? "Creating account..." : "Create account"}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
