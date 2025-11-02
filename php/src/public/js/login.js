document.addEventListener("DOMContentLoaded", function () {
  const togglePassword = document.getElementById("togglePassword");
  const passwordInput = document.getElementById("password");

  if (togglePassword && passwordInput) {
    togglePassword.addEventListener("click", function () {
      const type = passwordInput.type === "password" ? "text" : "password";
      passwordInput.type = type;
      const icon = this.querySelector(".password-icon");
      icon.src = type === "text" ? "/image/icon/eye-off.svg" : "/image/icon/eye.svg";
      icon.alt = type === "text" ? "Hide password" : "Show password";
    });
  }

  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const form = e.target;
      const submitBtn = form.querySelector('button[type="submit"]');
      const messageDiv = document.getElementById("message");

      submitBtn.disabled = true;
      submitBtn.textContent = "Memproses...";
      form.classList.add("loading");
      messageDiv.innerHTML = "";

      const formData = {
        email: document.getElementById("email").value,
        password: document.getElementById("password").value,
      };

      try {
        const res = await ajaxPost("/api/auth/login", formData);

        if (res.ok && res.data.success) {
          if (res.data.csrf_token) {
            const csrfMeta = document.querySelector('meta[name="csrf-token"]');
            if (csrfMeta) {
              csrfMeta.setAttribute("content", res.data.csrf_token);
            }
          }

          messageDiv.innerHTML = '<div class="alert alert-success">Login berhasil! Mengalihkan...</div>';

          setTimeout(() => {
            window.location.href = res.data.data.role === "BUYER" ? "/buyer/home" : "/seller/dashboard";
          }, 1000);
        } else {
          const errorMessage = handleApiError(res, "Login gagal");
          messageDiv.innerHTML = `<div class="alert alert-error">${errorMessage}</div>`;
          submitBtn.disabled = false;
          submitBtn.textContent = "Login";
          form.classList.remove("loading");
        }
      } catch (error) {
        console.error("Login error:", error);

        const errorMessage = error.message.includes("Network")
          ? "Tidak ada koneksi internet. Periksa koneksi Anda."
          : error.message.includes("timeout")
          ? "Permintaan timeout. Silakan coba lagi."
          : "Terjadi kesalahan. Silakan coba lagi.";

        messageDiv.innerHTML = `<div class="alert alert-error">${errorMessage}</div>`;
        submitBtn.disabled = false;
        submitBtn.textContent = "Login";
        form.classList.remove("loading");
      }
    });
  }
});
