import { useEffect, useState } from "react";
import { AdminLayout } from "../../components/admin-layout";
import { adminFetch } from "../../lib/admin-auth";
import { Users, CreditCard, TrendingUp, Receipt, Clock, XCircle, Loader2 } from "lucide-react";

interface Stats {
  totalUsers: number;
  activeSubscriptions: number;
  trialSubscriptions: number;
  expiredSubscriptions: number;
  paidInvoices: number;
  totalRevenue: number;
}

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) {
  return (
    <div className="bg-[#141928] rounded-xl border border-slate-700/50 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-slate-400">{label}</div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch("/api/admin/stats")
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false); });
  }, []);

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-white">Дашборд</h1>
          <p className="text-sm text-slate-400 mt-0.5">Общая статистика</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 size={28} className="animate-spin text-[#00AAFF]" /></div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
              <StatCard icon={Users} label="Всего пользователей" value={stats.totalUsers} color="bg-[#00AAFF]" />
              <StatCard icon={CreditCard} label="Активных подписок" value={stats.activeSubscriptions} color="bg-[#00C853]" />
              <StatCard icon={Clock} label="Пробный период" value={stats.trialSubscriptions} color="bg-amber-500" />
              <StatCard icon={XCircle} label="Истёкших" value={stats.expiredSubscriptions} color="bg-red-500" />
              <StatCard icon={Receipt} label="Оплаченных инвойсов" value={stats.paidInvoices} color="bg-purple-500" />
              <StatCard icon={TrendingUp} label="Общая выручка" value={`$${stats.totalRevenue}`} color="bg-emerald-500" />
            </div>

            {/* Quick nav cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { href: "/admin/users", title: "Пользователи", desc: `${stats.totalUsers} зарегистрировано`, color: "text-[#00AAFF]" },
                { href: "/admin/subscriptions", title: "Подписки", desc: `${stats.activeSubscriptions} активных`, color: "text-[#00C853]" },
                { href: "/admin/invoices", title: "Платежи", desc: `${stats.paidInvoices} оплачено`, color: "text-purple-400" },
              ].map(card => (
                <a
                  key={card.href}
                  href={card.href}
                  className="bg-[#141928] rounded-xl border border-slate-700/50 p-5 hover:border-slate-500 transition-colors"
                >
                  <div className={`font-semibold ${card.color} mb-1`}>{card.title}</div>
                  <div className="text-sm text-slate-400">{card.desc}</div>
                </a>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
