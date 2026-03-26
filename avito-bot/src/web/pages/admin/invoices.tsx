import { useEffect, useState } from "react";
import { AdminLayout } from "../../components/admin-layout";
import { adminFetch } from "../../lib/admin-auth";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, CheckCircle, Loader2, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export default function AdminInvoices() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const load = () => {
    setLoading(true);
    adminFetch("/api/admin/invoices").then(r => r.json()).then(d => {
      setInvoices(d.invoices || []);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const markPaid = async (inv: any) => {
    if (!confirm(`Пометить инвойс ${inv.cryptocloudInvoiceId} как оплаченный и активировать подписку?`)) return;
    const res = await adminFetch(`/api/admin/invoices/${inv.id}/mark-paid`, { method: "PATCH" });
    const d = await res.json();
    if (d.ok) { toast.success("Инвойс оплачен, подписка активирована"); load(); }
    else toast.error(d.error);
  };

  const deleteInv = async (inv: any) => {
    if (!confirm("Удалить инвойс?")) return;
    await adminFetch(`/api/admin/invoices/${inv.id}`, { method: "DELETE" });
    toast("Удалён");
    load();
  };

  const filtered = invoices.filter(inv => {
    const matchSearch =
      inv.cryptocloudInvoiceId?.toLowerCase().includes(search.toLowerCase()) ||
      inv.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      inv.user?.name?.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (filter === "all") return true;
    return inv.status === filter;
  });

  const paidCount = invoices.filter(i => i.status === "paid").length;
  const totalRevenue = paidCount * 10;

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">Платежи</h1>
            <p className="text-sm text-slate-400">{paidCount} оплачено · ${totalRevenue} выручка</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-4">
          {["all", "paid", "created", "cancelled"].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-[#00AAFF] text-white" : "bg-[#141928] border border-slate-700/50 text-slate-400 hover:text-white"}`}>
              {{ all: "Все", paid: "Оплачены", created: "Ожидают", cancelled: "Отменены" }[f]}
            </button>
          ))}
        </div>

        <div className="relative mb-4">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Поиск по ID или email..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 bg-[#141928] border-slate-600 text-white placeholder:text-slate-500" />
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-[#00AAFF]" /></div>
        ) : (
          <div className="bg-[#141928] rounded-xl border border-slate-700/50 overflow-hidden">
            {filtered.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-sm">Нет платежей</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700/50">
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium">Invoice ID</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium hidden md:table-cell">Пользователь</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium">Сумма</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium">Статус</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium hidden md:table-cell">Дата</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((inv, i) => (
                    <tr key={inv.id} className={`border-b border-slate-700/30 hover:bg-slate-700/10 ${i === filtered.length - 1 ? "border-b-0" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-slate-300">{inv.cryptocloudInvoiceId}</span>
                          <a href={inv.paymentLink} target="_blank" rel="noopener noreferrer"
                            className="text-slate-500 hover:text-[#00AAFF]">
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        {inv.user ? (
                          <div>
                            <div className="text-xs text-white">{inv.user.name}</div>
                            <div className="text-xs text-slate-400">{inv.user.email}</div>
                          </div>
                        ) : <span className="text-xs text-slate-500">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-semibold text-white">${inv.amountUsd}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs border-0 ${inv.status === "paid" ? "bg-green-900 text-green-300" : inv.status === "created" ? "bg-amber-900 text-amber-300" : "bg-slate-700 text-slate-300"}`}>
                          {{ paid: "Оплачен", created: "Ожидает", cancelled: "Отменён", partial: "Частично" }[inv.status] || inv.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-xs text-slate-400">
                          {new Date(inv.createdAt).toLocaleDateString("ru-RU")}
                          {inv.paidAt && <span className="text-green-400 ml-1">✓ {new Date(inv.paidAt).toLocaleDateString("ru-RU")}</span>}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          {inv.status !== "paid" && (
                            <button onClick={() => markPaid(inv)} title="Пометить оплаченным"
                              className="text-slate-500 hover:text-green-400 transition-colors">
                              <CheckCircle size={15} />
                            </button>
                          )}
                          <button onClick={() => deleteInv(inv)}
                            className="text-slate-500 hover:text-red-400 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
