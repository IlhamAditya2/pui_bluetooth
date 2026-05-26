const BASE_URL = 'http://192.168.1.8:8000/api'; // Ganti dengan IP IPv4 laptop lu

interface ApiResult<T = any> {
  ok: boolean;
  status: number;
  data: T;
}

export const apiService = {
  request: async <T = any>(
    endpoint: string,
    method: string = 'GET',
    body: any = null,
    token: string | null = null
  ): Promise<ApiResult<T>> => {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      method,
      headers,
    };

    if (body) {
      config.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, config);
      const resData = await response.json();
      return { ok: response.ok, status: response.status, data: resData };
    } catch (error: any) {
      return { ok: false, status: 500, data: { message: error.message } as any };
    }
  }
};