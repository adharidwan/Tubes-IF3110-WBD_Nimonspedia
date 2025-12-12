let profileData = null;
let currentAction = null;
let isEditingProfile = false;
let pushPreferences = null;

document.addEventListener("DOMContentLoaded", function () {
  loadProfile();
  loadBalance();
  initializeEventListeners();
  initPushSettingsSection();
});

function initializeEventListeners() {
  // Profile edit/save/cancel buttons
  document.getElementById("btnEditProfile")?.addEventListener("click", enableProfileEdit);
  document.getElementById("btnCancelProfile")?.addEventListener("click", cancelProfileEdit);

  // Profile form submit
  document.getElementById("profileForm")?.addEventListener("submit", handleProfileSubmit);

  // Password form submit
  document.getElementById("passwordForm")?.addEventListener("submit", handlePasswordSubmit);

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
  document.getElementById("confirmModalClose")?.addEventListener("click", cancelModal);
  document.getElementById("confirmModalCancel")?.addEventListener("click", cancelModal);
  document.getElementById("confirmModalConfirm")?.addEventListener("click", executeConfirmedAction);

  // Close modal on outside click
  document.getElementById("confirmModal")?.addEventListener("click", function (e) {
    if (e.target === this) {
      cancelModal();
    }
  });

  // Top-up form submit
  document.getElementById("topUpForm")?.addEventListener("submit", handleTopUpSubmit);

  // Quick amount buttons
  document.querySelectorAll(".quick-amount").forEach((btn) => {
    btn.addEventListener("click", function () {
      const amount = this.getAttribute("data-amount");
      document.getElementById("top_up_amount").value = amount;
    });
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

  const updateStatus = (message, type = "info") => {
    statusEl.textContent = message;
    statusEl.setAttribute("data-type", type);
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
      updateStatus("Gagal memuat preferensi notifikasi", "error");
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
        showSuccessMessage("Preferensi notifikasi disimpan");
      } else {
        showErrorMessage(res?.message || "Gagal menyimpan preferensi");
      }
    } catch (err) {
      console.error("Failed to update push prefs", err);
      showErrorMessage("Gagal menyimpan preferensi");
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
      showSuccessMessage("Perangkat berhasil didaftarkan untuk push notification");
      btnRefresh.style.display = "inline-flex";
    } catch (err) {
      console.error("Register push failed", err);
      showErrorMessage(err?.message || "Gagal mengaktifkan notifikasi");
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
    const data = res.data;

    if (data.success && data.data) {
      profileData = data.data;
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
  document.getElementById("name").value = profileData.name || "";
  document.getElementById("email").value = profileData.email || "";
  document.getElementById("address").value = profileData.address || "";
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

  // Restore original data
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

    const result = res.data;

    if (result.success) {
      showSuccessMessage("Profil berhasil diperbarui");

      // Reload profile data from server to get fresh data
      await loadProfile();

      // Update navbar name if exists
      const profileName = document.getElementById("profileName");
      const profileAvatar = document.getElementById("profileAvatar");
      if (profileName) profileName.textContent = data.name;
      if (profileAvatar) profileAvatar.textContent = data.name.charAt(0).toUpperCase();

      // Exit edit mode
      cancelProfileEdit();
    } else {
      if (result.errors) {
        Object.keys(result.errors).forEach((field) => {
          showFieldError(field, result.errors[field]);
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

    const result = res.data;

    if (result.success) {
      showSuccessMessage("Password berhasil diubah");

      // Clear password form
      document.getElementById("passwordForm").reset();
    } else {
      if (result.errors) {
        Object.keys(result.errors).forEach((field) => {
          showFieldError(field, result.errors[field]);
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
  const modal = document.getElementById("confirmModal");

  if (!modal) {
    console.error("Modal element not found!");
    return;
  }

  document.getElementById("confirmModalTitle").textContent = title;
  document.getElementById("confirmModalMessage").textContent = message;

  modal.style.display = "flex";
  setTimeout(() => {
    modal.classList.add("active");
  }, 10);

}

function closeModal() {
  const modal = document.getElementById("confirmModal");
  modal.classList.remove("active");
  // Wait for transition to complete before hiding
  setTimeout(() => {
    modal.style.display = "none";
  }, 300);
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

function showNotification(message, type = "success") {
  // Use global toast function from toast.php component
  if (typeof window.showToast === "function") {
    window.showToast(message, type);
  }
}

async function loadBalance() {
  try {
    const res = await ajaxGet("/api/buyer/balance");
    const data = res.data;

    if (data.success && data.balance !== undefined) {
      const balanceElement = document.getElementById("currentBalance");
      if (balanceElement) {
        balanceElement.textContent = "Rp " + data.balance.toLocaleString("id-ID");
      }
    }
  } catch (err) {
    console.error("Error loading balance:", err);
  }
}

async function handleTopUpSubmit(e) {
  e.preventDefault();
  clearErrors();

  const btn = document.getElementById("btnTopUp");
  const originalText = btn.textContent;
  const amount = parseInt(document.getElementById("top_up_amount").value);

  // Validate amount
  if (!amount || amount <= 0) {
    showFieldError("amount", "Jumlah harus lebih dari 0");
    return;
  }

  if (amount < 10000) {
    showFieldError("amount", "Jumlah minimum top-up adalah Rp 10.000");
    return;
  }

  if (amount > 10000000) {
    showFieldError("amount", "Jumlah maksimum top-up adalah Rp 10.000.000");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Memproses...";

  try {
    const res = await ajaxPost("/api/buyer/topup", { amount: amount });

    const result = res.data;

    if (result.success) {
      showSuccessMessage("Top-up berhasil! Saldo Anda telah ditambahkan");

      // Update balance display
      if (result.balance !== undefined) {
        const balanceElement = document.getElementById("currentBalance");
        if (balanceElement) {
          balanceElement.textContent = "Rp " + result.balance.toLocaleString("id-ID");
        }

        document.dispatchEvent(
          new CustomEvent("balanceUpdated", {
            detail: { balance: result.balance },
          })
        );
      }

      // Reset form
      document.getElementById("topUpForm").reset();
    } else {
      const errorMsg = handleApiError(res, "Gagal melakukan top-up");
      showErrorMessage(errorMsg);
    }
  } catch (err) {
    console.error("Error during top-up:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Terjadi kesalahan saat melakukan top-up";

    showErrorMessage(errorMessage);
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

function showSuccessMessage(message) {
  if (typeof window.showToast === "function") {
    window.showToast(message, "success");
  } else {
    console.log("Success:", message);
  }
}

function showErrorMessage(message) {
  if (typeof window.showToast === "function") {
    window.showToast(message, "error");
  } else {
    console.error("Error:", message);
  }
}
