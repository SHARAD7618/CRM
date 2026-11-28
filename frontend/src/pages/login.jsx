
import { useState } from "react";
import { completePasswordSetup, loginUser, requestPasswordSetup } from "../services/authService";

export default function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recoveryStep, setRecoveryStep] = useState("");
  const [recoveryOtp, setRecoveryOtp] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data } = await loginUser({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      if (data.accessToken) {
        localStorage.setItem("accessToken", data.accessToken);
      }
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.assign("/home");
    } catch (err) {
      const message = err?.response?.data?.message || "Invalid email or password";
      setError(message);
      if (message.toLowerCase().includes("password is not set")) setRecoveryStep("request");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSetup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (recoveryStep === "request") {
        await requestPasswordSetup({ email: form.email.trim().toLowerCase() });
        setRecoveryStep("verify");
      } else {
        await completePasswordSetup({
          email: form.email.trim().toLowerCase(),
          otp: recoveryOtp,
          password: form.password,
        });
        setRecoveryStep("");
        setRecoveryOtp("");
        setError("Password set. You can now sign in.");
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Could not complete password setup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#f3f6fc] px-4 py-4">

      {/* Background */}
      <div className="absolute -top-32 -right-32 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />

      <div className="absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-indigo-200/40 blur-3xl" />

      {/* Main Container */}
      <div className="relative w-full max-w-[420px]">

        {/* Logo */}
        <div className="flex justify-center items-center gap-2 mb-5">

          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/25">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 19V9m5 10V5m6 14v-7m5 7V3"
              />
            </svg>
          </div>

          <span className="text-2xl font-bold tracking-tight text-slate-900">
            AI<span className="text-blue-600">CRM</span>
          </span>

        </div>

        {/* Login Card */}
        <div className="relative rounded-2xl border border-white bg-white p-6 sm:p-7 shadow-[0_20px_60px_rgba(30,64,175,0.14)] ring-1 ring-slate-200/70">

          {/* Top Accent */}
          <div className="absolute top-0 left-8 right-8 h-1 rounded-b-full bg-blue-600" />

          {/* Heading */}
          <div className="mb-6 mt-1">

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome back!
            </h1>

            <p className="mt-1.5 text-sm text-slate-500">
              Ready to turn your leads into customers?
            </p>

          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              {error}
            </div>
          )}

          {recoveryStep && (
            <form onSubmit={handlePasswordSetup} className="mb-4 space-y-3 rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-sm text-blue-800">{recoveryStep === "request" ? "This verified account has no password yet. Send a verification code to its email to set one." : `Enter the code sent to ${form.email} and choose a password (at least 8 characters).`}</p>
              {recoveryStep === "verify" && <>
                <input value={recoveryOtp} onChange={(e) => setRecoveryOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} required inputMode="numeric" maxLength={6} placeholder="6 digit code" className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm" />
                <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} autoComplete="new-password" placeholder="New password (8+ characters)" className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm" />
              </>}
              <div className="flex gap-2">
                <button type="submit" disabled={loading || !form.email} className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{loading ? "Please wait..." : recoveryStep === "request" ? "Send code" : "Set password"}</button>
                <button type="button" onClick={() => { setRecoveryStep(""); setRecoveryOtp(""); setError(""); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Cancel</button>
              </div>
            </form>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="name@company.com"
                className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50/50 px-4 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50/50 px-4 pr-16 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-blue-600 text-white text-sm font-semibold shadow-[0_6px_16px_rgba(37,99,235,0.22)] transition-all duration-300 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/25 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Signing in..." : "Sign in to your account"}
            </button>

          </form>

          {/* Register */}
          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500">
              Don't have an account?{" "}
              <a
                href="/register"
                className="font-semibold text-blue-600 hover:text-blue-700 transition-colors"
              >
                Create an account
              </a>
            </p>
          </div>

        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-4">
          © 2026 AI CRM. All rights reserved.
        </p>

      </div>
    </div>
  );
}

