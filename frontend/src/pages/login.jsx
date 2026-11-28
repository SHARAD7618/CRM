import { useState } from "react";
import { completePasswordSetup, loginUser, requestPasswordSetup } from "../services/authService";

const fieldClass = "h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10";

function BrandMark({ small = false }) {
  return <span className={`flex items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-900/15 ${small ? "h-10 w-10" : "h-11 w-11"}`}><svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M4 19V9m5 10V5m6 14v-7m5 7V3M2 19h20" /></svg></span>;
}

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [recoveryStep, setRecoveryStep] = useState("");
  const [recoveryOtp, setRecoveryOtp] = useState("");

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true); setError(""); setSuccess("");
    try {
      const { data } = await loginUser({ email: form.email.trim().toLowerCase(), password: form.password });
      if (data.accessToken) localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.assign("/home");
    } catch (err) {
      const message = err?.response?.data?.message || "Could not sign in. Check your email and password.";
      setError(message);
      if (message.toLowerCase().includes("password is not set")) setRecoveryStep("request");
    } finally { setLoading(false); }
  };

  const handlePasswordSetup = async (event) => {
    event.preventDefault(); setLoading(true); setError(""); setSuccess("");
    try {
      if (recoveryStep === "request") {
        await requestPasswordSetup({ email: form.email.trim().toLowerCase() });
        setRecoveryStep("verify");
        setSuccess("Verification code sent. Check your email.");
      } else {
        await completePasswordSetup({ email: form.email.trim().toLowerCase(), otp: recoveryOtp, password: form.password });
        setRecoveryStep(""); setRecoveryOtp(""); setForm({ ...form, password: "" });
        setSuccess("Password set successfully. You can now sign in.");
      }
    } catch (err) { setError(err?.response?.data?.message || "Could not complete password setup."); }
    finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#071a3f] px-12 py-10 text-white lg:flex lg:flex-col xl:px-20">
        <div className="absolute -right-36 -top-28 h-[32rem] w-[32rem] rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-48 -left-32 h-[34rem] w-[34rem] rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3"><BrandMark /><span className="text-xl font-bold tracking-tight">AI<span className="text-blue-300">CRM</span></span></div>

        <div className="relative my-auto max-w-xl py-16">
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">Build stronger<br />customer <span className="text-blue-300">relationships.</span></h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-blue-100/70">Bring your leads, follow-ups, and sales pipeline together in one simple workspace.</p>

          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/10 backdrop-blur-sm">
            <div className="flex items-center justify-between"><div><p className="text-sm font-semibold">Pipeline overview</p><p className="mt-1 text-xs text-blue-100/50">Your team’s progress at a glance</p></div><span className="rounded-lg bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-300">Live</span></div>
            <div className="mt-6 grid grid-cols-3 gap-3">{[["New leads", "24", "bg-blue-400"], ["In progress", "18", "bg-violet-400"], ["Converted", "12", "bg-emerald-400"]].map(([label, value, color]) => <div key={label} className="rounded-xl border border-white/10 bg-slate-950/20 p-3"><div className={`mb-3 h-1.5 w-8 rounded-full ${color}`} /><p className="text-xl font-semibold">{value}</p><p className="mt-1 text-[11px] text-blue-100/55">{label}</p></div>)}</div>
            <div className="mt-5 flex items-center gap-2">{["bg-blue-400", "bg-indigo-400", "bg-violet-400", "bg-emerald-400", "bg-sky-300"].map((color, index) => <span key={index} className={`h-2 flex-1 rounded-full ${color} ${index > 2 ? "opacity-60" : ""}`} />)}</div>
          </div>
        </div>
        <p className="relative text-xs text-blue-100/40">© 2026 AI CRM. All rights reserved.</p>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10 sm:px-8 lg:bg-white">
        <div className="w-full max-w-[430px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><BrandMark /><span className="text-xl font-bold tracking-tight text-slate-900">AI<span className="text-blue-600">CRM</span></span></div>
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-9">
            <div className="mb-8"><div className="mb-5 hidden lg:block"><BrandMark small /></div><p className="text-sm font-semibold text-blue-600">WELCOME BACK</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Sign in to your account</h2><p className="mt-2 text-sm leading-6 text-slate-500">Enter your details to continue to your workspace.</p></div>

            {error && <div role="alert" className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700"><span aria-hidden="true">!</span><span>{error}</span></div>}
            {success && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-5 text-emerald-700">{success}</div>}

            {recoveryStep && <form onSubmit={handlePasswordSetup} className="mb-6 space-y-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
              <div><h3 className="text-sm font-semibold text-slate-900">Finish account setup</h3><p className="mt-1 text-xs leading-5 text-slate-600">{recoveryStep === "request" ? "This account needs a password. We’ll send a verification code to your email." : `Enter the code sent to ${form.email}, then create your password.`}</p></div>
              {recoveryStep === "verify" && <><input aria-label="Verification code" value={recoveryOtp} onChange={(event) => setRecoveryOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} required inputMode="numeric" maxLength={6} placeholder="6 digit verification code" className={fieldClass} /><input aria-label="New password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={8} autoComplete="new-password" placeholder="New password (8+ characters)" className={fieldClass} /></>}
              <div className="flex gap-2"><button type="submit" disabled={loading || !form.email} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{loading ? "Please wait…" : recoveryStep === "request" ? "Send verification code" : "Set password"}</button><button type="button" onClick={() => { setRecoveryStep(""); setRecoveryOtp(""); setError(""); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button></div>
            </form>}

            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Email address</span><input name="email" type="email" required autoComplete="email" value={form.email} onChange={handleChange} placeholder="you@company.com" className={fieldClass} /></label>
              <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Password</span><span className="relative block"><input name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" value={form.password} onChange={handleChange} placeholder="Enter your password" className={`${fieldClass} pr-16`} /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-600 hover:text-blue-700">{showPassword ? "Hide" : "Show"}</button></span></label>
              <button type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60">{loading ? "Signing in…" : <>Sign in <span aria-hidden="true">→</span></>}</button>
            </form>

            <div className="mt-7 border-t border-slate-100 pt-6 text-center"><p className="text-sm text-slate-500">New to AI CRM? <a href="/register" className="font-semibold text-blue-600 hover:text-blue-700">Create an account</a></p></div>
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">Secure access to your customer workspace</p>
        </div>
      </section>
    </main>
  );
}
