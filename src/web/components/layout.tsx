import { Link, useLocation } from "wouter";
import { Settings, List, MessageSquare, Bot, LogOut, Crown, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { authClient } from "../lib/auth";
import { useEffect, useState } from "react";

const navItems = [
  { href: "/", icon: List, label: "Объявления" },
  { href: "/dialogs", icon: MessageSquare, label: "Диалоги" },
  { href: "/settings", icon: Settings, label: "Настройки" },
];

interface SubInfo {
  status: string;
  hasAccess: boolean;
  daysLeft: number | null;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, navigate] = useLocation();
  const [sub, setSub] = useState<SubInfo | null>(null);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    authClient.getSession().then(({ data }) => {
      if (data?.user?.name) setUserName(data.user.name);
    });
    fetch("/api/subscription").then(r => r.json()).then(setSub).catch(() => {});
  }, []);

  const signOut = async () => {
    await authClient.signOut();
    navigate("/sign-in");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F5F5]">
      {/* Sidebar — desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-[#E0E0E0] shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-2 px-5 py-4 border-b border-[#E0E0E0]">
          <div className="w-8 h-8 bg-[#00AAFF] rounded-lg flex items-center justify-center">
            <Bot size={18} className="text-white" />
          </div>
          <div>
            <div className="font-bold text-sm text-[#1A1A1A]">Avito AI Bot</div>
            <div className="text-xs text-[#757575]">Автоответчик</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href}>
              <a className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                location === href
                  ? "bg-[#E8F5FF] text-[#00AAFF]"
                  : "text-[#757575] hover:bg-[#F5F5F5] hover:text-[#1A1A1A]"
              )}>
                <Icon size={18} />
                {label}
              </a>
            </Link>
          ))}
        </nav>

        {/* Subscription status */}
        {sub && (
          <div className="px-3 pb-2">
            <Link href="/subscribe">
              <a className={cn(
                "flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs transition-colors w-full",
                sub.status === "active"
                  ? "bg-green-50 text-green-700 hover:bg-green-100"
                  : sub.status === "trial"
                    ? "bg-[#E8F5FF] text-[#00AAFF] hover:bg-blue-100"
                    : "bg-red-50 text-red-600 hover:bg-red-100"
              )}>
                {sub.status === "active"
                  ? <Crown size={14} />
                  : sub.status === "trial"
                    ? <Clock size={14} />
                    : <Crown size={14} />
                }
                <span className="font-medium">
                  {sub.status === "active"
                    ? `Подписка • ${sub.daysLeft} дн.`
                    : sub.status === "trial"
                      ? `Триал • ${sub.daysLeft} дн.`
                      : "Оформить подписку"
                  }
                </span>
              </a>
            </Link>
          </div>
        )}

        {/* User + logout */}
        <div className="p-3 border-t border-[#E0E0E0]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-[#E8F5FF] flex items-center justify-center text-xs font-bold text-[#00AAFF] shrink-0">
                {userName.slice(0, 1).toUpperCase() || "?"}
              </div>
              <span className="text-xs text-[#757575] truncate">{userName}</span>
            </div>
            <button onClick={signOut} className="text-[#757575] hover:text-[#F44336] transition-colors p-1">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
        {children}
      </main>

      {/* Bottom nav — mobile */}
      <div className="fixed bottom-0 left-0 right-0 md:hidden bg-white border-t border-[#E0E0E0] flex">
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href}>
            <a className={cn(
              "flex-1 flex flex-col items-center gap-1 py-2.5 text-xs transition-colors",
              location === href ? "text-[#00AAFF]" : "text-[#757575]"
            )}>
              <Icon size={20} />
              {label}
            </a>
          </Link>
        ))}
        <button
          onClick={signOut}
          className="flex-1 flex flex-col items-center gap-1 py-2.5 text-xs text-[#757575]"
        >
          <LogOut size={20} />
          Выйти
        </button>
      </div>
    </div>
  );
}
