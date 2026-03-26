import { useEffect, useState } from "react";
import { Link } from "wouter";
import { AdminLayout } from "../../components/admin-layout";
import { adminFetch } from "../../lib/admin-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search, Trash2, ChevronRight, Loader2,
  Crown, Clock, XCircle, UserX
} from "lucide-react";
import { toast } from "sonner";

interface UserRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  subscription: { status: string; trialEndsAt?: string; currentPeriodEnd?: string } | null;
}

function SubBadge({ sub }: { sub: UserRow["subscription"] }) {
  if (!sub) return <Badge variant="secondary" className="text-xs bg-slate-700 text-slate-300">Нет</Badge>;
  const map: Record<string, any> = {
    active: { label: "Активна", cls: "bg-green-900 text-green-300" },
    trial: { label: "Триал", cls: "bg-blue-900 text-blue-300" },
    expired: { label: "Истекла", cls: "bg-red-900 text-red-300" },
    cancelled: { label: "Отменена", cls: "bg-slate-700 text-slate-300" },
  };
  const m = map[sub.status] || map.expired;
  return <Badge className={`text-xs border-0 ${m.cls}`}>{m.label}</Badge>;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetch_ = () => {
    setLoading(true);
    adminFetch("/api/admin/users").then(r => r.json()).then(d => {
      setUsers(d.users || []);
      setLoading(false);
    });
  };

  useEffect(() => { fetch_(); }, []);

  const deleteUser = async (u: UserRow) => {
    if (!confirm(`Удалить пользователя ${u.email}? Это необратимо.`)) return;
    setDeleting(u.id);
    const res = await adminFetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.ok) { toast.success("Пользователь удалён"); fetch_(); }
    else toast.error(data.error);
    setDeleting(null);
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">Пользователи</h1>
            <p className="text-sm text-slate-400">{users.length} зарегистрировано</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Поиск по имени или email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 bg-[#141928] border-slate-600 text-white placeholder:text-slate-500"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-[#00AAFF]" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <UserX size={36} className="mx-auto mb-3 opacity-40" />
            <p>{search ? "Ничего не найдено" : "Нет пользователей"}</p>
          </div>
        ) : (
          <div className="bg-[#141928] rounded-xl border border-slate-700/50 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium">Пользователь</th>
                  <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium hidden md:table-cell">Email</th>
                  <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium">Подписка</th>
                  <th className="text-left px-4 py-3 text-xs text-slate-400 font-medium hidden md:table-cell">Регистрация</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => (
                  <tr key={u.id} className={`border-b border-slate-700/30 hover:bg-slate-700/10 transition-colors ${i === filtered.length - 1 ? "border-b-0" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#00AAFF]/10 flex items-center justify-center text-xs font-bold text-[#00AAFF] shrink-0">
                          {u.name.slice(0, 1).toUpperCase()}
                        </div>
                        <span className="text-sm text-white font-medium">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-sm text-slate-300">{u.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <SubBadge sub={u.subscription} />
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-xs text-slate-400">
                        {new Date(u.createdAt).toLocaleDateString("ru-RU")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <Link href={`/admin/users/${u.id}`}>
                          <a className="text-slate-400 hover:text-white transition-colors">
                            <ChevronRight size={16} />
                          </a>
                        </Link>
                        <button
                          onClick={() => deleteUser(u)}
                          disabled={deleting === u.id}
                          className="text-slate-500 hover:text-red-400 transition-colors"
                        >
                          {deleting === u.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
