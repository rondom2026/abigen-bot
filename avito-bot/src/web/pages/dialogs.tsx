import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Layout } from "../components/layout";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MessageSquare, Search, Bot, User } from "lucide-react";

interface Dialog {
  id: number;
  chatId: string;
  listingId: string;
  counterpartName: string;
  lastMessageText: string;
  lastMessageAt: string;
}

export default function DialogsPage() {
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/dialogs")
      .then(r => r.json())
      .then(data => {
        setDialogs(data.dialogs || []);
        setLoading(false);
      });
  }, []);

  const filtered = dialogs.filter(d =>
    d.counterpartName.toLowerCase().includes(search.toLowerCase()) ||
    d.lastMessageText.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-[#1A1A1A]">Все диалоги</h1>
            <p className="text-sm text-[#757575]">{dialogs.length} диалогов</p>
          </div>
        </div>

        {dialogs.length > 0 && (
          <div className="relative mb-4">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#757575]" />
            <Input
              placeholder="Поиск по имени или сообщению..."
              className="pl-8"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-[#757575] text-sm">Загрузка...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <MessageSquare size={40} className="mx-auto mb-3 text-[#E0E0E0]" />
            <p className="text-sm text-[#757575]">
              {search ? "Ничего не найдено" : "Диалогов пока нет"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(dialog => (
              <Link key={dialog.chatId} href={`/dialogs/${dialog.chatId}`}>
                <a className="flex items-center gap-3 bg-white p-4 rounded-xl border border-[#E0E0E0] hover:border-[#00AAFF] transition-colors">
                  <div className="w-10 h-10 rounded-full bg-[#E8F5FF] flex items-center justify-center text-sm font-bold text-[#00AAFF] shrink-0">
                    {dialog.counterpartName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-[#1A1A1A] truncate">{dialog.counterpartName}</span>
                      {dialog.lastMessageAt && (
                        <span className="text-xs text-[#757575] shrink-0">
                          {new Date(dialog.lastMessageAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                    {dialog.lastMessageText && (
                      <p className="text-xs text-[#757575] truncate mt-0.5">{dialog.lastMessageText}</p>
                    )}
                    <Badge variant="secondary" className="text-xs mt-1">#{dialog.listingId}</Badge>
                  </div>
                </a>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
