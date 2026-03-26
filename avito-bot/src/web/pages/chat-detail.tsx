import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "wouter";
import { Layout } from "../components/layout";
import { ArrowLeft, Bot, User, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface Dialog {
  id: number;
  chatId: string;
  counterpartName: string;
  listingId: string;
}

export default function ChatDetailPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    const res = await fetch(`/api/dialogs/${chatId}/messages`);
    const data = await res.json();
    setMessages(data.messages || []);
    setDialog(data.dialog || null);
    setLoading(false);
  };

  useEffect(() => {
    fetchMessages();
  }, [chatId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <Layout>
      <div className="flex flex-col h-full max-h-screen md:max-h-[calc(100vh)]">
        {/* Header */}
        <div className="bg-white border-b border-[#E0E0E0] px-4 py-3 flex items-center gap-3 shrink-0">
          <Link href={dialog ? `/listings/${dialog.listingId}` : "/dialogs"}>
            <a className="text-[#757575] hover:text-[#1A1A1A]">
              <ArrowLeft size={18} />
            </a>
          </Link>
          {dialog && (
            <>
              <div className="w-8 h-8 rounded-full bg-[#E8F5FF] flex items-center justify-center text-sm font-bold text-[#00AAFF]">
                {dialog.counterpartName.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="font-medium text-sm text-[#1A1A1A]">{dialog.counterpartName}</div>
                <div className="text-xs text-[#757575]">Объявление #{dialog.listingId}</div>
              </div>
            </>
          )}
          <button onClick={fetchMessages} className="text-[#757575] hover:text-[#00AAFF]">
            <RefreshCw size={16} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="text-center py-10 text-[#757575] text-sm">Загрузка...</div>
          ) : messages.length === 0 ? (
            <div className="text-center py-10 text-[#757575] text-sm">Сообщений пока нет</div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className={cn("flex gap-2", msg.role === "assistant" ? "flex-row-reverse" : "flex-row")}>
                {/* Avatar */}
                <div className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1",
                  msg.role === "assistant" ? "bg-[#00AAFF]" : "bg-[#F0F0F0]"
                )}>
                  {msg.role === "assistant"
                    ? <Bot size={14} className="text-white" />
                    : <User size={14} className="text-[#757575]" />
                  }
                </div>

                {/* Bubble */}
                <div className={cn(
                  "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm",
                  msg.role === "assistant"
                    ? "bg-[#00AAFF] text-white rounded-tr-sm"
                    : "bg-white border border-[#E0E0E0] text-[#1A1A1A] rounded-tl-sm"
                )}>
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  <p className={cn(
                    "text-xs mt-1",
                    msg.role === "assistant" ? "text-blue-100" : "text-[#757575]"
                  )}>
                    {new Date(msg.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                    {msg.role === "assistant" && <span className="ml-2">• Бот</span>}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Info footer */}
        <div className="bg-[#F5F5F5] border-t border-[#E0E0E0] px-4 py-2 text-xs text-[#757575] text-center shrink-0">
          Бот отвечает автоматически — ответы отправляются на Авито
        </div>
      </div>
    </Layout>
  );
}
