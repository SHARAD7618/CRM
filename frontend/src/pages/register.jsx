import { useState } from "react";
import { registerUser, resendVerificationEmail, setPassword, verifyEmail } from "../services/authService";
import {
  features,
  stats,
  leads,
  labelClass,
  inputClass,
  otpInputClass,
  buttonClass,
} from "../constants/loginPageData";

const steps = ["Username", "Email", "Verify OTP", "Set password"];

export default function Register() {
  const [username, setUsername] = useState("");
  const [mail, setMail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [verified, setVerified] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      if (step === 0) {
        setStep(1);
      } else if (step === 1) {
        const response = await registerUser({ username: username.trim(), email: mail.trim().toLowerCase() });
        setStep(2);
        setNotice(response.data?.message || "Verification code sent. Check your email.");
      } else if (step === 2) {
        await verifyEmail({ email: mail, otp });
        setVerified(true);
        setStep(3);
      } else {
        await setPassword({ email: mail, password });
        window.location.assign("/login");
      }
    } catch (err) {
      setError(err.response?.data?.message || (err.request
        ? "Could not reach the server. Check the API URL and try again."
        : "Could not continue. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const response = await resendVerificationEmail({ email: mail });
      setNotice(response.data?.message || "A new verification code was sent.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend verification email.");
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
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0a1f52] sm:text-3xl">Create your account</h2>
              <p className="mt-1 text-sm text-slate-600">Step {step + 1} of {steps.length}: {steps[step]}</p>
              <div className="mt-4 flex gap-1.5" aria-label="Registration progress">{steps.map((name, index) => <div key={name} title={name} className={`h-1.5 flex-1 rounded-full transition-colors ${index <= step ? "bg-blue-600" : "bg-slate-200"}`} />)}</div>
            </div>

            {step === 0 && <div><label className={labelClass} htmlFor="username">Username</label><input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required placeholder="Enter your username" className={inputClass} /></div>}
            {step === 1 && <div><label className={labelClass} htmlFor="email">Email</label><input id="email" autoComplete="email" value={mail} onChange={(event) => setMail(event.target.value)} type="email" required placeholder="you@example.com" className={inputClass} /></div>}
            {step === 2 && <div><label className={labelClass} htmlFor="otp">Verify OTP</label><input id="otp" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} required inputMode="numeric" maxLength={6} placeholder="------" className={otpInputClass} /><p className="mt-1 text-xs text-slate-500">Enter the 6 digit OTP sent to {mail}</p></div>}
            {step === 3 && <div><label className={labelClass} htmlFor="password">Create password</label><input id="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={8} required placeholder="At least 8 characters" className={inputClass} /><p className="mt-1 text-xs text-slate-500">Your email is verified. Choose a password with at least 8 characters.</p></div>}

            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:gap-3">
              {step > 0 && step < 2 && <button type="button" onClick={() => { setError(""); setStep(step - 1); }} className="rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-700">Back</button>}
              <button type="submit" disabled={loading} className={`${buttonClass} min-h-11 flex-1 disabled:cursor-wait disabled:opacity-60`}>
                {loading ? "Please wait..." : ["Continue", "Send OTP", "Verify OTP", "Set password"][step]}
              </button>
            </div>
            {step === 2 && <div className="text-center text-sm"><span className="text-slate-500">Didn't receive the OTP? </span><button type="button" onClick={resendOtp} disabled={loading} className="font-semibold text-blue-600 disabled:opacity-50">Resend OTP</button></div>}
          </form>
        </div>
      </div>
    </div>
  );
}
