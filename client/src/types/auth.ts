export interface Organization {
  _id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string;
  description: string;
  createdAt: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  description?: string;
  logo?: File | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  org: Organization;
}
