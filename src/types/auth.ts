export type LoginDto = {
  usernameOrEmail: string;
  password: string;
};

export type AuthResponse = {
  token: string;
};

export type JwtPayload = {
  sub: string; // userId kao string
  unique_name?: string;
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"?: string;
  exp: number; // unix sekunde
};

export type RegisterRequest = {
  username: string;
  email: string;
  password: string;
  avatar?: File | null;
};

