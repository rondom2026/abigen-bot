import { useEffect, useState, useCallback } from "react";
import { Link } from "wouter";
import { Layout } from "../components/layout";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { RefreshCw, Settings2, MessageSquare, Play, Loader2, AlertCircle, Tag } from "lucide-react";
import { toast } from "sonner";

interface Listing {
  id: string;
  title: string;
  price: string;
  category: string;
  imageUrl: string;
  url: string;
  isActive: boolean;
  scenarioPrompt: string;
  status: string;
}

export default function ListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [pollStatus, setPollStatus] = useState<any>(null);
  const [autoPolling, setAutoPolling] = useState(false);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/listings");
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setListings(data.listings || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPollStatus = useCallback(async () => {
    const res = await fetch("/api/poll/status");
    const data = await res.json();
    setPollStatus(data);
  }, []);

  useEffect(() => {
    fetchListings();
    fetchPollStatus();
  }, []);

  // Auto-poll every 30s
  useEffect(() => {
    if (!autoPolling) return;
    const interval = setInterval(triggerPoll, 30000);
    return () => clearInterval(interval);
  }, [autoPolling]);

  const toggleActive = async (listing: Listing) => {
    const newActive = !listing.isActive;
    // Optimistic update
    setListings(prev => prev.map(l => l.id === listing.id ? { ...l, isActive: newActive } : l));

    await fetch(`/api/listings/${listing.id}/scenario`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingTitle: listing.title,
        listingPrice: listing.price,
        listingCategory: listing.category,
        scenarioPrompt: listing.scenarioPrompt,
        isActive: newActive,
      }),
    });
    toast(newActive ? `Бот включён для "${listing.title}"` : `Бот отключён`);
  };

  const triggerPoll = async () => {
    setPolling(true);
    try {
      const res = await fetch("/api/poll", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        toast.success(`Проверка завершена. Обработано диалогов: ${data.processed}`);
      } else {
        toast.error(`Ошибка: ${data.error}`);
      }
      fetchPollStatus();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setPolling(false);
    }
  };

  const activeCount = listings.filter(l => l.isActive).length;

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-[#1A1A1A]">Объявления</h1>
            <p className="text-sm text-[#757575] mt-0.5">
              {activeCount > 0 ? `${activeCount} активных бота` : "Включите бота для объявлений"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchListings}
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Обновить</span>
            </Button>
            <Button
              size="sm"
              onClick={triggerPoll}
              disabled={polling || listings.length === 0}
              className="gap-2 bg-[#00AAFF] hover:bg-[#0088CC] text-white"
            >
              {polling ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
              <span className="hidden sm:inline">Проверить сейчас</span>
            </Button>
          </div>
        </div>

        {/* Auto-poll toggle */}
        {listings.length > 0 && activeCount > 0 && (
          <div className="flex items-center justify-between bg-white rounded-xl border border-[#E0E0E0] p-4 mb-4">
            <div>
              <div className="text-sm font-medium">Автоматическая проверка</div>
              <div className="text-xs text-[#757575]">Каждые 30 секунд проверять новые сообщения</div>
            </div>
            <Switch checked={autoPolling} onCheckedChange={setAutoPolling} />
          </div>
        )}

        {/* Poll status */}
        {pollStatus && pollStatus.lastPolledAt && (
          <div className="text-xs text-[#757575] mb-4">
            Последняя проверка: {new Date(pollStatus.lastPolledAt).toLocaleString("ru-RU")}
            {pollStatus.lastError && (
              <span className="text-[#F44336] ml-2">• {pollStatus.lastError}</span>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3">
            <AlertCircle size={16} className="text-[#F44336] mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-medium text-[#F44336]">Ошибка загрузки</div>
              <div className="text-xs text-[#F44336] mt-1">{error}</div>
              {error.includes("token") && (
                <Link href="/settings">
                  <a className="text-xs text-[#00AAFF] underline mt-2 block">→ Перейти в настройки</a>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-[#00AAFF]" />
          </div>
        )}

        {/* Empty */}
        {!loading && !error && listings.length === 0 && (
          <div className="text-center py-20 text-[#757575]">
            <MessageSquare size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Нет активных объявлений</p>
            <p className="text-xs mt-1">Проверьте токен Авито в настройках</p>
          </div>
        )}

        {/* Listings grid */}
        <div className="space-y-3">
          {listings.map(listing => (
            <div
              key={listing.id}
              className="bg-white rounded-xl border border-[#E0E0E0] p-4 flex items-center gap-4 hover:border-[#00AAFF] transition-colors"
            >
              {/* Image */}
              <div className="w-16 h-16 rounded-lg bg-[#F5F5F5] overflow-hidden shrink-0 flex items-center justify-center">
                {listing.imageUrl ? (
                  <img src={listing.imageUrl} alt={listing.title} className="w-full h-full object-cover" />
                ) : (
                  <Tag size={20} className="text-[#C0C0C0]" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-[#1A1A1A] truncate">{listing.title}</div>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-sm font-bold text-[#00AAFF]">{listing.price}</span>
                  {listing.category && (
                    <Badge variant="secondary" className="text-xs">{listing.category}</Badge>
                  )}
                  {listing.scenarioPrompt && (
                    <Badge className="text-xs bg-green-100 text-green-700 border-0">Сценарий настроен</Badge>
                  )}
                </div>
                {listing.isActive && (
                  <div className="flex items-center gap-1 mt-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#00C853]" />
                    <span className="text-xs text-[#00C853]">Бот активен</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 shrink-0">
                <Link href={`/listings/${listing.id}`}>
                  <a className="flex items-center gap-1.5 text-xs text-[#757575] hover:text-[#00AAFF] transition-colors">
                    <Settings2 size={14} />
                    <span className="hidden sm:inline">Настроить</span>
                  </a>
                </Link>
                <Switch
                  checked={listing.isActive}
                  onCheckedChange={() => toggleActive(listing)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
