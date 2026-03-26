// Avito API client
// Docs: https://developers.avito.ru/api-catalog

const AVITO_BASE = "https://api.avito.ru";

// Get OAuth2 token using client_credentials grant
export async function getAvitoToken(clientId: string, clientSecret: string): Promise<{
  access_token: string;
  expires_in: number;
  token_type: string;
}> {
  const res = await fetch("https://api.avito.ru/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ошибка авторизации Авито: ${res.status} ${text}`);
  }

  return res.json();
}

export class AvitoClient {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private async request(path: string, options: RequestInit = {}) {
    const res = await fetch(`${AVITO_BASE}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Avito API error ${res.status}: ${text}`);
    }

    return res.json();
  }

  async getUser() {
    return this.request("/core/v1/accounts/self");
  }

  async getListings(userId: number) {
    return this.request(`/core/v1/items?user_id=${userId}&per_page=50&page=1&status=active`);
  }

  async getChats(userId: number, itemId?: string) {
    const query = itemId ? `?item_ids=${itemId}&limit=50` : `?limit=50`;
    return this.request(`/messenger/v3/accounts/${userId}/chats${query}`);
  }

  async getChatMessages(userId: number, chatId: string) {
    return this.request(`/messenger/v3/accounts/${userId}/chats/${chatId}/messages/?limit=100`);
  }

  async sendMessage(userId: number, chatId: string, message: string) {
    return this.request(`/messenger/v3/accounts/${userId}/chats/${chatId}/messages`, {
      method: "POST",
      body: JSON.stringify({
        message: { text: message },
        type: "text",
      }),
    });
  }

  async markAsRead(userId: number, chatId: string) {
    return this.request(`/messenger/v3/accounts/${userId}/chats/${chatId}/read`, {
      method: "POST",
    });
  }
}
