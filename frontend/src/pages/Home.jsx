import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createLead,
  deleteLead,
  getLeads,
  getLeadById,
  logoutUser,
  updateLead,
} from "../services/authService";

const statuses = ["New", "Contacted", "Qualified", "Proposal", "Converted", "Lost"];
const priorities = ["Low", "Medium", "High"];
const sources = ["Website", "LinkedIn", "Referral", "Google", "Advertisement", "Email", "AI Generated", "Other"];
const industries = ["IT / Software", "Education", "Healthcare", "Finance", "E-commerce", "Real Estate", "Marketing", "Manufacturing", "Other"];
const emptyLead = { name: "", companyName: "", email: "", phone: "", website: "", source: "Other", industry: "Other", status: "New", priority: "Medium", notes: "", assignedTo: "" };
const statusStyle = { New: "bg-blue-50 text-blue-700", Contacted: "bg-amber-50 text-amber-700", Qualified: "bg-violet-50 text-violet-700", Proposal: "bg-indigo-50 text-indigo-700", Converted: "bg-emerald-50 text-emerald-700", Lost: "bg-slate-100 text-slate-600" };
const fieldClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

export default function Home() {
  const token = localStorage.getItem("accessToken");
  const [user] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  });
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyLead);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await getLeads({ limit: 100 });
      setLeads(data.leads || []);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
        window.location.assign("/login");
        return;
      }
      const status = err.response?.status;
      const responseDetail = typeof err.response?.data === "string"
        ? err.response.data
        : err.response?.data?.message || err.response?.data?.error;
      setError(responseDetail || (status
        ? `Could not load leads (HTTP ${status}). Check that the backend is updated and the request includes a valid login token.`
        : "Could not reach the backend. Check its API URL and that it is running."));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!token) { window.location.replace("/login"); return; }
    loadLeads();
  }, [token, loadLeads]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return leads;
    return leads.filter((lead) => [lead.name, lead.companyName, lead.email, lead.status].some((value) => value?.toLowerCase().includes(query)));
  }, [leads, search]);

  const stats = useMemo(() => ({
    total: leads.length,
    new: leads.filter((lead) => lead.status === "New").length,
    qualified: leads.filter((lead) => lead.status === "Qualified").length,
    converted: leads.filter((lead) => lead.status === "Converted").length,
  }), [leads]);

  const closeDialog = () => { setDialog(false); setEditingId(null); setForm(emptyLead); setError(""); };
  const openCreate = () => { setForm(emptyLead); setEditingId(null); setError(""); setDialog(true); };

  const openEdit = async (id) => {
    setError(""); setNotice(""); setSaving(true);
    try {
      const { data } = await getLeadById(id);
      const lead = data.lead;
      setForm(Object.fromEntries(Object.keys(emptyLead).map((key) => [key, lead[key] ?? emptyLead[key]])));
      setEditingId(id); setDialog(true);
    } catch (err) { setError(err.response?.data?.message || "Could not load lead details."); }
    finally { setSaving(false); }
  };

  const submitLead = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value !== ""));
    try {
      if (editingId) await updateLead(editingId, payload);
      else await createLead(payload);
      closeDialog(); setNotice(editingId ? "Lead updated." : "Lead created."); await loadLeads();
    } catch (err) {
      const status = err.response?.status;
      setError(err.response?.data?.message || (status ? `Could not save lead (HTTP ${status}).` : "Could not reach the backend while saving the lead."));
    }
    finally { setSaving(false); }
  };

  const removeLead = async (lead) => {
    if (!window.confirm(`Delete ${lead.name} from ${lead.companyName}?`)) return;
    setError(""); setNotice("");
    try { await deleteLead(lead._id); setNotice("Lead deleted."); await loadLeads(); }
    catch (err) { setError(err.response?.data?.message || "Could not delete lead."); }
  };

  const handleLogout = async () => {
    try { await logoutUser(); } catch { /* Expired sessions can still be cleared locally. */ }
    localStorage.removeItem("accessToken"); localStorage.removeItem("user"); window.location.assign("/login");
  };

  if (!token) return null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
          <a href="/home" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">AI</span><span className="text-lg font-bold tracking-tight">AI<span className="text-blue-600">CRM</span></span></a>
          <div className="flex items-center gap-4"><div className="hidden text-right sm:block"><p className="text-sm font-semibold">{user?.username || "CRM User"}</p><p className="text-xs text-slate-500">{user?.email || ""}</p></div><button onClick={handleLogout} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Log out</button></div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col overflow-hidden px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-blue-600">OVERVIEW</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Good to see you, {user?.username || "there"}</h1><p className="mt-2 text-slate-500">Here’s what’s happening with your leads.</p></div><div className="flex gap-2"><button onClick={loadLeads} disabled={loading} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{loading ? "Refreshing…" : "Refresh"}</button><button onClick={openCreate} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">+ Create lead</button></div></div>

        {error && !dialog && <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
        <section className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4" aria-label="Lead summary">{[["Total leads", stats.total, "All CRM leads"], ["New", stats.new, "Waiting for first contact"], ["Qualified", stats.qualified, "Ready for follow-up"], ["Converted", stats.converted, "Won customers"]].map(([label, value, caption]) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-4 lg:p-5"><p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight sm:mt-2 sm:text-3xl">{value}</p><p className="mt-0.5 hidden text-xs text-slate-400 sm:block">{caption}</p></article>)}</section>

        <section className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:mt-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 className="text-lg font-bold">Recent leads</h2><p className="mt-1 text-sm text-slate-500">Manage leads stored in your CRM</p></div><label className="w-full sm:w-72"><span className="sr-only">Search leads</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, company, email…" className={fieldClass} /></label></div>
          <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain md:hidden">{loading && leads.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">Loading leads…</div> : filteredLeads.length ? filteredLeads.map((lead) => <article key={lead._id} className="space-y-2 p-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words text-sm font-semibold text-slate-900">{lead.name}</h3><p className="break-words text-xs text-slate-500">{lead.companyName}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyle[lead.status] || "bg-slate-100 text-slate-600"}`}>{lead.status}</span></div><div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="break-all text-slate-600">{lead.email || "No email"}</span><span className="text-slate-500">{lead.priority || "Medium"}</span></div><div className="flex gap-2"><button onClick={() => openEdit(lead._id)} disabled={saving} className="min-h-9 flex-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700">View / edit</button><button onClick={() => removeLead(lead)} className="min-h-9 rounded-lg border border-red-200 px-4 text-xs font-semibold text-red-600">Delete</button></div></article>) : <div className="p-8 text-center text-sm text-slate-500">{search ? "No leads match your search." : "No leads yet. Create your first lead."}</div>}</div>
          <div className="hidden min-h-0 flex-1 overflow-auto md:block"><table className="w-full min-w-[850px] text-left text-sm"><thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Lead</th><th className="px-5 py-3 font-semibold">Company</th><th className="px-5 py-3 font-semibold">Email</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Priority</th><th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">
            {loading && leads.length === 0 ? <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-500">Loading leads…</td></tr> : filteredLeads.length ? filteredLeads.map((lead) => <tr key={lead._id} className="hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold">{lead.name}</td><td className="px-5 py-4 text-slate-600">{lead.companyName}</td><td className="px-5 py-4 text-slate-600">{lead.email || "—"}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[lead.status] || "bg-slate-100 text-slate-600"}`}>{lead.status}</span></td><td className="px-5 py-4 text-slate-600">{lead.priority || "Medium"}</td><td className="px-5 py-4 text-right"><div className="flex justify-end gap-2"><button onClick={() => openEdit(lead._id)} disabled={saving} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white">View / edit</button><button onClick={() => removeLead(lead)} className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">Delete</button></div></td></tr>) : <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-500">{search ? "No leads match your search." : "No leads yet. Create your first lead."}</td></tr>}
          </tbody></table></div><div className="border-t border-slate-100 px-6 py-3 text-xs text-slate-400">Showing {filteredLeads.length} of {leads.length} leads</div>
        </section>
      </main>

      {dialog && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-2 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}><section role="dialog" aria-modal="true" aria-labelledby="lead-dialog-title" className="my-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]"><form onSubmit={submitLead} className="flex min-h-0 flex-1 flex-col"><div className="flex shrink-0 items-start justify-between border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4"><div><h2 id="lead-dialog-title" className="text-xl font-bold">{editingId ? "Lead details" : "Create lead"}</h2><p className="mt-1 text-sm text-slate-500">Add contact and sales pipeline information.</p></div><button type="button" onClick={closeDialog} aria-label="Close" className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100">×</button></div>
        <div className="grid gap-4 overflow-y-auto overscroll-contain p-5 sm:grid-cols-2 sm:p-6"><label className="text-sm font-medium">Name <span className="text-red-500">*</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Lead name" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Company name <span className="text-red-500">*</span><input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Company name" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Phone number <span className="text-xs font-normal text-slate-400">(10 digits)</span><input inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="10 digit number" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Website<input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://example.com" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Source<select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className={`${fieldClass} mt-1`}>{sources.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium">Industry<select value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className={`${fieldClass} mt-1`}>{industries.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium">Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={`${fieldClass} mt-1`}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium">Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={`${fieldClass} mt-1`}>{priorities.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium sm:col-span-2">Assigned to <span className="text-xs font-normal text-slate-400">(optional user ID)</span><input value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="User ID" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium sm:col-span-2">Notes<textarea rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${fieldClass} mt-1`} /></label>
          {error && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{error}</p>}</div><div className="flex shrink-0 justify-end gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-6"><button type="button" onClick={closeDialog} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? "Saving…" : editingId ? "Save changes" : "Create lead"}</button></div></form></section></div>}
    </div>
  );
}
