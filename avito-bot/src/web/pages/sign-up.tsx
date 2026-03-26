import { useState } from "react";
import { Link, useLocation } from "wouter";
import { authClient } from "../lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bot, Loader2, AlertCircle, Gift } from "lucide-react";

export default function SignUpPage() {
  const [, navigate] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    if (password.length < 8) { setError("Пароль минимум 8 символов"); return; }

    setLoading(true);
    setError(null);

    const { error: err } = await authClient.signUp.email({
      name,
      email,
      password,
    });

    if (err) {
      setError(err.message || "Ошибка регистрации");
      setLoading(false);
      return;
    }

    // Create trial subscription after registration
    await fetch("/api/subscription/create-trial", { method: "POST" }).catch(() => {});

    navigate("/");
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-[#00AAFF] rounded-2xl flex items-center justify-center mb-3 shadow-lg">
            <Bot size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#1A1A1A]">Avito AI Bot</h1>
          <p className="text-sm text-[#757575] mt-1">Создайте аккаунт</p>
        </div>

        {/* Trial badge */}
        <div className="bg-gradient-to-r from-[#00AAFF] to-[#0088CC] rounded-xl p-4 mb-6 text-white flex items-center gap-3">
          <Gift size={20} className="shrink-0" />
          <div>
            <div className="font-semibold text-sm">3 дня бесплатно</div>
            <div className="text-xs text-blue-100">Все функции без ограничений при регистрации</div>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl border border-[#E0E0E0] p-6 shadow-sm">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label className="text-xs text-[#757575] mb-1.5 block">Имя</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ваше имя" required />
            </div>
            <div>
              <Label className="text-xs text-[#757575] mb-1.5 block">Email</Label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div>
              <Label className="text-xs text-[#757575] mb-1.5 block">Пароль</Label>
              <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Минимум 8 символов" required />
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg p-3">
                <AlertCircle size={14} className="text-[#F44336] mt-0.5 shrink-0" />
                <p className="text-xs text-[#F44336]">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || !name || !email || !password}
              className="w-full bg-[#00AAFF] hover:bg-[#0088CC] text-white h-11 font-semibold"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Зарегистрироваться"}
            </Button>
          </form>

          <p className="text-center text-sm text-[#757575] mt-4">
            Уже есть аккаунт?{" "}
            <Link href="/sign-in">
              <a className="text-[#00AAFF] hover:underline font-medium">Войти</a>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
