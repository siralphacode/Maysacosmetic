import { api, send } from "./api";
let administrator: any = null;
export const getAdminToken = () => administrator?.id || null;
export const setAdminToken = (_token: string) => {};
export const clearAdminToken = () => {
  administrator = null;
};
export const adminApi = <T>(path: string, options: RequestInit = {}) =>
  api<T>("/admin" + path.replace(/^\/admin/, ""), options);
export async function loginAdmin(
  email: string,
  password: string,
  turnstileToken?: string,
) {
  const result = await send("/admin/auth/login", {
    email,
    password,
    turnstileToken,
  });
  administrator = result.user;
  return administrator;
}
export async function getAdministrator() {
  const result = await api("/admin/auth/me");
  administrator = result.user;
  return administrator;
}
export async function logoutAdmin() {
  await send("/admin/auth/logout", {});
  administrator = null;
}
