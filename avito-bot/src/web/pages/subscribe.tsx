import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2, Bitcoin, Zap, Shield, MessageSquare, Bot, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface SubInfo {
  status: string;
  hasAccess: boolean;
  daysLeft: number | null;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
}

export default function SubscribePage() {
  const [, navigate] = useLocation();
  const [sub, setSub] = useState<SubInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetch("/api/subscription")
      .then(r => r.json())
      .then(data => { setSub(data); setLoading(false); });
  }, []);

  const createInvoice = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/subscription/create-invoice", { method: "POST" });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setInvoiceId(data.invoiceId);
      window.open(data.paymentLink, "_blank");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setCreating(false);
    }
  };

  const checkPayment = async () => {
    if (!invoiceId) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/subscription/invoice/${invoiceId}/status`);
      const data = await res.json();
      if (data.subscription?.hasAccess) {
        toast.success("Оплата подтверждена! Подписка активирована.");
        navigate("/");
      } else {
        toast("Платёж ещё не подтверждён. Попробуйте через минуту.");
        setSub(data.subscription);
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setChecking(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center">
      <Loader2 size={32} className="animate-spin text-[#00AAFF]" />
    </div>
  );

  // Already has access
  if (sub?.hasAccess && !invoiceId) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#00C853] p-8 max-w-sm w-full text-center">
          <CheckCircle size={48} className="text-[#00C853] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">Подписка активна</h2>
          <p className="text-sm text-[#757575]">
            {sub.status === "trial"
              ? `Пробный период: осталось ${sub.daysLeft} дн.`
              : `Действует ещё ${sub.daysLeft} дн.`}
          </p>
          <Button className="mt-6 bg-[#00AAFF] hover:bg-[#0088CC] text-white w-full" onClick={() => navigate("/")}>
            Перейти к боту
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-[#00AAFF] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Bot size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#1A1A1A]">Подписка на Avito AI Bot</h1>
          <p className="text-sm text-[#757575] mt-1">
            {sub?.status === "expired" || sub?.status === "cancelled"
              ? "Ваш пробный период закончился. Оформите подписку."
              : "Полный доступ ко всем функциям бота"}
          </p>
        </div>

        {/* Expired notice */}
        {(sub?.status === "expired" || sub?.status === "cancelled") && (
          <div className="flex items-start gap-2 bg-orange-50 border border-orange-200 rounded-xl p-4 mb-4">
            <AlertCircle size={16} className="text-orange-500 mt-0.5 shrink-0" />
            <p className="text-sm text-orange-700">
              {sub.status === "expired" ? "Пробный период завершён. Для продолжения оформите подписку." : "Подписка отменена."}
            </p>
          </div>
        )}

        {/* Pricing card */}
        <div className="bg-white rounded-2xl border-2 border-[#00AAFF] p-6 shadow-sm mb-4">
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <span className="text-4xl font-bold text-[#1A1A1A]">$10</span>
              <span className="text-[#757575] text-sm ml-1">/ месяц</span>
            </div>
            <div className="bg-[#E8F5FF] text-[#00AAFF] text-xs font-semibold px-3 py-1 rounded-full">
              Криптовалюта
            </div>
          </div>

          <ul className="space-y-3 mb-6">
            {[
              [MessageSquare, "Автоответы на все объявления"],
              [Zap, "Неограниченные диалоги"],
              [Bot, "Настраиваемые AI сценарии"],
              [Shield, "История всех чатов"],
            ].map(([Icon, text]: any) => (
              <li key={text} className="flex items-center gap-3 text-sm text-[#1A1A1A]">
                <CheckCircle size={16} className="text-[#00C853] shrink-0" />
                {text}
              </li>
            ))}
          </ul>

          {!invoiceId ? (
            <Button
              onClick={createInvoice}
              disabled={creating}
              className="w-full bg-[#00AAFF] hover:bg-[#0088CC] text-white h-12 font-semibold text-base gap-2"
            >
              {creating
                ? <><Loader2 size={16} className="animate-spin" /> Создаём счёт...</>
                : <><Bitcoin size={16} /> Оплатить криптовалютой</>
              }
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="bg-[#E8F5FF] rounded-xl p-4 text-sm text-center">
                <p className="font-medium text-[#00AAFF] mb-1">Счёт создан!</p>
                <p className="text-[#757575] text-xs">Оплатите в открывшейся вкладке, затем нажмите «Проверить оплату»</p>
              </div>
              <Button
                onClick={checkPayment}
                disabled={checking}
                className="w-full bg-[#00C853] hover:bg-green-600 text-white h-12 font-semibold gap-2"
              >
                {checking ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                Проверить оплату
              </Button>
              <Button variant="outline" onClick={createInvoice} disabled={creating} className="w-full text-sm">
                Создать новый счёт
              </Button>
            </div>
          )}
        </div>

        {/* Crypto notice */}
        <div className="bg-[#F5F5F5] rounded-xl p-4 text-xs text-[#757575] text-center">
          <Bitcoin size={14} className="inline mr-1" />
          Принимаем BTC, ETH, USDT, SOL и другие криптовалюты через CryptoCloud
        </div>
      </div>
    </div>
  );
}
