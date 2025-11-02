document.addEventListener("DOMContentLoaded", () => {
  // Tandai link navbar aktif
  document.querySelector('.seller-nav-links a[href="/seller/products"]').classList.add("active");

  // Inisialisasi Quill Editor
  const quill = new Quill("#editor-container", {
    theme: "snow",
    modules: {
      toolbar: [["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["clean"]],
    },
  });

  // Limit Quill editor to 1000 characters
  quill.on("text-change", function () {
    const textLength = quill.getLength() - 1; // -1 untuk trailing newline
    if (textLength > 1000) {
      quill.deleteText(1000, textLength);
    }
  });

  const form = document.getElementById("productForm");
  const pageTitle = document.getElementById("pageTitle");
  const formHeader = document.getElementById("formHeader");
  const formSubheader = document.getElementById("formSubheader");
  const categoryCheckboxes = document.getElementById("categoryCheckboxes");
  const categoryError = document.getElementById("categoryError");
  const descriptionTextarea = document.getElementById("description");
  const submitBtn = document.getElementById("submitBtn");
  const imageInput = document.getElementById("main_image");
  const imagePreview = document.getElementById("imagePreview");
  const imagePreviewContainer = document.getElementById("imagePreviewContainer");
  const changeImageBtn = document.getElementById("changeImageBtn");
  const imageHelpText = document.getElementById("imageHelpText");
  const notification = document.getElementById("notification");

  let editMode = false;
  let productId = null;

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has("id")) {
    editMode = true;
    productId = urlParams.get("id");
  }

  // Helper
  function showNotification(message, isError = false) {
    notification.textContent = message;
    notification.className = isError ? "alert-error" : "alert-success";
    notification.classList.add("show");
    setTimeout(() => {
      notification.classList.remove("show");
    }, 3000);
  }

  // Fetch Kategori untuk Dropdown
  async function fetchCategories() {
    try {
      const res = await ajaxGet("/api/categories");
      if (res.ok && res.data.success) {
        categoryCheckboxes.innerHTML = "";
        res.data.data.forEach((cat) => {
          const item = document.createElement("div");
          item.className = "category-checkbox-item";
          
          const checkbox = document.createElement("input");
          checkbox.type = "checkbox";
          checkbox.name = "category_ids[]";
          checkbox.value = cat.category_id;
          checkbox.id = `cat_${cat.category_id}`;
          
          const label = document.createElement("label");
          label.htmlFor = `cat_${cat.category_id}`;
          label.textContent = cat.name;
          
          item.appendChild(checkbox);
          item.appendChild(label);
          categoryCheckboxes.appendChild(item);
        });
      }
    } catch (error) {
      console.error("Gagal fetch kategori:", error);
    }
  }

  // Load data produk jika mode edit
  async function loadProductData(id) {
    try {
      const res = await ajaxGet(`/api/products/${id}`);
      if (res.ok && res.data.success) {
        const product = res.data.data;
        document.getElementById("product_name").value = product.product_name;
        document.getElementById("price").value = product.price;
        document.getElementById("stock").value = product.stock;
        quill.root.innerHTML = product.description;

        if (product.main_image_path) {
          imagePreview.src = product.main_image_path;
          imagePreviewContainer.style.display = "block";
        }
        
        if (product.category_ids) {
          const categoryIdsArray = product.category_ids.split(',').map(id => id.trim());
          categoryIdsArray.forEach(catId => {
            const checkbox = document.getElementById(`cat_${catId}`);
            if (checkbox) {
              checkbox.checked = true;
            }
          });
        }
      } else {
        showNotification("Gagal memuat data produk: " + res.data.message, true);
      }
    } catch (error) {
      console.error("Gagal load produk:", error);
    }
  }

  // Setup Halaman
  async function setupPage() {
    await fetchCategories(); // Selalu fetch kategori

    if (editMode) {
      pageTitle.textContent = "Edit Produk";
      formHeader.textContent = "Edit Produk";
      formSubheader.textContent = "Perbarui detail produk Anda di bawah ini.";
      submitBtn.textContent = "Simpan Perubahan";
      imageHelpText.textContent = "Maks 2MB. Kosongkan jika tidak ingin mengubah gambar.";
      imageInput.required = false;
      await loadProductData(productId);
    } else {
      pageTitle.textContent = "Tambah Produk";
      formHeader.textContent = "Tambah Produk Baru";
      formSubheader.textContent = "Isi detail produk baru Anda.";
      submitBtn.textContent = "Simpan Produk";
      imageHelpText.textContent = "Maks 2MB. Format: JPG, PNG, WEBP";
      imageInput.required = true;
    }
  }

  // Handle Image Preview
  imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    if (file) {
      const maxSize = 2 * 1024 * 1024;
      if (file.size > maxSize) {
        showNotification("Ukuran file tidak boleh lebih dari 2MB", true);
        imageInput.value = "";
        return;
      }

      // Validasi tipe file
      const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!validTypes.includes(file.type)) {
        showNotification("File harus berupa gambar (JPG, PNG, WEBP)", true);
        imageInput.value = "";
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        imagePreview.src = e.target.result;
        imagePreviewContainer.style.display = "block";
      };
      reader.readAsDataURL(file);
    }
  });

  // Handle "Ganti Foto" button
  changeImageBtn.addEventListener("click", () => {
    imageInput.click(); // Trigger file input
  });

  // Handle Form Submit
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Ambil konten dari Quill
    descriptionTextarea.value = quill.root.innerHTML;

    // Cek deskripsi (Quill bisa return <p><br></p> untuk kosong)
    if (quill.getLength() <= 1) {
      showNotification("Deskripsi tidak boleh kosong", true);
      return;
    }

    // Validasi panjang deskripsi
    const textLength = quill.getLength() - 1;
    if (textLength > 1000) {
      showNotification("Deskripsi tidak boleh lebih dari 1000 karakter", true);
      return;
    }

    // Validasi nama produk
    const productName = document.getElementById("product_name").value;
    if (productName.length > 200) {
      showNotification("Nama produk tidak boleh lebih dari 200 karakter", true);
      return;
    }

    // Validasi harga
    const price = parseInt(document.getElementById("price").value);
    if (price < 1000) {
      showNotification("Harga minimal Rp 1.000", true);
      return;
    }

    // Validasi stok
    const stock = parseInt(document.getElementById("stock").value);
    if (stock < 0) {
      showNotification("Stok tidak boleh negatif", true);
      return;
    }

    const checkedCategories = document.querySelectorAll('input[name="category_ids[]"]:checked');
    if (checkedCategories.length === 0) {
      categoryError.style.display = "block";
      showNotification("Pilih minimal 1 kategori", true);
      return;
    } else {
      categoryError.style.display = "none";
    }

    if (!editMode && !imageInput.files[0]) {
      showNotification("Foto produk wajib diisi", true);
      return;
    }

    // Show confirmation modal before submitting
    const confirmTitle = editMode ? "Konfirmasi Edit Produk" : "Konfirmasi Tambah Produk";
    const confirmMessage = editMode
      ? "Apakah Anda yakin ingin menyimpan perubahan produk ini?"
      : "Apakah Anda yakin ingin menambahkan produk ini?";

    const confirmed = await showConfirm({
      title: confirmTitle,
      message: confirmMessage,
      confirmText: editMode ? "Ya, Simpan Perubahan" : "Ya, Tambah Produk",
      cancelText: "Batal",
      type: "primary",
    });

    if (!confirmed) {
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Menyimpan...";

    const formData = new FormData(form);

    // Tentukan URL dan Method
    let apiUrl = "/api/seller/products";
    let method = "POST";

    if (editMode) {
      apiUrl = `/api/seller/products/${productId}`;
    }

    try {
      const res = await ajax(apiUrl, {
        method: method,
        body: formData,
        isFormData: true,
      });

      if (res.ok && res.data.success) {
        showSuccessMessage(res.data.message || "Produk berhasil disimpan");
        setTimeout(() => {
          window.location.href = "/seller/products";
        }, 1500);
      } else {
        const errorMsg = handleApiError(res, "Gagal menyimpan produk");
        showErrorMessage(errorMsg);
      }
    } catch (error) {
      console.error("Submit error:", error);

      const errorMessage = error.message.includes("Network")
        ? "Tidak ada koneksi internet"
        : error.message.includes("timeout")
        ? "Permintaan timeout"
        : "Terjadi kesalahan. Silakan coba lagi.";

      showErrorMessage(errorMessage);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = editMode ? "Simpan Perubahan" : "Simpan Produk";
    }
  });

  setupPage();
});