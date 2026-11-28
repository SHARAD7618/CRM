// src/constants/loginPageData.js

export const features = [
  "Capture and manage leads",
  "Track your sales pipeline",
  "Automate follow-ups",
  "Get AI insights and recommendations",
];

export const stats = [
  { label: "Total Leads", value: 124 },
  { label: "In Progress", value: 42 },
  { label: "Won", value: 28 },
];

export const leads = [
  { name: "Rahul Sharma", company: "TechCorp", status: "New" },
  { name: "Priya Singh", company: "Global Solutions", status: "Contacted" },
  { name: "Amit Verma", company: "NextGen Ltd", status: "Qualified" },
];

export const labelClass = "mb-1 block text-sm font-semibold text-slate-800";

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export const otpInputClass = inputClass + " text-center text-xl tracking-[0.5em]";

export const buttonClass =
  "w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 font-semibold text-white shadow-md hover:from-blue-700 hover:to-indigo-700";