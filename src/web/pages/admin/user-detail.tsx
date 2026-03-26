import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { AdminLayout } from "../../components/admin-layout";
import { adminFetch } from "../../lib/admin-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Save, Loader2, CreditCard,
  CheckCircle, Clock, XCircle, Trash2, Plus
} from "lucide-react";
import { toast } from "sonner";

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // Sub edit
  const [subStatus, setSubStatus] = useState("active");
  const [subDays, setSubDays] = useState("30");
  const [subSaving, setSubSaving] = useState(false);

  const load = () => {
    adminFetch(`/api/admin/users/${id}`).then(r => r.json()).then(d => {
      setData(d);
      setName(d.user?.name || "");
      setEmail(d.user?.email || "");
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, [id]);

  const saveUser = async () => {
    setSaving(true);
    const res = await adminFetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name, email }),
    });
    const d = await res.json();
    if (d.ok) { toast.success("Сохранено"); load(); }
    else toast.error(d.error);
    setSaving(false);
  };

  const saveSub = async () => {
    setSubSaving(true);
    const body: any = { status: subStatus };
    if (subStatus === "active") body.daysToAdd = parseInt(subDays);
    if (subStatus === "trial") body.trialDays = parseInt(subDays);

    const res = await adminFetch(`/api/admin/subscriptions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (d.ok) { toast.success("Подписка обновлена"); load(); }
    else toast.error(d.error);
    setSubSaving(false);
  };

  const deleteSub = async () => {
    if (!confirm("Удалить подписку?")) return;
    await adminFetch(`/api/admin/subscriptions/${id}`, { method: "DELETE" });
    toast("Подписка удалена");
    load();
  };

  const deleteUser = async () => {
    if (!confirm("Удалить пользователя полностью? Необратимо.")) return;
    await adminFetch(`/api/admin/users/${id}`, { method: "DELETE" });
    toast.success("Удалён");
    navigate("/admin/users");
  };

  const subStatusMap: Record<string, { icon: any; cls: string; label: string }> = {
    active: { icon: CheckCircle, cls: "text-green-400", label: "Активна" },
    trial: { icon: Clock, cls: "text-blue-400", label: "Пробный" },
    expired: { icon: XCircle, cls: "text-red-400", label: "Истекла" },
    cancelled: { icon: XCircle, cls: "text-slate-400", label: "Отменена" },
  };

  if (loading) return (
    <AdminLayout>
      <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-[#00AAFF]" /></div>
    </AdminLayout>
  );

  const sub = data?.subscription;
  const subInfo = sub ? subStatusMap[sub.status] : null;

  return (
    <AdminLayout>
      <div className="p-6 max-w-2xl">
        {/* Back */}
        <button onClick={() => navigate("/admin/users")} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-6 transition-colors">
          <ArrowLeft size={16} /> Пользователи
        </button>

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#00AAFF]/10 flex items-center justify-center text-lg font-bold text-[#00AAFF]">
              {data?.user?.name?.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{data?.user?.name}</h1>
              <p className="text-sm text-slate-400">{data?.user?.email}</p>
            </div>
          </div>
          <button onClick={deleteUser} className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 transition-colors">
            <Trash2 size={14} /> Удалить
          </button>
        </div>

        {/* Edit user */}
        <div className="bg-[#141928] rounded-xl border border-slate-700/50 p-5 mb-4">
          <h2 className="text-sm font-semibold text-white mb-4">Данные пользователя</h2>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <Label className="text-xs text-slate-400 mb-1.5 block">Имя</Label>
              <Input value={name} onChange={e => setName(e.target.value)}
                className="bg-[#1E2535] border-slate-600 text-white" />
            </div>
            <div>
              <Label className="text-xs text-slate-400 mb-1.5 block">Email</Label>
              <Input value={email} onChange={e => setEmail(e.target.value)}
                className="bg-[#1E2535] border-slate-600 text-white" />
            </div>
          </div>
          <Button onClick={saveUser} disabled={saving} size="sm"
            className="bg-[#00AAFF] hover:bg-[#0088CC] text-white gap-1.5">
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Сохранить
          </Button>
        </div>

        {/* Subscription */}
        <div className="bg-[#141928] rounded-xl border border-slate-700/50 p-5 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Подписка</h2>
            {sub && (
              <button onClick={deleteSub} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                <Trash2 size={12} /> Удалить
              </button>
            )}
          </div>

          {sub ? (
            <div className="mb-4 p-3 bg-[#1E2535] rounded-lg flex items-center gap-3">
              {subInfo && <subInfo.icon size={16} className={subInfo.cls} />}
              <div className="text-sm text-white">{subInfo?.label}</div>
              {sub.currentPeriodEnd && (
                <div className="ml-auto text-xs text-slate-400">
                  до {new Date(sub.currentPeriodEnd).toLocaleDateString("ru-RU")}
                </div>
              )}
              {sub.trialEndsAt && (
                <div className="ml-auto text-xs text-slate-400">
                  до {new Date(sub.trialEndsAt).toLocaleDateString("ru-RU")}
                </div>
              )}
            </div>
          ) : (
            <div className="mb-4 p-3 bg-[#1E2535] rounded-lg text-sm text-slate-400">Подписки нет</div>
          )}

          {/* Manage sub */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {["active", "trial", "expired", "cancelled"].map(s => (
              <button key={s}
                onClick={() => setSubStatus(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${subStatus === s ? "bg-[#00AAFF] text-white" : "bg-[#1E2535] text-slate-400 hover:text-white"}`}
              >
                {{ active: "Активна", trial: "Триал", expired: "Истекла", cancelled: "Отмена" }[s]}
              </button>
            ))}
          </div>

          {(subStatus === "active" || subStatus === "trial") && (
            <div className="mb-3">
              <Label className="text-xs text-slate-400 mb-1.5 block">
                {subStatus === "active" ? "Дней подписки" : "Дней триала"}
              </Label>
              <Input value={subDays} onChange={e => setSubDays(e.target.value)} type="number" min="1"
                className="bg-[#1E2535] border-slate-600 text-white w-32" />
            </div>
          )}

          <Button onClick={saveSub} disabled={subSaving} size="sm"
            className="bg-[#00AAFF] hover:bg-[#0088CC] text-white gap-1.5">
            {subSaving ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
            Применить
          </Button>
        </div>

        {/* Invoices */}
        <div className="bg-[#141928] rounded-xl border border-slate-700/50 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">
            Инвойсы <span className="text-slate-500 font-normal ml-1">({data?.invoices?.length || 0})</span>
          </h2>
          {data?.invoices?.length === 0 ? (
            <p className="text-sm text-slate-500">Нет инвойсов</p>
          ) : (
            <div className="space-y-2">
              {data?.invoices?.map((inv: any) => (
                <div key={inv.id} className="flex items-center justify-between p-3 bg-[#1E2535] rounded-lg">
                  <div>
                    <div className="text-xs font-mono text-slate-300">{inv.cryptocloudInvoiceId}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{new Date(inv.createdAt).toLocaleDateString("ru-RU")}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">${inv.amountUsd}</span>
                    <Badge className={`text-xs border-0 ${inv.status === "paid" ? "bg-green-900 text-green-300" : "bg-slate-700 text-slate-300"}`}>
                      {inv.status === "paid" ? "Оплачен" : inv.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
