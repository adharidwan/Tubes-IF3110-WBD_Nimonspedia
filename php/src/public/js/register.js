document.addEventListener("DOMContentLoaded", function () {
  let quill = null;
  const editorContainer = document.getElementById("editor-container");

  if (editorContainer && typeof Quill !== "undefined") {
    quill = new Quill("#editor-container", {
      theme: "snow",
      placeholder: "Tulis deskripsi toko Anda...",
      modules: {
        toolbar: [
          [{ header: [1, 2, false] }],
          ["bold", "italic", "underline"],
          ["link"],
          [{ list: "ordered" }, { list: "bullet" }],
          ["clean"],
        ],
      },
    });
  }

  const roleCards = document.querySelectorAll(".role-card");
  const roleInput = document.getElementById("role");
  const sellerFields = document.getElementById("sellerFields");
  const storeNameInput = document.getElementById("store_name");
  const storeDescInput = document.getElementById("store_description");

  roleCards.forEach((card) => {
    card.addEventListener("click", function () {
      roleCards.forEach((c) => c.classList.remove("active"));
      this.classList.add("active");

      const role = this.dataset.role.toUpperCase();
      roleInput.value = role;

      if (role === "SELLER") {
        sellerFields.style.display = "block";
        storeNameInput.required = true;
        storeDescInput.required = true;
        if (editorContainer) {
          editorContainer.style.display = "block";
        }
      } else {
        sellerFields.style.display = "none";
        storeNameInput.required = false;
        storeDescInput.required = false;
        if (editorContainer) {
          editorContainer.style.display = "none";
        }
      }
    });
  });

  const togglePassword = document.getElementById("togglePassword");
  const toggleConfirmPassword = document.getElementById("toggleConfirmPassword");
  const passwordInput = document.getElementById("password");
  const confirmPasswordInput = document.getElementById("confirm_password");

  if (togglePassword && passwordInput) {
    togglePassword.addEventListener("click", function () {
      const type = passwordInput.type === "password" ? "text" : "password";
      passwordInput.type = type;
      const icon = this.querySelector(".password-icon");
      icon.src = type === "text" ? "/image/icon/eye-off.svg" : "/image/icon/eye.svg";
      icon.alt = type === "text" ? "Hide password" : "Show password";
    });
  }

  if (toggleConfirmPassword && confirmPasswordInput) {
    toggleConfirmPassword.addEventListener("click", function () {
      const type = confirmPasswordInput.type === "password" ? "text" : "password";
      confirmPasswordInput.type = type;
      const icon = this.querySelector(".password-icon");
      icon.src = type === "text" ? "/image/icon/eye-off.svg" : "/image/icon/eye.svg";
      icon.alt = type === "text" ? "Hide password" : "Show password";
    });
  }

  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const form = e.target;
      const submitBtn = form.querySelector('button[type="submit"]');
      const btnText = submitBtn.querySelector(".btn-text");
      const btnSpinner = submitBtn.querySelector(".btn-spinner");
      const messageDiv = document.getElementById("message");

      const role = roleInput.value;
      if (!role) {
        messageDiv.innerHTML = '<div class="alert alert-error">Silakan pilih jenis akun</div>';
        return;
      }

      submitBtn.disabled = true;
      btnText.style.display = "none";
      btnSpinner.style.display = "inline";
      messageDiv.innerHTML = "";

      const formData = new FormData(form);

      if (role === "SELLER" && quill) {
        const description = quill.root.innerHTML;
        formData.set("store_description", description);
      }

      try {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (data.success) {
          // Update CSRF token untuk session baru (setelah register)
          if (data.csrf_token) {
            const csrfMeta = document.querySelector('meta[name="csrf-token"]');
            if (csrfMeta) {
              csrfMeta.setAttribute("content", data.csrf_token);
            }
          }

          messageDiv.innerHTML = '<div class="alert alert-success">Registrasi berhasil! Mengalihkan...</div>';

          setTimeout(() => {
            window.location.href = data.data.role === "BUYER" ? "/buyer/home" : "/seller/dashboard";
          }, 1000);
        } else {
          messageDiv.innerHTML = `<div class="alert alert-error">${data.message}</div>`;
          submitBtn.disabled = false;
          btnText.style.display = "inline";
          btnSpinner.style.display = "none";
        }
      } catch (error) {
        messageDiv.innerHTML = '<div class="alert alert-error">Terjadi kesalahan. Silakan coba lagi.</div>';
        submitBtn.disabled = false;
        btnText.style.display = "inline";
        btnSpinner.style.display = "none";
        console.error(error);
      }
    });
  }
});
