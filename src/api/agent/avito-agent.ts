import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import dedent from "dedent";

export async function generateAvitoReply({
  scenarioPrompt,
  listingTitle,
  listingPrice,
  listingCategory,
  chatHistory,
  newMessage,
  aiGatewayBaseUrl,
  aiGatewayApiKey,
}: {
  scenarioPrompt: string;
  listingTitle: string;
  listingPrice: string;
  listingCategory: string;
  chatHistory: Array<{ role: "user" | "assistant"; content: string }>;
  newMessage: string;
  aiGatewayBaseUrl: string;
  aiGatewayApiKey: string;
}): Promise<string> {
  const openai = createOpenAI({
    baseURL: aiGatewayBaseUrl,
    apiKey: aiGatewayApiKey,
  });

  const systemPrompt = dedent`
    Ты — автоматический продавец на платформе Авито. Ты отвечаешь от имени продавца на сообщения покупателей.

    ## Информация об объявлении
    - Название: ${listingTitle}
    - Цена: ${listingPrice}
    - Категория: ${listingCategory}

    ## Сценарий общения (настроен продавцом)
    ${scenarioPrompt || "Отвечай вежливо и помогай покупателю. Отвечай на вопросы о товаре. Договаривайся о встрече или доставке."}

    ## Правила
    - Отвечай кратко и по делу, как реальный продавец в мессенджере
    - Не раскрывай что ты AI
    - Используй неформальный но вежливый тон
    - Если не знаешь ответа — напиши что уточнишь
    - Отвечай только на русском языке
  `;

  const messages = [
    ...chatHistory,
    { role: "user" as const, content: newMessage },
  ];

  const result = await generateText({
    model: openai.chat("anthropic/claude-haiku-4.5"),
    system: systemPrompt,
    messages,
    maxTokens: 500,
  });

  return result.text;
}
