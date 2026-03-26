import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, CreditCard, Receipt,
  Shield, LogOut, ChevronRight
} from "lucide-react";
import { clearAdminToken, adminFetch } from "../lib/admin-auth";

const navItems = [
  { href: "/admin", icon: LayoutDashboard, label: "Дашборд" },
  { href: "/admin/users", icon: Users, label: "Пользователи" },
  { href: "/admin/subscriptions", icon: CreditCard, label: "Подписки" },
  { href: "/admin/invoices", icon: Receipt, label: "Платежи" },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location, navigate] = useLocation();

  const logout = async () => {
    await adminFetch("/api/admin/logout", { method: "POST" });
    clearAdminToken();
    navigate("/admin/login");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#0A0F1E]">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-[#141928] border-r border-slate-700/50 shrink-0">
        {/* Logo */}
        <div className="px-5 py-4 border-b border-slate-700/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-[#00AAFF] to-[#0066CC] rounded-lg flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <div>
              <div className="font-bold text-sm text-white">Admin Panel</div>
              <div className="text-xs text-slate-400">Avito AI Bot</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map(({ href, icon: Icon, label }) => {
            const active = href === "/admin" ? location === "/admin" : location.startsWith(href);
            return (
              <Link key={href} href={href}>
                <a className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "bg-[#00AAFF]/10 text-[#00AAFF]"
                    : "text-slate-400 hover:bg-slate-700/30 hover:text-white"
                )}>
                  <Icon size={17} />
                  {label}
                  {active && <ChevronRight size={14} className="ml-auto opacity-50" />}
                </a>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-700/50">
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-950/20 transition-colors"
          >
            <LogOut size={17} />
            Выйти
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto bg-[#0D1220]">
        {children}
      </main>
    </div>
  );
}
