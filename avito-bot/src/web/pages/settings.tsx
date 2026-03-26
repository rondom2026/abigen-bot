import { useEffect, useState } from "react";
import { Layout } from "../components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, CheckCircle, ExternalLink, Loader2, Unlink, RefreshCw, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface SettingsState {
  client_id_set: boolean;
  client_secret_set: boolean;
  client_id_masked: string;
  token_expires_at: string;
  avito_user_id: string;
}

export default function SettingsPage() {
  const [state, setState] = useState<SettingsState | null>(null);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchState = async () => {
    const res = await fetch("/api/settings");
    const data = await res.json();
    setState(data);
    setLoading(false);
  };

  useEffect(() => { fetchState(); }, []);

  const isConnected = state?.client_id_set && state?.client_secret_set;

  const connect = async () => {
    if (!clientId.trim() || !clientSecret.trim()) {
      toast.error("Заполните оба поля");
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const res = await fetch("/api/settings/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId, client_secret: clientSecret }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      toast.success("Авито успешно подключён!");
      setClientId("");
      setClientSecret("");
      fetchState();
    } catch (e: any) {
      setError(e.message);
      toast.error(e.message);
    } finally {
      setConnecting(false);
    }
  };

  const refreshToken = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/settings/refresh-token", { method: "POST" });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      toast.success("Токен обновлён");
      fetchState();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setRefreshing(false);
    }
  };

  const disconnect = async () => {
    if (!confirm("Отключить аккаунт Авито? Сценарии и диалоги сохранятся.")) return;
    await fetch("/api/settings/disconnect", { method: "DELETE" });
    toast("Аккаунт отключён");
    fetchState();
  };

  const tokenExpiresAt = state?.token_expires_at ? new Date(state.token_expires_at) : null;
  const tokenExpired = tokenExpiresAt ? tokenExpiresAt < new Date() : false;
  const tokenExpiresIn = tokenExpiresAt
    ? Math.round((tokenExpiresAt.getTime() - Date.now()) / 60000)
    : null;

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-xl mx-auto">
        <h1 className="text-xl font-bold text-[#1A1A1A] mb-1">Настройки</h1>
        <p className="text-sm text-[#757575] mb-6">Подключение к Авито через OAuth 2.0</p>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 size={28} className="animate-spin text-[#00AAFF]" /></div>
        ) : isConnected ? (
          // ── CONNECTED STATE ──
          <div className="space-y-4">
            {/* Status card */}
            <div className="bg-white rounded-xl border border-[#00C853] p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle size={18} className="text-[#00C853]" />
                  <span className="font-semibold text-[#1A1A1A]">Авито подключён</span>
                </div>
                <div className="w-2 h-2 rounded-full bg-[#00C853] animate-pulse" />
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#757575]">Client ID</span>
                  <span className="font-mono text-[#1A1A1A]">{state?.client_id_masked}</span>
                </div>
                {state?.avito_user_id && (
                  <div className="flex justify-between">
                    <span className="text-[#757575]">User ID</span>
                    <span className="font-mono text-[#1A1A1A]">{state.avito_user_id}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#757575]">Токен истекает</span>
                  <span className={tokenExpired ? "text-[#F44336]" : "text-[#00C853]"}>
                    {tokenExpired
                      ? "Истёк — обновите"
                      : tokenExpiresIn !== null
                        ? `через ${tokenExpiresIn} мин`
                        : "—"
                    }
                  </span>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={refreshToken}
                  disabled={refreshing}
                  className="gap-1.5 flex-1"
                >
                  {refreshing ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                  Обновить токен
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={disconnect}
                  className="gap-1.5 text-[#F44336] hover:text-[#F44336] border-[#F44336]/30 hover:bg-red-50"
                >
                  <Unlink size={13} />
                  Отключить
                </Button>
              </div>
            </div>

            {/* Info */}
            <div className="bg-white rounded-xl border border-[#E0E0E0] p-5">
              <h2 className="font-semibold text-[#1A1A1A] mb-3">О приложении</h2>
              <div className="space-y-2 text-xs text-[#757575]">
                <div className="flex justify-between">
                  <span>AI модель</span>
                  <span className="text-[#1A1A1A] font-medium">Claude Haiku</span>
                </div>
                <div className="flex justify-between">
                  <span>Язык ответов</span>
                  <span className="text-[#1A1A1A] font-medium">Русский</span>
                </div>
                <div className="flex justify-between">
                  <span>Интервал автопроверки</span>
                  <span className="text-[#1A1A1A] font-medium">30 секунд</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // ── NOT CONNECTED STATE ──
          <div className="space-y-4">
            {/* Connect form */}
            <div className="bg-white rounded-xl border border-[#E0E0E0] p-5">
              <h2 className="font-semibold text-[#1A1A1A] mb-1">Подключить Авито</h2>
              <p className="text-xs text-[#757575] mb-4">
                Введите данные вашего приложения из кабинета разработчика Авито
              </p>

              <div className="space-y-3">
                <div>
                  <Label className="text-xs text-[#757575] mb-1.5 block">Client ID</Label>
                  <Input
                    value={clientId}
                    onChange={e => setClientId(e.target.value)}
                    placeholder="Ваш Client ID"
                  />
                </div>
                <div>
                  <Label className="text-xs text-[#757575] mb-1.5 block">Client Secret</Label>
                  <div className="relative">
                    <Input
                      type={showSecret ? "text" : "password"}
                      value={clientSecret}
                      onChange={e => setClientSecret(e.target.value)}
                      placeholder="Ваш Client Secret"
                      className="pr-10"
                    />
                    <button
                      onClick={() => setShowSecret(!showSecret)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#757575] hover:text-[#1A1A1A]"
                    >
                      {showSecret ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg p-3">
                    <AlertCircle size={14} className="text-[#F44336] mt-0.5 shrink-0" />
                    <p className="text-xs text-[#F44336]">{error}</p>
                  </div>
                )}

                <Button
                  onClick={connect}
                  disabled={connecting || !clientId || !clientSecret}
                  className="w-full bg-[#00AAFF] hover:bg-[#0088CC] text-white gap-2"
                >
                  {connecting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                  {connecting ? "Подключение..." : "Подключить"}
                </Button>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-[#E8F5FF] rounded-xl p-4">
              <h3 className="text-sm font-semibold text-[#00AAFF] mb-2">Как получить Client ID и Secret?</h3>
              <ol className="text-xs text-[#1A1A1A] space-y-2 list-decimal list-inside">
                <li>Перейдите в кабинет разработчика Авито</li>
                <li>Создайте новое приложение</li>
                <li>
                  Выберите права доступа:{" "}
                  <code className="bg-white px-1 rounded">messenger</code> и{" "}
                  <code className="bg-white px-1 rounded">items</code>
                </li>
                <li>Скопируйте <strong>Client ID</strong> и <strong>Client Secret</strong></li>
                <li>Вставьте их выше и нажмите «Подключить»</li>
              </ol>
              <a
                href="https://developers.avito.ru/api-catalog/auth/documentation"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-[#00AAFF] mt-3 hover:underline"
              >
                <ExternalLink size={12} />
                Документация Авито OAuth 2.0
              </a>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
