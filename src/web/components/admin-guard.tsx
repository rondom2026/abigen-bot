import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { getAdminToken, adminFetch } from "../lib/admin-auth";
import { Loader2 } from "lucide-react";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const [, navigate] = useLocation();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) { navigate("/admin/login"); return; }

    adminFetch("/api/admin/check")
      .then(r => r.json())
      .then(data => {
        if (!data.ok) { navigate("/admin/login"); return; }
        setOk(true);
      })
      .catch(() => navigate("/admin/login"));
  }, []);

  if (!ok) return (
    <div className="min-h-screen bg-[#0A0F1E] flex items-center justify-center">
      <Loader2 size={28} className="animate-spin text-[#00AAFF]" />
    </div>
  );

  return <>{children}</>;
}
