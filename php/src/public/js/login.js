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
      form.classList.add("loading");
      messageDiv.innerHTML = "";

      const formData = {
        email: document.getElementById("email").value,
        password: document.getElementById("password").value,
      };

      try {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        });

        const data = await response.json();

        if (data.success) {
          if (data.csrf_token) {
            const csrfMeta = document.querySelector('meta[name="csrf-token"]');
            if (csrfMeta) {
              csrfMeta.setAttribute("content", data.csrf_token);
            }
          }

          messageDiv.innerHTML = '<div class="alert alert-success">Login berhasil! Mengalihkan...</div>';

          setTimeout(() => {
            window.location.href = data.data.role === "BUYER" ? "/buyer/home" : "/seller/dashboard";
          }, 1000);
        } else {
          messageDiv.innerHTML = `<div class="alert alert-error">${data.message}</div>`;
          submitBtn.disabled = false;
          form.classList.remove("loading");
        }
      } catch (error) {
        messageDiv.innerHTML = '<div class="alert alert-error">Terjadi kesalahan. Silakan coba lagi.</div>';
        submitBtn.disabled = false;
        form.classList.remove("loading");
        console.error(error);
      }
    });
  }
});
