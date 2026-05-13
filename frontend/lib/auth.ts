import api from "./api";
import { setStoredUser, setToken, setRefreshToken, clearStorage } from "./storage";

export async function registerUser(payload: {
  displayName: string;
  avatar: string;
  ageGroup: string;
  gender: string;
  password: string;
  email?: string;
  phone?: string;
}) {
  const response = await api.post("/auth/register", payload);
  const { token, refreshToken, user } = response.data.data;
  setToken(token);
  if (refreshToken) setRefreshToken(refreshToken);
  setStoredUser(user);
  return response.data;
}

export async function loginUser(payload: {
  displayName: string;
  password: string;
  twoFactorCode?: string;
}) {
  const response = await api.post("/auth/login", payload);
  const { token, refreshToken, user } = response.data.data;
  setToken(token);
  if (refreshToken) setRefreshToken(refreshToken);
  setStoredUser(user);
  return response.data;
}

export async function fetchMe() {
  const response = await api.get("/auth/me");
  return response.data;
}

export async function logoutUser() {
  try {
    // Increment tokenVersion on server + delete Redis refresh hash
    await api.post("/auth/logout");
  } catch {
    // Best-effort — always clear local storage regardless
  } finally {
    clearStorage();
  }
}
