import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { authClient } from "../lib/auth";
import { Loader2 } from "lucide-react";

interface SubInfo {
  status: string;
  hasAccess: boolean;
  daysLeft: number | null;
}

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [, navigate] = useLocation();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    async function check() {
      const { data: session } = await authClient.getSession();

      if (!session?.user) {
        navigate("/sign-in");
        return;
      }

      // Check subscription
      try {
        const res = await fetch("/api/subscription");
        if (res.status === 401) { navigate("/sign-in"); return; }
        const sub: SubInfo = await res.json();

        if (!sub.hasAccess) {
          navigate("/subscribe");
          return;
        }
      } catch {
        // If API fails, allow through
      }

      setAllowed(true);
      setChecking(false);
    }

    check();
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F5]">
        <Loader2 size={32} className="animate-spin text-[#00AAFF]" />
      </div>
    );
  }

  if (!allowed) return null;

  return <>{children}</>;
}
