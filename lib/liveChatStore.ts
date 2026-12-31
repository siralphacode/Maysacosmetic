import { api, send, surface } from "./api";
export type LiveChatSender = "user" | "admin";
export interface LiveChatMessage {
  id: string;
  text: string;
  sender: LiveChatSender;
  userId: string;
  userName: string;
  userEmail: string;
  createdAt: string;
  readByAdmin: boolean;
  readByUser: boolean;
}
let messages: LiveChatMessage[] = [];
export const liveChatEventName = "maysa-live-chat-updated";
const notify = () => window.dispatchEvent(new Event(liveChatEventName));
export const getLiveChatMessages = () => messages;
export const getLiveChatMessagesForUser = (id: string) =>
  messages.filter((m) => m.userId === id);
export const getUnreadAdminChatCount = () =>
  messages.filter((m) => m.sender === "user" && !m.readByAdmin).length;
export const getUnreadUserChatCount = (id: string) =>
  messages.filter(
    (m) => m.userId === id && m.sender === "admin" && !m.readByUser,
  ).length;
export async function syncLiveChatFromServer(uid?: string) {
  const p = await api(
    "/chat" +
      (surface() === "admin" && uid
        ? "?customerId=" + encodeURIComponent(uid)
        : ""),
  );
  messages = (p.messages || []).map((m: any) => ({
    id: m.id,
    text: m.text,
    sender: m.administrator_id ? "admin" : "user",
    userId: m.customer_id,
    userName: "Customer",
    userEmail: "",
    createdAt: m.created_at,
    readByAdmin: Boolean(m.read_by_admin),
    readByUser: Boolean(m.read_by_customer),
  }));
  notify();
  return messages;
}
export async function addLiveChatMessage(data: {
  text: string;
  sender: LiveChatSender;
  userId: string;
  userName: string;
  userEmail: string;
}) {
  await send("/chat", {
    text: data.text,
    ...(surface() === "admin" ? { customerId: data.userId } : {}),
  });
  await syncLiveChatFromServer(data.userId);
}
export const markUserChatRead = async (_uid: string) => {
  await send("/chat", { action: "read" });
  await syncLiveChatFromServer();
};
export const markAdminChatRead = async () => {};
export const getLiveChatThreads = () => [];
