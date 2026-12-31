import { send } from "./api";
export const queueWelcomeEmail = (_user: unknown) => {};
export const queueOrderInvoiceEmail = (_user: unknown, _order: unknown) => {};
export const queuePasswordResetEmail = (
  email: string,
  turnstileToken?: string,
) => send("/auth/forgot", { email, turnstileToken });
export const resetPasswordWithToken = (
  _email: string,
  token: string,
  password: string,
) =>
  send("/auth/reset", { token, password }).then((p) => ({
    ok: true,
    message: p.message,
  }));
export const getEmailOutbox = () => [];
