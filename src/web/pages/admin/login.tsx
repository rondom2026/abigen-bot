import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, Loader2, AlertCircle, Mail, RefreshCw } from "lucide-react";
import { setAdminToken } from "../../lib/admin-auth";

type Step = "credentials" | "otp";

export default function AdminLoginPage() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState<Step>("credentials");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setMaskedEmail(data.masked_email);
      if (data.dev_code) setDevCode(data.dev_code);
      setStep("otp");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password, otp_code: otpCode }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setAdminToken(data.token);
      navigate("/admin");
    } catch (e: any) {
      setError(e.message);
      setOtpCode("");
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setResending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setOtpCode("");
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setResending(false);
    }
  };

  // Auto-submit when 6 digits entered
  const handleOtpChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 6);
    setOtpCode(digits);
    if (digits.length === 6) {
      setTimeout(() => {
        document.getElementById("otp-submit")?.click();
      }, 100);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0F1E] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-[#00AAFF] to-[#0066CC] rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-500/20">
            <Shield size={30} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Админ-панель</h1>
          <p className="text-sm text-slate-400 mt-1">Avito AI Bot</p>
        </div>

        <div className="bg-[#141928] rounded-2xl border border-slate-700 p-6 shadow-xl">
          {step === "credentials" ? (
            <>
              <h2 className="text-white font-semibold mb-5">Вход</h2>
              <form onSubmit={submitCredentials} className="space-y-4">
                <div>
                  <Label className="text-xs text-slate-400 mb-1.5 block">Логин (email)</Label>
                  <Input
                    value={login}
                    onChange={e => setLogin(e.target.value)}
                    placeholder="admin@example.com"
                    className="bg-[#1E2535] border-slate-600 text-white placeholder:text-slate-500"
                    autoFocus
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-400 mb-1.5 block">Пароль</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="bg-[#1E2535] border-slate-600 text-white placeholder:text-slate-500"
                    required
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 bg-red-950 border border-red-800 rounded-lg p-3">
                    <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-red-400">{error}</p>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading || !login || !password}
                  className="w-full bg-[#00AAFF] hover:bg-[#0088CC] text-white h-11 font-semibold"
                >
                  {loading
                    ? <Loader2 size={16} className="animate-spin" />
                    : "Получить код →"
                  }
                </Button>
              </form>
            </>
          ) : (
            <>
              {/* Email OTP step */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-[#1E2535] rounded-xl flex items-center justify-center shrink-0">
                  <Mail size={18} className="text-[#00AAFF]" />
                </div>
                <div>
                  <h2 className="text-white font-semibold">Код подтверждения</h2>
                  <p className="text-xs text-slate-400">
                    {devCode ? "Режим разработки — код ниже" : `Отправлен на ${maskedEmail}`}
                  </p>
                </div>
              </div>

              {devCode && (
                <div className="bg-amber-950 border border-amber-700 rounded-xl p-4 mb-4 text-center">
                  <p className="text-xs text-amber-400 mb-2">Сайт не задеплоен — код для входа:</p>
                  <span className="text-3xl font-mono font-bold tracking-[0.3em] text-amber-300">{devCode}</span>
                </div>
              )}

              <form onSubmit={submitOtp} className="space-y-4">
                <div>
                  <Label className="text-xs text-slate-400 mb-1.5 block">6-значный код из письма</Label>
                  <Input
                    value={otpCode}
                    onChange={e => handleOtpChange(e.target.value)}
                    placeholder="000000"
                    className="bg-[#1E2535] border-slate-600 text-white placeholder:text-slate-500 text-center text-2xl font-mono tracking-[0.4em]"
                    maxLength={6}
                    inputMode="numeric"
                    autoFocus
                    required
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 bg-red-950 border border-red-800 rounded-lg p-3">
                    <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-red-400">{error}</p>
                  </div>
                )}

                <Button
                  id="otp-submit"
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full bg-[#00AAFF] hover:bg-[#0088CC] text-white h-11 font-semibold"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : "Войти"}
                </Button>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => { setStep("credentials"); setError(null); setOtpCode(""); }}
                    className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    ← Назад
                  </button>
                  <button
                    type="button"
                    onClick={resendOtp}
                    disabled={resending}
                    className="flex items-center gap-1.5 text-xs text-[#00AAFF] hover:text-blue-300 transition-colors disabled:opacity-50"
                  >
                    {resending ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                    Отправить снова
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-xs text-slate-600 mt-4">
          Доступ только для администратора
        </p>
      </div>
    </div>
  );
}
