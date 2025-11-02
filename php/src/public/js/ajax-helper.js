/**
 * Main AJAX function
 * @param {string} url - The URL to send request to
 * @param {Object} options - Request options
 * @param {string} options.method - HTTP method (GET, POST, PUT, DELETE)
 * @param {Object|string} options.body - Request body
 * @param {Object} options.headers - Request headers
 * @param {number} options.timeout - Request timeout in ms (default: 30000)
 * @param {number} options.retries - Number of retry attempts (default: 0)
 * @param {number} options.retryDelay - Delay between retries in ms (default: 1000)
 * @returns {Promise} Promise that resolves with response data
 */
function ajax(url, options = {}) {
  const retries = options.retries || 0;
  const retryDelay = options.retryDelay || 1000;

  return new Promise((resolve, reject) => {
    let attemptCount = 0;

    function makeRequest() {
      attemptCount++;

      const xhr = new XMLHttpRequest();
      const method = (options.method || "GET").toUpperCase();
      const timeout = options.timeout || 10000; // Reduced from 30s to 10s

      // Open connection
      xhr.open(method, url, true);

      // Set timeout
      xhr.timeout = timeout;

      // Set default headers
      xhr.setRequestHeader("X-Requested-With", "XMLHttpRequest");

      // Set custom headers
      if (options.headers) {
        Object.keys(options.headers).forEach((key) => {
          xhr.setRequestHeader(key, options.headers[key]);
        });
      }

      if ((method === "POST" || method === "PUT" || method === "DELETE") && options.body) {
        if (!options.isFormData && (!options.headers || !options.headers["Content-Type"])) {
          xhr.setRequestHeader("Content-Type", "application/json");
        }
      }

      // Handle response
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 400) {
          try {
            const data = JSON.parse(xhr.responseText);
            resolve({
              ok: true,
              status: xhr.status,
              statusText: xhr.statusText,
              data: data,
              json: () => Promise.resolve(data),
            });
          } catch (e) {
            resolve({
              ok: true,
              status: xhr.status,
              statusText: xhr.statusText,
              data: xhr.responseText,
              text: () => Promise.resolve(xhr.responseText),
            });
          }
        } else if (xhr.status === 429) {
          // Rate limit - return error without retry
          resolve({
            ok: false,
            status: xhr.status,
            statusText: "Too Many Requests",
            data: { success: false, message: "Terlalu banyak permintaan. Coba lagi nanti." },
            json: () => Promise.resolve({ success: false, message: "Terlalu banyak permintaan. Coba lagi nanti." }),
          });
        } else {
          try {
            const errorData = JSON.parse(xhr.responseText);
            resolve({
              ok: false,
              status: xhr.status,
              statusText: xhr.statusText,
              data: errorData,
              json: () => Promise.resolve(errorData),
            });
          } catch (e) {
            reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText}`));
          }
        }
      };

      // Handle network errors with retry
      xhr.onerror = function () {
        if (attemptCount < retries + 1) {
          console.log(`Network error, retrying (${attemptCount}/${retries + 1})...`);
          setTimeout(makeRequest, retryDelay * attemptCount);
        } else {
          reject(new Error("Network error occurred"));
        }
      };

      // Handle timeout with retry
      xhr.ontimeout = function () {
        if (attemptCount < retries + 1) {
          console.log(`Request timeout, retrying (${attemptCount}/${retries + 1})...`);
          setTimeout(makeRequest, retryDelay * attemptCount);
        } else {
          reject(new Error("Request timeout"));
        }
      };

      // Send request
      if (options.body) {
        if (options.isFormData || options.body instanceof FormData) {
          xhr.send(options.body);
        } else if (typeof options.body === "object") {
          xhr.send(JSON.stringify(options.body));
        } else {
          xhr.send(options.body);
        }
      } else {
        xhr.send();
      }
    }

    makeRequest();
  });
}

/**
 * Standardized error display helper
 * Automatically chooses the best method to display errors
 * @param {string} message - Error message to display
 * @param {Object} options - Display options
 * @param {string} options.type - Message type ('error', 'warning', 'info')
 * @param {boolean} options.persistent - Whether message requires user dismissal
 * @param {number} options.duration - Auto-dismiss duration in ms (default: 3000)
 */
function showErrorMessage(message, options = {}) {
  const type = options.type || "error";
  const persistent = options.persistent || false;
  const duration = options.duration || 3000;

  // Prioritize: Modal Alert (persistent) > Toast (non-persistent) > Console
  if (persistent && typeof showAlert === "function") {
    return showAlert({
      message: message,
      type: type,
    });
  } else if (typeof showToast === "function") {
    showToast(message, type, duration);
  } else {
    // Fallback to console
    console[type === "error" ? "error" : "warn"](message);

    // Try inline error display as last resort
    const messageDiv =
      document.getElementById("message") || document.getElementById("error-message") || document.getElementById("notification");

    if (messageDiv) {
      messageDiv.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
      messageDiv.style.display = "block";

      if (!persistent) {
        setTimeout(() => {
          messageDiv.style.display = "none";
        }, duration);
      }
    }
  }
}

/**
 * Standardized success message helper
 * @param {string} message - Success message to display
 * @param {number} duration - Auto-dismiss duration in ms (default: 3000)
 */
function showSuccessMessage(message, duration = 3000) {
  if (typeof showToast === "function") {
    showToast(message, "success", duration);
  } else if (typeof showAlert === "function") {
    return showAlert({
      message: message,
      type: "success",
    });
  } else {
    console.log("Success:", message);

    const messageDiv =
      document.getElementById("message") || document.getElementById("success-message") || document.getElementById("notification");

    if (messageDiv) {
      messageDiv.innerHTML = `<div class="alert alert-success">${message}</div>`;
      messageDiv.style.display = "block";

      setTimeout(() => {
        messageDiv.style.display = "none";
      }, duration);
    }
  }
}

/**
 * Handle API response errors consistently
 * @param {Object} response - API response object
 * @param {string} defaultMessage - Default error message if none provided
 * @returns {string} Error message
 */
function handleApiError(response, defaultMessage = "Terjadi kesalahan") {
  let errorMessage = defaultMessage;

  if (response && response.data) {
    errorMessage = response.data.message || defaultMessage;

    // Log validation errors if present
    if (response.data.errors) {
      console.error("Validation errors:", response.data.errors);

      // Show first validation error
      const firstError = Object.values(response.data.errors)[0];
      if (firstError) {
        errorMessage = Array.isArray(firstError) ? firstError[0] : firstError;
      }
    }
  } else if (response && response.status) {
    // Handle by status code
    switch (response.status) {
      case 401:
        errorMessage = "Sesi Anda telah berakhir. Silakan login kembali.";
        setTimeout(() => {
          window.location.href = "/login";
        }, 2000);
        break;
      case 403:
        errorMessage = "Anda tidak memiliki akses untuk melakukan aksi ini.";
        break;
      case 404:
        errorMessage = "Data tidak ditemukan.";
        break;
      case 429:
        errorMessage = "Terlalu banyak permintaan. Mohon tunggu sebentar.";
        break;
      case 500:
      case 502:
      case 503:
        errorMessage = "Server sedang mengalami gangguan. Silakan coba lagi.";
        break;
    }
  }

  return errorMessage;
}

/**
 * GET request helper with default retry logic
 * @param {string} url - The URL to send request to
 * @param {Object} options - Request options (retries defaults to 1)
 */
function ajaxGet(url, options = {}) {
  const defaultOptions = {
    retries: 1,
    retryDelay: 1000,
    ...options,
  };
  return ajax(url, { ...defaultOptions, method: "GET" });
}

/**
 * POST request helper with default retry logic
 * @param {string} url - The URL to send request to
 * @param {Object|FormData} body - Request body
 * @param {Object} options - Request options (retries defaults to 1)
 */
function ajaxPost(url, body, options = {}) {
  const defaultOptions = {
    retries: 1,
    retryDelay: 1000,
    ...options,
  };
  return ajax(url, { ...defaultOptions, method: "POST", body });
}

/**
 * PUT request helper with default retry logic
 * @param {string} url - The URL to send request to
 * @param {Object} body - Request body
 * @param {Object} options - Request options (retries defaults to 1)
 */
function ajaxPut(url, body, options = {}) {
  const defaultOptions = {
    retries: 1,
    retryDelay: 1000,
    ...options,
  };
  return ajax(url, { ...defaultOptions, method: "PUT", body });
}

/**
 * DELETE request helper with default retry logic
 * @param {string} url - The URL to send request to
 * @param {Object} body - Request body (optional)
 * @param {Object} options - Request options (retries defaults to 1)
 */
function ajaxDelete(url, body, options = {}) {
  const defaultOptions = {
    retries: 1,
    retryDelay: 1000,
    ...options,
  };
  return ajax(url, { ...defaultOptions, method: "DELETE", body });
}
