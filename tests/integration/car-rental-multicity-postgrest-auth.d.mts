export const JWT_SECRET: string;
export const ADMIN_USER_ID: string;
export const NON_ADMIN_USER_ID: string;
export function createTestJwt(claims: Record<string, unknown>): string;
export const TOKENS: Readonly<{ anon: string; nonAdmin: string; admin: string; service: string }>;
