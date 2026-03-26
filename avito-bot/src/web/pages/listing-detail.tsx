import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { Layout } from "../components/layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, MessageSquare, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface Dialog {
  id: number;
  chatId: string;
  counterpartName: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount: number;
}

const SCENARIO_TEMPLATES = [
  {
    name: "Продавец автомобиля",
    prompt: `Ты продаёшь автомобиль. Правила:
1. Отвечай на вопросы о состоянии авто, пробеге, истории
2. Торг уместен, но не более 5% от цены
3. Для осмотра предлагай конкретное время
4. Если спрашивают про обмен — вежливо отказывай`,
  },
  {
    name: "Продажа электроники",
    prompt: `Ты продаёшь электронику. Правила:
1. Рассказывай о характеристиках и комплектации
2. Цена окончательная, торг не уместен
3. Возможна доставка через СДЭК или Яндекс.Доставку
4. Гарантию не даёшь — товар б/у`,
  },
  {
    name: "Аренда квартиры",
    prompt: `Ты сдаёшь квартиру в аренду. Правила:
1. Отвечай на вопросы о квартире, условиях, районе
2. Минимальный срок аренды — 3 месяца
3. Нужны документы и залог за 1 месяц
4. Предлагай просмотр в удобное время
5. Животных и детей не спрашивай — принимаем всех`,
  },
  {
    name: "Универсальный",
    prompt: `Ты вежливый продавец. Правила:
1. Отвечай на вопросы о товаре честно
2. Небольшой торг допустим
3. Договаривайся об удобном времени встречи
4. Если вопрос сложный — напиши что уточнишь`,
  },
];

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [scenario, setScenario] = useState({ scenarioPrompt: "", isActive: false });
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [listingTitle, setListingTitle] = useState("");

  useEffect(() => {
    // Load scenario
    fetch(`/api/listings/${id}/scenario`)
      .then(r => r.json())
      .then(data => {
        setScenario({ scenarioPrompt: data.scenarioPrompt || "", isActive: data.isActive || false });
        setListingTitle(data.listingTitle || `Объявление #${id}`);
        setLoading(false);
      });

    // Load dialogs
    fetch(`/api/dialogs?listing_id=${id}`)
      .then(r => r.json())
      .then(data => setDialogs(data.dialogs || []));
  }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/listings/${id}/scenario`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...scenario,
          listingTitle,
          listingPrice: "",
          listingCategory: "",
        }),
      });
      const data = await res.json();
      if (data.ok) toast.success("Сценарий сохранён");
    } finally {
      setSaving(false);
    }
  };

  const applyTemplate = (prompt: string) => {
    setScenario(s => ({ ...s, scenarioPrompt: prompt }));
    toast("Шаблон применён");
  };

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-2xl mx-auto">
        {/* Back */}
        <Link href="/">
          <a className="flex items-center gap-2 text-sm text-[#757575] hover:text-[#1A1A1A] mb-4 transition-colors">
            <ArrowLeft size={16} />
            Все объявления
          </a>
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-[#1A1A1A]">{listingTitle}</h1>
            <p className="text-sm text-[#757575]">ID: {id}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#757575]">{scenario.isActive ? "Активен" : "Отключён"}</span>
            <Switch
              checked={scenario.isActive}
              onCheckedChange={v => setScenario(s => ({ ...s, isActive: v }))}
            />
          </div>
        </div>

        {/* Scenario editor */}
        <div className="bg-white rounded-xl border border-[#E0E0E0] p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-[#1A1A1A]">Сценарий ответов</h2>
            <Sparkles size={16} className="text-[#00AAFF]" />
          </div>
          <p className="text-xs text-[#757575] mb-3">
            Опишите как должен вести себя бот: правила торга, что предлагать, как отвечать на вопросы
          </p>

          {/* Templates */}
          <div className="mb-3">
            <Label className="text-xs text-[#757575] mb-2 block">Быстрые шаблоны</Label>
            <div className="flex flex-wrap gap-2">
              {SCENARIO_TEMPLATES.map(t => (
                <button
                  key={t.name}
                  onClick={() => applyTemplate(t.prompt)}
                  className="text-xs bg-[#F5F5F5] hover:bg-[#E8F5FF] hover:text-[#00AAFF] border border-[#E0E0E0] rounded-full px-3 py-1 transition-colors"
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <Textarea
            value={scenario.scenarioPrompt}
            onChange={e => setScenario(s => ({ ...s, scenarioPrompt: e.target.value }))}
            placeholder={`Пример:\n1. Отвечай на вопросы о товаре\n2. Торг возможен на 10%\n3. Предлагай встречу в центре города\n4. Доставка не предусмотрена`}
            rows={8}
            className="font-mono text-sm resize-none"
            disabled={loading}
          />

          <Button
            onClick={save}
            disabled={saving || loading}
            className="w-full mt-3 bg-[#00AAFF] hover:bg-[#0088CC] text-white gap-2"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Сохранить сценарий
          </Button>
        </div>

        {/* Dialogs */}
        <div className="bg-white rounded-xl border border-[#E0E0E0] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#1A1A1A]">Диалоги</h2>
            <Badge variant="secondary">{dialogs.length}</Badge>
          </div>

          {dialogs.length === 0 ? (
            <div className="text-center py-8 text-[#757575]">
              <MessageSquare size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Диалогов пока нет</p>
              <p className="text-xs mt-1">Они появятся после первой проверки</p>
            </div>
          ) : (
            <div className="space-y-2">
              {dialogs.map(dialog => (
                <Link key={dialog.chatId} href={`/dialogs/${dialog.chatId}`}>
                  <a className="flex items-center gap-3 p-3 rounded-lg hover:bg-[#F5F5F5] transition-colors">
                    <div className="w-9 h-9 rounded-full bg-[#E8F5FF] flex items-center justify-center text-sm font-bold text-[#00AAFF] shrink-0">
                      {dialog.counterpartName.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[#1A1A1A]">{dialog.counterpartName}</span>
                        {dialog.lastMessageAt && (
                          <span className="text-xs text-[#757575]">
                            {new Date(dialog.lastMessageAt).toLocaleDateString("ru-RU")}
                          </span>
                        )}
                      </div>
                      {dialog.lastMessageText && (
                        <p className="text-xs text-[#757575] truncate mt-0.5">{dialog.lastMessageText}</p>
                      )}
                    </div>
                    {dialog.unreadCount > 0 && (
                      <div className="w-5 h-5 rounded-full bg-[#00AAFF] text-white text-xs flex items-center justify-center">
                        {dialog.unreadCount}
                      </div>
                    )}
                  </a>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
