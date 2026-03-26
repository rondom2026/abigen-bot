import { useEffect, useState } from "react";
import { Link } from "wouter";
import { AdminLayout } from "../../components/admin-layout";
import { adminFetch } from "../../lib/admin-auth";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, ChevronRight, Loader2, CheckCircle, Clock, XCircle, CreditCard } from "lucide-react";
import { toast } from "sonner";

export default function AdminSubscriptions() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const load = () => {
    setLoading(true);
    adminFetch("/api/admin/users").then(r => r.json()).then(d => {
      setUsers(d.users || []);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const quickAction = async (userId: string, status: string, days: number) => {
    await adminFetch(`/api/admin/subscriptions/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, daysToAdd: days, trialDays: days }),
    });
    toast.success("Подписка обновлена");
    load();
  };

  const filtered = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (filter === "all") return true;
    return u.subscription?.status === filter || (!u.subscription && filter === "none");
  });

  const statusIcon: Record<string, any> = {
    active: <CheckCircle size={14} className="text-green-400" />,
    trial: <Clock size={14} className="text-blue-400" />,
    expired: <XCircle size={14} className="text-red-400" />,
    cancelled: <XCircle size={14} className="text-slate-400" />,
  };

  const statusLabel: Record<string, string> = {
    active: "Активна", trial: "Триал", expired: "Истекла", cancelled: "Отменена",
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-white">Подписки</h1>
          <p className="text-sm text-slate-400">Управление подписками пользователей</p>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {["all", "active", "trial", "expired", "none"].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-[#00AAFF] text-white" : "bg-[#141928] border border-slate-700/50 text-slate-400 hover:text-white"}`}>
              {{ all: "Все", active: "Активные", trial: "Триал", expired: "Истекшие", none: "Без подписки" }[f]}
            </button>
          ))}
        </div>

        <div className="relative mb-4">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Поиск..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 bg-[#141928] border-slate-600 text-white placeholder:text-slate-500" />
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-[#00AAFF]" /></div>
        ) : (
          <div className="bg-[#141928] rounded-xl border border-slate-700/50 overflow-hidden">
            {filtered.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-sm">Ничего не найдено</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700/50">
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium">Пользователь</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium">Статус</th>
                    <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium hidden md:table-cell">До</th>
                    <th className="px-4 py-3 text-xs text-slate-400 font-medium text-right">Быстро</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u, i) => {
                    const sub = u.subscription;
                    const endDate = sub?.currentPeriodEnd || sub?.trialEndsAt;
                    return (
                      <tr key={u.id} className={`border-b border-slate-700/30 hover:bg-slate-700/10 ${i === filtered.length - 1 ? "border-b-0" : ""}`}>
                        <td className="px-4 py-3">
                          <div className="text-sm text-white font-medium">{u.name}</div>
                          <div className="text-xs text-slate-400">{u.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          {sub ? (
                            <div className="flex items-center gap-1.5">
                              {statusIcon[sub.status]}
                              <span className="text-xs text-white">{statusLabel[sub.status]}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">Нет</span>
                          )}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-xs text-slate-400">
                            {endDate ? new Date(endDate).toLocaleDateString("ru-RU") : "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end">
                            <button onClick={() => quickAction(u.id, "active", 30)}
                              className="px-2 py-1 text-xs bg-green-900/50 text-green-300 rounded hover:bg-green-900 transition-colors">
                              +30д
                            </button>
                            <button onClick={() => quickAction(u.id, "trial", 7)}
                              className="px-2 py-1 text-xs bg-blue-900/50 text-blue-300 rounded hover:bg-blue-900 transition-colors">
                              +7д
                            </button>
                            <button onClick={() => quickAction(u.id, "expired", 0)}
                              className="px-2 py-1 text-xs bg-red-900/50 text-red-300 rounded hover:bg-red-900 transition-colors">
                              Откл
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/users/${u.id}`}>
                            <a className="text-slate-400 hover:text-white transition-colors">
                              <ChevronRight size={16} />
                            </a>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
