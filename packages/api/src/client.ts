import { mockAdapter } from './mock';
import { realAdapter } from './real';
import type { ApiClient } from './types';

export function createClient(baseUrl: string | undefined = import.meta.env.VITE_API_BASE_URL): ApiClient {
  return baseUrl ? realAdapter(baseUrl) : mockAdapter();
}

export const api: ApiClient = createClient();
