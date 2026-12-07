/**
 * API Client Helper
 *
 * Provides a consistent wrapper for fetch with error handling,
 * automatic auth headers, and consistent response parsing.
 *
 * Requirements Reference:
 * - 9.2: THE system SHALL return consistent JSON response format:
 *        { success: boolean, data?: any, error?: { code: string, message: string } }
 * - 8.4: THE system SHALL provide loading states for all async operations
 */

import { ApiError } from "@/lib/query-client";

/**
 * Standard API response format matching the backend contract
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Request configuration options
 */
interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

/**
 * Base URL for API requests
 * Uses relative URLs for same-origin requests in Next.js
 */
const API_BASE_URL = "/api";

/**
 * Default request timeout in milliseconds (30 seconds)
 */
const DEFAULT_TIMEOUT = 30000;

/**
 * Creates an AbortController with timeout
 */
function createTimeoutController(timeout: number): AbortController {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeout);
  return controller;
}

/**
 * API Client class providing HTTP methods with consistent error handling
 *
 * Features:
 * - Automatic JSON serialization/deserialization
 * - Consistent error handling with ApiError
 * - Request timeout support
 * - Automatic content-type headers
 *
 * @example
 * ```ts
 * // GET request
 * const user = await api.get<User>('/users/me');
 *
 * // POST request with body
 * const result = await api.post<CreateUserResponse>('/users', { email, name });
 *
 * // PUT request
 * await api.put('/users/me', { name: 'New Name' });
 *
 * // DELETE request
 * await api.delete('/users/123');
 * ```
 */
class ApiClient {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = API_BASE_URL, timeout: number = DEFAULT_TIMEOUT) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  /**
   * Builds the full URL for a request
   */
  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
    const url = new URL(endpoint, window.location.origin);

    // If endpoint doesn't start with the base URL, prepend it
    if (!endpoint.startsWith(this.baseUrl) && !endpoint.startsWith("http")) {
      url.pathname = `${this.baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
    }

    // Add query parameters
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          url.searchParams.append(key, String(value));
        }
      });
    }

    return url.toString();
  }

  /**
   * Builds request headers with automatic content-type
   */
  private buildHeaders(options?: RequestOptions): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...options?.headers,
    };

    return headers;
  }

  /**
   * Processes the response and handles errors consistently
   */
  private async processResponse<T>(response: Response): Promise<T> {
    // Handle non-JSON responses
    const contentType = response.headers.get("content-type");
    if (!contentType?.includes("application/json")) {
      if (!response.ok) {
        throw new ApiError(
          "NETWORK_ERROR",
          `HTTP ${response.status}: ${response.statusText}`,
          response.status
        );
      }
      // For non-JSON successful responses, return empty object
      return {} as T;
    }

    const json: ApiResponse<T> = await response.json();

    // Check for API-level errors
    if (!json.success && json.error) {
      throw new ApiError(
        json.error.code,
        json.error.message,
        response.status,
        json.error.details
      );
    }

    // Handle HTTP errors without proper error response
    if (!response.ok && !json.error) {
      throw new ApiError(
        "HTTP_ERROR",
        `HTTP ${response.status}: ${response.statusText}`,
        response.status
      );
    }

    return json.data as T;
  }

  /**
   * Makes a fetch request with error handling
   */
  private async request<T>(
    endpoint: string,
    options?: RequestOptions,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<T> {
    const controller = createTimeoutController(this.timeout);
    const url = this.buildUrl(endpoint, params);

    try {
      const response = await fetch(url, {
        ...options,
        headers: this.buildHeaders(options),
        body: options?.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
        credentials: "same-origin", // Include cookies for session auth
      });

      return await this.processResponse<T>(response);
    } catch (error) {
      // Handle abort/timeout
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiError("TIMEOUT", "Request timed out", undefined);
      }

      // Handle network errors
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        throw new ApiError(
          "NETWORK_ERROR",
          "Network error - please check your connection",
          undefined
        );
      }

      // Re-throw ApiError as-is
      if (error instanceof ApiError) {
        throw error;
      }

      // Wrap unknown errors
      throw new ApiError(
        "UNKNOWN_ERROR",
        error instanceof Error ? error.message : "An unknown error occurred",
        undefined
      );
    }
  }

  /**
   * HTTP GET request
   *
   * @param endpoint - API endpoint (e.g., '/users/me')
   * @param params - Optional query parameters
   * @returns Promise resolving to response data
   */
  async get<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<T> {
    return this.request<T>(endpoint, { method: "GET" }, params);
  }

  /**
   * HTTP POST request
   *
   * @param endpoint - API endpoint (e.g., '/users')
   * @param body - Request body to be JSON serialized
   * @returns Promise resolving to response data
   */
  async post<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: "POST", body });
  }

  /**
   * HTTP PUT request
   *
   * @param endpoint - API endpoint (e.g., '/users/me')
   * @param body - Request body to be JSON serialized
   * @returns Promise resolving to response data
   */
  async put<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: "PUT", body });
  }

  /**
   * HTTP PATCH request
   *
   * @param endpoint - API endpoint (e.g., '/users/me')
   * @param body - Request body to be JSON serialized
   * @returns Promise resolving to response data
   */
  async patch<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: "PATCH", body });
  }

  /**
   * HTTP DELETE request
   *
   * @param endpoint - API endpoint (e.g., '/users/123')
   * @param body - Optional request body to be JSON serialized
   * @returns Promise resolving to response data
   */
  async delete<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: "DELETE", body });
  }
}

/**
 * Default API client instance
 * Use this for all API requests throughout the application
 */
export const api = new ApiClient();

/**
 * Create a custom API client with different configuration
 *
 * @param baseUrl - Base URL for API requests
 * @param timeout - Request timeout in milliseconds
 */
export function createApiClient(baseUrl: string, timeout?: number): ApiClient {
  return new ApiClient(baseUrl, timeout);
}
