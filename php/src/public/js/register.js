document.addEventListener("DOMContentLoaded", function () {
  // Initialize modal alert
  if (typeof initModalAlert === "function") {
    initModalAlert();
  }

  let storeQuill = null;
  const storeEditorContainer = document.getElementById("store-editor-container");

  if (storeEditorContainer && typeof Quill !== "undefined") {
    storeQuill = new Quill("#store-editor-container", {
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
        if (storeEditorContainer) {
          storeEditorContainer.style.display = "block";
        }
      } else {
        sellerFields.style.display = "none";
        storeNameInput.required = false;
        storeDescInput.required = false;
        if (storeEditorContainer) {
          storeEditorContainer.style.display = "none";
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

  // Handle file upload preview for store logo
  const storeLogoInput = document.getElementById("store_logo");
  const logoPreview = document.getElementById("logo-preview");
  const logoPreviewImg = document.getElementById("logo-preview-img");
  const removeLogo = document.getElementById("remove-logo");
  const fileText = document.querySelector(".file-text");

  if (storeLogoInput) {
    storeLogoInput.addEventListener("change", async function (e) {
      const file = e.target.files[0];

      if (file) {
        // Validasi tipe file
        const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
        if (!validTypes.includes(file.type)) {
          await showAlert({
            title: "Format File Tidak Valid",
            message: "Gunakan format JPG, PNG, GIF, atau WEBP",
            type: "error",
          });
          storeLogoInput.value = "";
          return;
        }

        // Validasi ukuran file (2MB)
        const maxSize = 2 * 1024 * 1024; // 2MB
        if (file.size > maxSize) {
          await showAlert({
            title: "File Terlalu Besar",
            message: "Ukuran file maksimal 2MB",
            type: "error",
          });
          storeLogoInput.value = "";
          return;
        }

        // Tampilkan preview
        const reader = new FileReader();
        reader.onload = function (event) {
          logoPreviewImg.src = event.target.result;
          logoPreview.style.display = "block";
          fileText.textContent = file.name;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  if (removeLogo) {
    removeLogo.addEventListener("click", function () {
      storeLogoInput.value = "";
      logoPreview.style.display = "none";
      logoPreviewImg.src = "";
      fileText.textContent = "Pilih file logo toko";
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
        showErrorMessage("Silakan pilih jenis akun");
        return;
      }

      if (role === "SELLER") {
        const storeName = storeNameInput.value.trim();
        if (!storeName) {
          showErrorMessage("Nama toko wajib diisi");
          submitBtn.disabled = false;
          btnText.style.display = "inline";
          btnSpinner.style.display = "none";
          return;
        }

        if (storeQuill) {
          const quillText = storeQuill.getText().trim();
          if (!quillText || quillText.length === 0) {
            showErrorMessage("Deskripsi toko wajib diisi");
            submitBtn.disabled = false;
            btnText.style.display = "inline";
            btnSpinner.style.display = "none";
            return;
          }
        }
      }

      submitBtn.disabled = true;
      btnText.style.display = "none";
      btnSpinner.style.display = "inline";
      messageDiv.innerHTML = "";

      const formData = new FormData(form);

      if (role === "SELLER" && storeQuill) {
        const description = storeQuill.root.innerHTML;
        formData.set("store_description", description);
      }

      try {
        const res = await ajax("/api/auth/register", {
          method: "POST",
          body: formData,
          isFormData: true,
        });

        if (res.ok && res.data.success) {
          // Update CSRF token untuk session baru (setelah register)
          if (res.data.csrf_token) {
            const csrfMeta = document.querySelector('meta[name="csrf-token"]');
            if (csrfMeta) {
              csrfMeta.setAttribute("content", res.data.csrf_token);
            }
          }

          showSuccessMessage("Registrasi berhasil! Mengalihkan...");

          setTimeout(() => {
            window.location.href = res.data.data.role === "BUYER" ? "/buyer/home" : "/seller/dashboard";
          }, 1000);
        } else {
          const errorMsg = handleApiError(res, "Registrasi gagal");
          showErrorMessage(errorMsg);
          submitBtn.disabled = false;
          btnText.style.display = "inline";
          btnSpinner.style.display = "none";
        }
      } catch (error) {
        console.error("Registration error:", error);

        const errorMessage = error.message.includes("Network")
          ? "Tidak ada koneksi internet. Periksa koneksi Anda."
          : error.message.includes("timeout")
          ? "Permintaan timeout. Silakan coba lagi."
          : "Terjadi kesalahan. Silakan coba lagi.";

        showErrorMessage(errorMessage);
        submitBtn.disabled = false;
        btnText.style.display = "inline";
        btnSpinner.style.display = "none";
      }
    });
  }
});
