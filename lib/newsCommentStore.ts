import { api, send } from "./api";
export type NewsCommentStatus = "Pending" | "Approved" | "Rejected";
export interface NewsCommentRecord {
  id: string;
  articleId: string;
  articleTitle: string;
  author: string;
  email: string;
  content: string;
  date: string;
  status: NewsCommentStatus;
}
let comments: NewsCommentRecord[] = [];
export const newsCommentsEventName = "maysa-news-comments-updated";
export async function syncNewsComments() {
  const p = await api("/comments");
  comments = p.comments.map((c: any) => ({
    id: c.id,
    articleId: c.article_id,
    articleTitle: "",
    author: c.author,
    email: "",
    content: c.content,
    date: c.created_at,
    status: "Approved",
  }));
  window.dispatchEvent(new Event(newsCommentsEventName));
}
export const getNewsComments = () => comments;
export const getPendingNewsComments = () => [];
export const getApprovedNewsCommentsForArticle = (id: string) =>
  comments.filter((c) => c.articleId === id);
export const submitNewsComment = async (
  comment: Omit<NewsCommentRecord, "id" | "date" | "status">,
) => {
  await send("/comments", {
    articleId: comment.articleId,
    content: comment.content,
  });
};
export const updateNewsCommentStatus = () => {
  throw new Error("Use authorized moderation.");
};
