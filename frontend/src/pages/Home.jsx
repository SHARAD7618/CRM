import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createLead,
  deleteLead,
  getLeads,
  getLeadById,
  addLeadNote,
  logoutUser,
  updateLead,
} from "../services/authService";

const statuses = ["New", "Contacted", "Qualified", "Proposal", "Converted", "Lost"];
const priorities = ["Low", "Medium", "High"];
const sources = ["Website", "LinkedIn", "Referral", "Google", "Advertisement", "Email", "AI Generated", "Other"];
const industries = ["IT / Software", "Education", "Healthcare", "Finance", "E-commerce", "Real Estate", "Marketing", "Manufacturing", "Other"];
const emptyLead = { name: "", companyName: "", email: "", phone: "", website: "", source: "Other", industry: "Other", status: "New", priority: "Medium", assignedTo: "", followUpDate: "" };
const statusStyle = { New: "border-blue-500/20 bg-blue-500/10 text-blue-300", Contacted: "border-amber-500/20 bg-amber-500/10 text-amber-300", Qualified: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300", Proposal: "border-violet-500/20 bg-violet-500/10 text-violet-300", Converted: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300", Lost: "border-zinc-700 bg-zinc-800 text-zinc-400" };
const priorityStyle = { High: "border-rose-500/20 bg-rose-500/10 text-rose-300", Medium: "border-amber-500/20 bg-amber-500/10 text-amber-300", Low: "border-zinc-700 bg-zinc-800 text-zinc-400" };
const fieldClass = "w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

export default function Home() {
  const token = localStorage.getItem("accessToken");
  const [user] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  });
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [noteDraft, setNoteDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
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
    return leads.filter((lead) => {
      const matchesQuery = !query || [lead.name, lead.companyName, lead.email, lead.status].some((value) => value?.toLowerCase().includes(query));
      return matchesQuery && (statusFilter === "All" || lead.status === statusFilter);
    });
  }, [leads, search, statusFilter]);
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
      setForm(Object.fromEntries(Object.keys(emptyLead).map((key) => [key, key === "followUpDate" ? (lead[key] ? new Date(lead[key]).toISOString().slice(0, 10) : "") : (lead[key] ?? emptyLead[key])])));
      setNoteDraft("");
      setEditingId(id); setDialog(true);
    } catch (err) { setError(err.response?.data?.message || "Could not load lead details."); }
    finally { setSaving(false); }
  };

  const submitLead = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value]).filter(([, value]) => value !== ""));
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

  const submitNote = async (event) => {
    event.preventDefault(); const text = noteDraft.trim(); if (!text || !editingId) return;
    setSaving(true); setError("");
    try { const { data } = await addLeadNote(editingId, text); setLeads((current) => current.map((lead) => lead._id === editingId ? data.lead : lead)); setNoteDraft(""); setNotice("Activity note added."); }
    catch (err) { setError(err.response?.data?.message || "Could not add note."); } finally { setSaving(false); }
  };

  const followUpBadge = (date) => {
    if (!date) return null;
    const day = new Date(date); const today = new Date();
    day.setHours(0, 0, 0, 0); today.setHours(0, 0, 0, 0);
    const urgent = day <= today;
    return <span className={`rounded-full px-2 py-1 text-[10px] font-medium ${urgent ? "bg-red-950 text-red-300" : "bg-zinc-800 text-zinc-300"}`}>Follow-up {day.toLocaleDateString()}</span>;
  };

  const exportLeadsCsv = () => {
    if (filteredLeads.length === 0) {
      setNotice("There are no leads to export.");
      return;
    }

    const columns = [
      ["Name", (lead) => lead.name],
      ["Company", (lead) => lead.companyName],
      ["Email", (lead) => lead.email],
      ["Status", (lead) => lead.status],
      ["Priority", (lead) => lead.priority],
      ["Follow-up Date", (lead) => lead.followUpDate ? new Date(lead.followUpDate).toLocaleDateString() : ""],
    ];
    const escapeCsv = (value) => {
      const text = String(value ?? "");
      return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const csv = `\uFEFF${[columns.map(([heading]) => heading), ...filteredLeads.map((lead) => columns.map(([, value]) => value(lead)))].map((row) => row.map(escapeCsv).join(",")).join("\r\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "leads.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const removeLead = async (lead) => {
    if (!window.confirm(`Delete ${lead.name} from ${lead.companyName}?`)) return;
    setError(""); setNotice("");
    try { await deleteLead(lead._id); setNotice("Lead deleted."); await loadLeads(); }
    catch (err) { setError(err.response?.data?.message || "Could not delete lead."); }
  };

  const handleLogout = async () => {
    try { await logoutUser(); } catch {}
    localStorage.removeItem("accessToken"); localStorage.removeItem("user"); window.location.assign("/login");
  };

  if (!token) return null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 sm:py-2.5 lg:px-8">
          <a href="/home" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-sm font-bold text-zinc-950">AI</span><span className="text-lg font-bold tracking-tight text-zinc-100">AI<span className="text-blue-400">CRM</span></span></a>
          <div className="flex items-center gap-4"><div className="hidden text-right sm:block"><p className="text-sm font-semibold text-zinc-100">{user?.username || "CRM User"}</p><p className="text-xs text-zinc-500">{user?.email || ""}</p></div><button onClick={handleLogout} className="rounded-lg border border-zinc-800 px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-zinc-900">Log out</button></div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col overflow-hidden px-4 py-3 sm:px-6 sm:py-3 lg:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold tracking-[0.18em] text-blue-400">OVERVIEW</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-100">Good to see you, {(user?.username || "there").replace(/\b\w/g, (letter) => letter.toUpperCase())}</h1><p className="mt-2 text-zinc-400">Here's what's happening with your leads.</p></div><div className="flex gap-2"><button onClick={loadLeads} disabled={loading} className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 disabled:opacity-60">{loading ? "Refreshing..." : "Refresh"}</button><button onClick={openCreate} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">+ Create lead</button></div></div>

        {error && !dialog && <div role="alert" className="mb-5 rounded-lg border border-red-900/70 bg-red-950/50 px-4 py-3 text-sm text-red-300">{error}</div>}
        {notice && <div role="status" className="mb-5 rounded-lg border border-emerald-900/70 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-300">{notice}</div>}
        <section className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4" aria-label="Lead summary">{[["Total leads", stats.total, "All CRM leads"], ["New", stats.new, "Waiting for first contact"], ["Qualified", stats.qualified, "Ready for follow-up"], ["Converted", stats.converted, "Won customers"]].map(([label, value, caption]) => <article key={label} className="rounded-xl border border-zinc-800 bg-zinc-900/70 transition hover:border-zinc-700 sm:rounded-2xl p-2.5 sm:p-3 lg:p-4"><p className="text-xs font-medium text-zinc-400 sm:text-sm">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-zinc-100 sm:mt-2 sm:text-3xl">{value}</p><p className="mt-0.5 hidden text-xs text-zinc-500 sm:block">{caption}</p></article>)}</section>

        <section className="mt-3 flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70 shadow-sm sm:mt-3">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 px-4 py-3 sm:px-5 sm:py-3"><div><h2 className="text-lg font-bold text-zinc-100">Recent leads</h2><p className="mt-1 text-sm text-zinc-400">Manage leads stored in your CRM</p></div><label className="w-full sm:w-72"><span className="sr-only">Search leads</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, company, email..." className={fieldClass} /></label><div className="flex gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-1">{["All", "New", "Qualified", "Converted"].map((filter) => <button type="button" key={filter} onClick={() => setStatusFilter(filter)} className={`rounded-md px-2.5 py-1.5 text-xs ${statusFilter === filter ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}>{filter}</button>)}</div><button type="button" onClick={exportLeadsCsv} disabled={filteredLeads.length === 0} className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50">Export CSV</button></div>
          <div className="min-h-0 flex-1 divide-y divide-zinc-800 overflow-y-auto overscroll-contain md:hidden">{loading && leads.length === 0 ? <div className="p-8 text-center text-sm text-zinc-400">Loading leads...</div> : filteredLeads.length ? filteredLeads.map((lead) => <article key={lead._id} className="space-y-2 p-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words text-sm font-semibold text-zinc-100">{lead.name}</h3><p className="break-words text-xs text-zinc-400">{lead.companyName}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyle[lead.status] || "bg-slate-100 text-zinc-400"}`}>{lead.status}</span></div><div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="break-all text-zinc-400">{lead.email || "-"}</span><span className="text-zinc-400">{lead.priority || "Medium"}</span>{followUpBadge(lead.followUpDate)}</div><div className="flex gap-2"><button onClick={() => openEdit(lead._id)} disabled={saving} className="min-h-9 flex-1 rounded-lg border border-zinc-800 px-3 text-xs font-semibold text-zinc-300">View / edit</button><button onClick={() => removeLead(lead)} className="min-h-9 rounded-lg border border-rose-900/60 px-4 text-xs font-semibold text-rose-400">Delete</button></div></article>) : <div className="p-8 text-center text-sm text-zinc-400">{search ? "No leads match your search." : "No leads yet. Create your first lead."}</div>}</div>
          <div className="hidden min-h-0 flex-1 overflow-auto md:block"><table className="w-full min-w-[850px] text-left text-sm"><thead className="sticky top-0 bg-zinc-950 text-xs uppercase tracking-wide text-zinc-500"><tr><th className="px-5 py-3 font-semibold">Lead</th><th className="px-5 py-3 font-semibold">Company</th><th className="px-5 py-3 font-semibold">Email</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Priority</th><th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead><tbody className="divide-y divide-zinc-800">
            {loading && leads.length === 0 ? <tr><td colSpan="6" className="px-6 py-12 text-center text-zinc-400">Loading leads...</td></tr> : filteredLeads.length ? filteredLeads.map((lead) => <tr key={lead._id} className="hover:bg-zinc-800/40"><td className="px-5 py-2.5 font-semibold text-zinc-100">{lead.name}</td><td className="px-5 py-2.5 text-zinc-400">{lead.companyName}</td><td className="px-5 py-2.5 text-zinc-400">{lead.email || "-"}</td><td className="px-5 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[lead.status] || "bg-slate-100 text-zinc-400"}`}>{lead.status}</span></td><td className="px-5 py-2.5 text-zinc-400">{lead.priority || "Medium"}<div className="mt-1">{followUpBadge(lead.followUpDate)}</div></td><td className="px-5 py-2.5 text-right"><div className="flex justify-end gap-2"><button onClick={() => openEdit(lead._id)} disabled={saving} className="rounded-md border border-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800">View / edit</button><button onClick={() => removeLead(lead)} className="rounded-md border border-rose-900/60 px-2.5 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-950/40">Delete</button></div></td></tr>) : <tr><td colSpan="6" className="px-6 py-12 text-center text-zinc-400">{search ? "No leads match your search." : "No leads yet. Create your first lead."}</td></tr>}
          </tbody></table></div><div className="border-t border-zinc-800 px-6 py-3 text-xs text-zinc-500">Showing {filteredLeads.length} of {leads.length} leads</div>
        </section>
      </main>

      {dialog && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-2 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}><section role="dialog" aria-modal="true" aria-labelledby="lead-dialog-title" className="my-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]"><form onSubmit={submitLead} className="flex min-h-0 flex-1 flex-col"><div className="flex shrink-0 items-start justify-between border-b border-zinc-800 px-4 py-2 sm:px-6 sm:py-2.5"><div><h2 id="lead-dialog-title" className="text-xl font-bold">{editingId ? "Lead details" : "Create lead"}</h2><p className="mt-1 text-sm text-zinc-400">Add contact and sales pipeline information.</p></div><button type="button" onClick={closeDialog} aria-label="Close" className="rounded-lg px-2 py-1 text-xl text-zinc-500 hover:bg-zinc-800">x</button></div>
        <div className="grid gap-4 overflow-y-auto overscroll-contain p-5 sm:grid-cols-2 sm:p-6"><label className="text-sm font-medium">Name <span className="text-red-500">*</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Lead name" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Company name <span className="text-red-500">*</span><input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Company name" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Phone number <span className="text-xs font-normal text-zinc-500">(10 digits)</span><input inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="10 digit number" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Website<input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://example.com" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium">Source<select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className={`${fieldClass} mt-1`}>{sources.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium">Industry<select value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className={`${fieldClass} mt-1`}>{industries.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium">Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={`${fieldClass} mt-1`}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium">Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={`${fieldClass} mt-1`}>{priorities.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-sm font-medium sm:col-span-2">Assigned to <span className="text-xs font-normal text-zinc-500">(optional user ID)</span><input value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="User ID" className={`${fieldClass} mt-1`} /></label><label className="text-sm font-medium text-zinc-300 sm:col-span-2">Follow-up date<input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} className={`${fieldClass} mt-1`} /></label>{editingId && <section className="sm:col-span-2"><h3 className="mb-2 text-sm font-semibold text-zinc-200">Activity notes</h3><form onSubmit={submitNote} className="flex gap-2"><input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Add an activity note..." className={fieldClass} /><button disabled={saving || !noteDraft.trim()} className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add Note</button></form><div className="mt-3 max-h-40 space-y-2 overflow-y-auto">{(leads.find((item) => item._id === editingId)?.notes || []).slice().sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)).map((note,index) => <article key={note._id || index} className="rounded-lg bg-zinc-800 p-3"><p className="whitespace-pre-wrap text-sm text-zinc-200">{note.text}</p><time className="mt-1 block text-xs text-zinc-500">{new Date(note.createdAt).toLocaleString()}</time></article>)}</div></section>}
          {error && <p role="alert" className="text-sm text-rose-400 sm:col-span-2">{error}</p>}</div><div className="flex shrink-0 justify-end gap-3 border-t border-zinc-800 bg-zinc-900 px-5 py-2.5 sm:px-6"><button type="button" onClick={closeDialog} className="rounded-lg border border-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300">Cancel</button><button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? "Saving..." : editingId ? "Save changes" : "Create lead"}</button></div></form></section></div>}
    </div>
  );
}






