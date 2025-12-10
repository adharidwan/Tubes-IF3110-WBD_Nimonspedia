let profileData = null;
let currentAction = null;
let quillEditor = null;
let isEditingStore = false;
let isEditingProfile = false;
let pushPreferences = null;

document.addEventListener("DOMContentLoaded", async function () {
  try {
    await waitForQuill();
    initializeQuill();
    initializeEventListeners();
    await loadProfile();
    initPushSettingsSection();
  } catch (error) {
    console.error("Initialization error:", error);
    showToast("Gagal memuat editor: " + error.message, "error");
  }
});

// Wait for Quill to be available
function waitForQuill() {
  return new Promise((resolve, reject) => {
    if (typeof Quill !== "undefined") {
      resolve();
    } else {
      let attempts = 0;
      const maxAttempts = 100; // 5 seconds max

      const checkInterval = setInterval(() => {
        attempts++;

        if (typeof Quill !== "undefined") {
          clearInterval(checkInterval);
          resolve();
        } else if (attempts >= maxAttempts) {
          clearInterval(checkInterval);
          reject(new Error("Quill library failed to load from CDN"));
        }
      }, 50);
    }
  });
}

function initializeQuill() {
  try {
    quillEditor = new Quill("#store_description_editor", {
      theme: "snow",
      modules: {
        toolbar: [["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["clean"]],
      },
      readOnly: true,
    });
  } catch (error) {
    console.error("Error initializing Quill:", error);
  }
}

function initializeEventListeners() {
  // Store edit/save/cancel buttons
  document.getElementById("btnEditStore")?.addEventListener("click", enableStoreEdit);
  document.getElementById("btnCancelStore")?.addEventListener("click", cancelStoreEdit);

  // Profile edit/save/cancel buttons
  document.getElementById("btnEditProfile")?.addEventListener("click", enableProfileEdit);
  document.getElementById("btnCancelProfile")?.addEventListener("click", cancelProfileEdit);

  // Store form submit
  document.getElementById("storeForm")?.addEventListener("submit", handleStoreSubmit);

  // Profile form submit
  document.getElementById("profileForm")?.addEventListener("submit", handleProfileSubmit);

  // Password form submit
  document.getElementById("passwordForm")?.addEventListener("submit", handlePasswordSubmit);

  const storeLogoInput = document.getElementById("store_logo");
  if (storeLogoInput) {
    storeLogoInput.addEventListener("change", handleLogoPreview);
  }
  const removeLogoBtn = document.getElementById("remove_new_logo");
  if (removeLogoBtn) {
    removeLogoBtn.addEventListener("click", removeLogoPreview);
  }

  // Password visibility toggles
  document.querySelectorAll(".password-toggle").forEach((btn) => {
    btn.addEventListener("click", function () {
      const targetId = this.getAttribute("data-target");
      const input = document.getElementById(targetId);

      if (input.type === "password") {
        input.type = "text";
        this.querySelector("img").src = "/image/icon/eye-off.svg";
      } else {
        input.type = "password";
        this.querySelector("img").src = "/image/icon/eye.svg";
      }
    });
  });

  // Modal controls
  document.getElementById("closeConfirmModal")?.addEventListener("click", cancelModal);
  document.getElementById("cancelConfirmBtn")?.addEventListener("click", cancelModal);
  document.getElementById("confirmActionBtn")?.addEventListener("click", executeConfirmedAction);

  // Close modal on outside click
  document.getElementById("confirmModal")?.addEventListener("click", function (e) {
    if (e.target === this) {
      cancelModal();
    }
  });
}

async function initPushSettingsSection() {
  const statusEl = document.getElementById("pushStatus");
  const btnEnable = document.getElementById("btnEnablePush");
  const btnRefresh = document.getElementById("btnRefreshPush");
  const prefChat = document.getElementById("prefChat");
  const prefAuction = document.getElementById("prefAuction");
  const prefOrder = document.getElementById("prefOrder");

  if (!statusEl || !btnEnable || !prefChat || !prefAuction || !prefOrder) return;

  const disableControls = (disabled) => {
    [prefChat, prefAuction, prefOrder, btnEnable, btnRefresh].forEach((el) => el && (el.disabled = disabled));
  };

  if (!window.pushSettings || !window.pushSettings.isSupported()) {
    statusEl.textContent = "Browser tidak mendukung push notification.";
    disableControls(true);
    return;
  }

  const updateStatus = (text) => {
    statusEl.textContent = text;
  };

  const loadPrefs = async () => {
    try {
      const res = await window.pushSettings.getPreferences();
      if (res?.success && res?.data) {
        pushPreferences = res.data;
        prefChat.checked = !!res.data.chat_enabled;
        prefAuction.checked = !!res.data.auction_enabled;
        prefOrder.checked = !!res.data.order_enabled;
      }
      if (Notification.permission === "granted" && btnRefresh) {
        btnRefresh.style.display = "inline-flex";
      }
      updateStatus(Notification.permission === "granted" ? "Notifikasi aktif" : "Aktifkan notifikasi agar tidak ketinggalan update");
    } catch (err) {
      console.error("Failed to load push preferences", err);
      updateStatus("Gagal memuat preferensi notifikasi");
    }
  };

  const syncPreferences = async () => {
    try {
      const res = await window.pushSettings.updatePreferences({
        chat_enabled: prefChat.checked,
        auction_enabled: prefAuction.checked,
        order_enabled: prefOrder.checked,
      });
      if (res?.success) {
        pushPreferences = res.data;
        showToast("Preferensi notifikasi disimpan", "success");
      } else {
        showToast(res?.message || "Gagal menyimpan preferensi", "error");
      }
    } catch (err) {
      console.error("Failed to update push prefs", err);
      showToast("Gagal menyimpan preferensi", "error");
    }
  };

  prefChat.addEventListener("change", syncPreferences);
  prefAuction.addEventListener("change", syncPreferences);
  prefOrder.addEventListener("change", syncPreferences);

  const subscribe = async (btn) => {
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Memproses...";
    try {
      await window.pushSettings.registerPush();
      await loadPrefs();
      updateStatus("Notifikasi berhasil diaktifkan");
      showToast("Perangkat berhasil didaftarkan untuk push notification", "success");
      if (btnRefresh) btnRefresh.style.display = "inline-flex";
    } catch (err) {
      console.error("Register push failed", err);
      showToast(err?.message || "Gagal mengaktifkan notifikasi", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  };

  btnEnable.addEventListener("click", () => subscribe(btnEnable));
  if (btnRefresh) {
    btnRefresh.addEventListener("click", () => subscribe(btnRefresh));
  }

  loadPrefs();
}

async function loadProfile() {
  try {
    const res = await ajaxGet("/api/profile");

    console.log("Profile data loaded:", res.data);

    if (res.ok && res.data.success && res.data.data) {
      profileData = res.data.data;
      populateForm();
    } else {
      const errorMsg = handleApiError(res, "Gagal memuat data profil");
      showErrorMessage(errorMsg);
    }
  } catch (err) {
    console.error("Error loading profile:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Terjadi kesalahan saat memuat profil";

    showErrorMessage(errorMessage);
  }
}

function populateForm() {
  if (!profileData) {
    return;
  }

  // Store info
  if (profileData.store) {
    const storeNameInput = document.getElementById("store_name");
    if (storeNameInput) {
      storeNameInput.value = profileData.store.store_name || "";
    }

    const currentLogoImg = document.getElementById("current_store_logo");
    const noLogoText = document.getElementById("no_logo_text");

    if (profileData.store.store_logo_path) {
      currentLogoImg.src = profileData.store.store_logo_path;
      currentLogoImg.style.display = "block";
      noLogoText.style.display = "none";
    } else {
      currentLogoImg.style.display = "none";
      noLogoText.style.display = "block";
    }

    if (quillEditor) {
      const description = profileData.store.store_description || "";
      // Use setContents for proper Quill initialization, not innerHTML
      if (description) {
        quillEditor.clipboard.dangerouslyPasteHTML(0, description);
      } else {
        quillEditor.setText("");
      }

      const hiddenTextarea = document.getElementById("store_description");
      if (hiddenTextarea) {
        hiddenTextarea.value = description;
      }
    }
  }

  // Profile info
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const addressInput = document.getElementById("address");

  if (nameInput) nameInput.value = profileData.name || "";
  if (emailInput) emailInput.value = profileData.email || "";
  if (addressInput) addressInput.value = profileData.address || "";
}

function enableStoreEdit() {
  isEditingStore = true;

  // Enable form fields
  document.getElementById("store_name").disabled = false;
  quillEditor.enable();

  // Show logo upload section
  const logoUploadSection = document.querySelector(".logo-upload-section");
  if (logoUploadSection) {
    logoUploadSection.style.display = "block";
  }

  // Toggle buttons
  document.getElementById("btnEditStore").style.display = "none";
  document.getElementById("btnSaveStore").style.display = "inline-block";
  document.getElementById("btnCancelStore").style.display = "inline-block";
}

function cancelStoreEdit() {
  isEditingStore = false;

  // Restore original values first
  if (profileData.store) {
    document.getElementById("store_name").value = profileData.store.store_name || "";
    quillEditor.root.innerHTML = profileData.store.store_description || "";
  }

  // Clear logo preview
  removeLogoPreview();

  // Hide logo upload section
  const logoUploadSection = document.querySelector(".logo-upload-section");
  if (logoUploadSection) {
    logoUploadSection.style.display = "none";
  }

  // Clear any errors
  clearErrors();

  // Disable form fields
  document.getElementById("store_name").disabled = true;
  quillEditor.disable();

  // Toggle buttons
  document.getElementById("btnEditStore").style.display = "inline-block";
  document.getElementById("btnSaveStore").style.display = "none";
  document.getElementById("btnCancelStore").style.display = "none";
}

function enableProfileEdit() {
  isEditingProfile = true;

  // Enable form fields
  document.getElementById("name").disabled = false;
  document.getElementById("address").disabled = false;

  // Toggle buttons
  document.getElementById("btnEditProfile").style.display = "none";
  document.getElementById("btnSaveProfile").style.display = "inline-block";
  document.getElementById("btnCancelProfile").style.display = "inline-block";
}

function cancelProfileEdit() {
  isEditingProfile = false;

  // Restore original data first
  populateForm();

  // Clear any errors
  clearErrors();

  // Disable form fields
  document.getElementById("name").disabled = true;
  document.getElementById("address").disabled = true;

  // Toggle buttons
  document.getElementById("btnEditProfile").style.display = "inline-block";
  document.getElementById("btnSaveProfile").style.display = "none";
  document.getElementById("btnCancelProfile").style.display = "none";
}

function handleStoreSubmit(e) {
  e.preventDefault();
  clearErrors();

  const storeName = document.getElementById("store_name").value.trim();
  const storeDescription = quillEditor.root.innerHTML.trim();
  const storeLogoInput = document.getElementById("store_logo");

  // Client-side validation
  let hasError = false;

  if (!storeName) {
    showFieldError("store_name", "Nama toko tidak boleh kosong");
    hasError = true;
  } else if (storeName.length > 100) {
    showFieldError("store_name", "Nama toko maksimal 100 karakter");
    hasError = true;
  }

  if (!storeDescription || storeDescription === "<p><br></p>") {
    showFieldError("store_description", "Deskripsi toko tidak boleh kosong");
    hasError = true;
  }

  if (hasError) return;

  // Show confirmation modal
  currentAction = async () => {
    const formData = new FormData();
    formData.append("store_name", storeName);
    formData.append("store_description", storeDescription);
    // Add logo file if selected
    if (storeLogoInput.files.length > 0) {
      formData.append("store_logo", storeLogoInput.files[0]);
    }

    await updateStore(formData);
  };

  showConfirmModal("Konfirmasi Perubahan", "Apakah Anda yakin ingin menyimpan perubahan informasi toko?");
}

async function updateStore(formData) {
  const btn = document.getElementById("btnSaveStore");
  btn.disabled = true;

  try {
    const res = await ajax("/api/profile/store/update", {
      method: "POST",
      body: formData,
      isFormData: true,
    });

    // Check for 401 Unauthorized
    if (res.status === 401) {
      showToast(res.data.message || "Sesi Anda telah berakhir. Silakan login kembali.", "error");
      setTimeout(() => {
        window.location.href = "/login";
      }, 2000);
      return;
    }

    if (res.ok && res.data.success) {
      showToast("Informasi toko berhasil diperbarui", "success");

      // Reload profile data from server to get fresh data
      await loadProfile();

      // Exit edit mode
      cancelStoreEdit();
    } else {
      if (res.data.errors) {
        Object.keys(res.data.errors).forEach((field) => {
          showFieldError(field, res.data.errors[field]);
        });
      } else {
        showToast(res.data.message || "Gagal memperbarui toko", "error");
      }
    }
  } catch (err) {
    console.error("Error updating store:", err);
    showToast("Terjadi kesalahan koneksi. Coba lagi.", "error");
  } finally {
    btn.disabled = false;
  }
}

function handleProfileSubmit(e) {
  e.preventDefault();
  clearErrors();

  const name = document.getElementById("name").value.trim();
  const address = document.getElementById("address").value.trim();

  // Client-side validation
  let hasError = false;

  if (!name) {
    showFieldError("name", "Nama tidak boleh kosong");
    hasError = true;
  }

  if (!address) {
    showFieldError("address", "Alamat tidak boleh kosong");
    hasError = true;
  }

  if (hasError) return;

  // Show confirmation modal
  currentAction = async () => {
    await updateProfile({ name, address });
  };

  showConfirmModal("Konfirmasi Perubahan", "Apakah Anda yakin ingin menyimpan perubahan profil?");
}

async function updateProfile(data) {
  const btn = document.getElementById("btnSaveProfile");
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Menyimpan...";

  try {
    const res = await ajaxPost("/api/profile/update", data);

    if (res.ok && res.data.success) {
      showSuccessMessage("Profil berhasil diperbarui");

      // Reload profile data from server to get fresh data
      await loadProfile();

      // Exit edit mode
      cancelProfileEdit();
    } else {
      if (res.data.errors) {
        Object.keys(res.data.errors).forEach((field) => {
          showFieldError(field, res.data.errors[field]);
        });
      } else {
        const errorMsg = handleApiError(res, "Gagal memperbarui profil");
        showErrorMessage(errorMsg);
      }
    }
  } catch (err) {
    console.error("Error updating profile:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Terjadi kesalahan saat memperbarui profil";

    showErrorMessage(errorMessage);
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

function handlePasswordSubmit(e) {
  e.preventDefault();
  clearErrors();

  const currentPassword = document.getElementById("current_password").value;
  const newPassword = document.getElementById("new_password").value;
  const confirmPassword = document.getElementById("confirm_password").value;

  // Client-side validation
  let hasError = false;

  if (!currentPassword) {
    showFieldError("current_password", "Password lama harus diisi");
    hasError = true;
  }

  if (!newPassword) {
    showFieldError("new_password", "Password baru harus diisi");
    hasError = true;
  } else if (!isValidPassword(newPassword)) {
    showFieldError("new_password", "Password minimal 8 karakter, harus mengandung huruf besar, huruf kecil, angka, dan simbol");
    hasError = true;
  }

  if (!confirmPassword) {
    showFieldError("confirm_password", "Konfirmasi password harus diisi");
    hasError = true;
  } else if (newPassword !== confirmPassword) {
    showFieldError("confirm_password", "Konfirmasi password tidak cocok");
    hasError = true;
  }

  if (hasError) return;

  // Show confirmation modal
  currentAction = async () => {
    await changePassword({
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
  };

  showConfirmModal(
    "Konfirmasi Ubah Password",
    "Apakah Anda yakin ingin mengubah password? Anda akan tetap login setelah perubahan."
  );
}

async function changePassword(data) {
  const btn = document.getElementById("btnChangePassword");
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Memproses...";

  try {
    const res = await ajaxPost("/api/profile/password", data);

    if (res.ok && res.data.success) {
      showSuccessMessage("Password berhasil diubah");

      // Clear password form
      document.getElementById("passwordForm").reset();
    } else {
      if (res.data.errors) {
        Object.keys(res.data.errors).forEach((field) => {
          showFieldError(field, res.data.errors[field]);
        });
      } else {
        const errorMsg = handleApiError(res, "Gagal mengubah password");
        showErrorMessage(errorMsg);
      }
    }
  } catch (err) {
    console.error("Error changing password:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Terjadi kesalahan saat mengubah password";

    showErrorMessage(errorMessage);
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

function isValidPassword(password) {
  // Min 8 chars, must contain: uppercase, lowercase, number, symbol
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  return minLength && hasUpper && hasLower && hasNumber && hasSymbol;
}

function showConfirmModal(title, message) {
  document.getElementById("confirmModalTitle").textContent = title;
  document.getElementById("confirmModalMessage").textContent = message;
  document.getElementById("confirmModal").classList.add("show");
}

function closeModal() {
  document.getElementById("confirmModal").classList.remove("show");
}

function cancelModal() {
  closeModal();
  currentAction = null; // Reset action when cancelled
}

async function executeConfirmedAction() {
  if (currentAction && typeof currentAction === "function") {
    const actionToExecute = currentAction;
    currentAction = null; // Reset after saving reference
    closeModal();
    await actionToExecute();
  }
}

function showFieldError(field, message) {
  const errorElement = document.getElementById(`${field}-error`);
  if (errorElement) {
    errorElement.textContent = message;
  }
}

function clearErrors() {
  document.querySelectorAll(".form-error").forEach((el) => {
    el.textContent = "";
  });
}

// Preserve external toast (from toast.php) to avoid recursion
const externalToast = typeof window.showToast === "function" ? window.showToast : null;
const showToast = (message, type = "success") => {
  if (externalToast && externalToast !== showToast) {
    return externalToast(message, type);
  }
  console[type === "error" ? "error" : "log"](message);
};

function handleLogoPreview(e) {
  const file = e.target.files[0];
  if (!file) {
    return;
  }

  // Validate file type
  const validTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!validTypes.includes(file.type)) {
    showToast("Format file tidak valid. Gunakan JPG, PNG, GIF, atau WEBP", "error");
    e.target.value = "";
    return;
  }

  // Validate file size (max 2MB)
  const maxSize = 2 * 1024 * 1024;
  if (file.size > maxSize) {
    showToast("Ukuran file terlalu besar. Maksimal 2MB", "error");
    e.target.value = "";
    return;
  }

  // Show preview
  const reader = new FileReader();
  reader.onload = function (event) {
    const newLogoPreview = document.getElementById("new_logo_preview");
    const newLogoImg = document.getElementById("new_logo_img");

    newLogoImg.src = event.target.result;
    newLogoPreview.style.display = "block";
  };
  reader.readAsDataURL(file);
}

function removeLogoPreview() {
  const storeLogoInput = document.getElementById("store_logo");
  const newLogoPreview = document.getElementById("new_logo_preview");
  const newLogoImg = document.getElementById("new_logo_img");

  if (storeLogoInput) {
    storeLogoInput.value = "";
  }

  if (newLogoPreview) {
    newLogoPreview.style.display = "none";
  }

  if (newLogoImg) {
    newLogoImg.src = "";
  }
}
