import { api } from "./axios";
import { AuthResponse, LoginPayload, SignupPayload } from "../types/auth";

export const signupApi = async (
  payload: SignupPayload
): Promise<AuthResponse> => {
  const formData = new FormData();
  formData.append("name", payload.name.trim());
  formData.append("email", payload.email.trim());
  formData.append("phone", payload.phone.trim());
  formData.append("password", payload.password);
  if (payload.description?.trim()) {
    formData.append("description", payload.description.trim());
  }
  if (payload.logo) {
    formData.append("logo", payload.logo);
  }

  const { data } = await api.post<AuthResponse>("/auth/signup", formData);
  return data;
};

export const loginApi = async (
  payload: LoginPayload
): Promise<AuthResponse> => {
  const { data } = await api.post<AuthResponse>("/auth/login", payload);
  return data;
};

export const logoutApi = async (): Promise<void> => {
  await api.post("auth/logout");
};

export const getMeApi = async (): Promise<AuthResponse> => {
  const { data } = await api.get<AuthResponse>("/auth/me");
  return data;
};
