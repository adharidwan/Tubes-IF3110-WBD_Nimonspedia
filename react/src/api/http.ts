import axios from "axios";
import type { AxiosRequestConfig, AxiosResponse } from "axios";

type FetchInput = RequestInfo | URL;

const envBase = import.meta.env.VITE_API_BASE || "";
const cleanedBase = envBase.replace(/\/$/, "");
const absoluteBase = cleanedBase && /^https?:\/\//i.test(cleanedBase) ? cleanedBase : "";

const axiosInstance = axios.create({
  baseURL: cleanedBase || undefined,
  withCredentials: true,
  validateStatus: () => true, // mimic fetch: don't throw on 4xx/5xx
});

function normalizeUrl(input: FetchInput): string {
  const url = typeof input === "string" ? input : input.toString();
  if (absoluteBase && url.startsWith("/")) {
    return `${absoluteBase}${url}`;
  }
  return url;
}

function normalizeHeaders(headers?: HeadersInit): Record<string, string> | undefined {
  if (!headers) return undefined;
  if (headers instanceof Headers) {
    const record: Record<string, string> = {};
    headers.forEach((value, key) => {
      record[key] = value;
    });
    return record;
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers.map(([k, v]) => [k, v]));
  }
  return headers as Record<string, string>;
}

async function axiosFetch(input: FetchInput, init: RequestInit = {}): Promise<Response> {
  const url = normalizeUrl(input);
  const method = (init.method || "GET").toUpperCase();
  const headers = normalizeHeaders(init.headers);
  const config: AxiosRequestConfig = {
    url,
    method,
    headers,
    data: init.body,
    withCredentials: true,
    signal: init.signal as AbortSignal | undefined,
  };

  // If body is plain object and no explicit content-type, default to JSON
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (!isForm && init.body && typeof init.body === "object" && !(init.body instanceof Blob) && !(init.body instanceof ArrayBuffer)) {
    if (!headers || !headers["Content-Type"]) {
      config.headers = { ...(headers || {}), "Content-Type": "application/json" };
    }
  }

  let response: AxiosResponse;

  try {
    response = await axiosInstance.request(config);
  } catch (error) {
    // Network/abort errors should mirror fetch rejection
    return Promise.reject(error);
  }

  const textData =
    typeof response.data === "string"
      ? response.data
      : response.data !== undefined
      ? JSON.stringify(response.data)
      : "";

  const headersObj = new Headers();
  Object.entries(response.headers || {}).forEach(([k, v]) => {
    if (Array.isArray(v)) {
      v.forEach((item) => headersObj.append(k, item));
    } else if (v !== undefined) {
      headersObj.append(k, String(v));
    }
  });

  const fetchLike: Response = {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    statusText: response.statusText,
    url: response.config.url || url,
    type: "basic",
    redirected: false,
    headers: headersObj,
    body: null,
    bodyUsed: false,
    clone: () => fetchLike,
    arrayBuffer: async () => new TextEncoder().encode(textData).buffer,
    blob: async () => new Blob([textData]),
    json: async () => response.data,
    text: async () => textData,
    formData: async () => {
      const fd = new FormData();
      fd.append("body", textData);
      return fd;
    },
  } as unknown as Response;

  return fetchLike;
}

if (typeof window !== "undefined" && !(window as any).__axiosFetchPolyfilled) {
  (window as any).__axiosFetchPolyfilled = true;
  // Override global fetch so existing calls use axios under the hood
  window.fetch = axiosFetch as typeof window.fetch;
}

export { axiosInstance as httpClient, axiosFetch };
export default axiosInstance;

