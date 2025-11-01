/**
 * Main AJAX function
 * @param {string} url - The URL to send request to
 * @param {Object} options - Request options
 * @param {string} options.method - HTTP method (GET, POST, PUT, DELETE)
 * @param {Object|string} options.body - Request body
 * @param {Object} options.headers - Request headers
 * @param {number} options.timeout - Request timeout in ms (default: 30000)
 * @returns {Promise} Promise that resolves with response data
 */
function ajax(url, options = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const method = (options.method || "GET").toUpperCase();
    const timeout = options.timeout || 30000;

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

    // Handle network errors
    xhr.onerror = function () {
      reject(new Error("Network error occurred"));
    };

    // Handle timeout
    xhr.ontimeout = function () {
      reject(new Error("Request timeout"));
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
  });
}

/**
 * GET request helper
 */
function ajaxGet(url, options = {}) {
  return ajax(url, { ...options, method: "GET" });
}

/**
 * POST request helper
 */
function ajaxPost(url, body, options = {}) {
  return ajax(url, { ...options, method: "POST", body });
}

/**
 * PUT request helper
 */
function ajaxPut(url, body, options = {}) {
  return ajax(url, { ...options, method: "PUT", body });
}

/**
 * DELETE request helper
 */
function ajaxDelete(url, body, options = {}) {
  return ajax(url, { ...options, method: "DELETE", body });
}
