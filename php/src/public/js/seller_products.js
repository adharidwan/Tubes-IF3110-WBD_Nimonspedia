document.addEventListener("DOMContentLoaded", () => {
  document.querySelector('.seller-nav-links a[href="/seller/products"]').classList.add("active");

  const tableBody = document.getElementById("productTableBody");
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const sortBy = document.getElementById("sortBy");

  const deleteModal = document.getElementById("deleteModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const productNameDelete = document.getElementById("productNameDelete");

  let currentProductId = null;
  let debounceTimer;

  const formatRupiah = (number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(number);

  async function fetchCategories() {
    try {
      const res = await ajaxGet("/api/categories");
      if (res.ok && res.data.success) {
        categoryFilter.innerHTML = '<option value="">Semua Kategori</option>';
        res.data.data.forEach((cat) => {
          const option = document.createElement("option");
          option.value = cat.category_id;
          option.textContent = cat.name;
          categoryFilter.appendChild(option);
        });
      }
    } catch (error) {
      console.error("Gagal fetch kategori:", error);
    }
  }

  async function fetchProducts() {
    const searchTerm = searchInput.value;
    const categoryId = categoryFilter.value;
    const sortValue = sortBy.value;

    let apiUrl = `/api/seller/products?search=${encodeURIComponent(searchTerm)}&category_id=${encodeURIComponent(
      categoryId
    )}&sort=${encodeURIComponent(sortValue)}`;

    try {
      tableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Memuat produk...</td></tr>';
      const res = await ajaxGet(apiUrl);

      if (res.status === 403 || res.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (res.ok && res.data.success && res.data.data.length > 0) {
        renderTable(res.data.data);
      } else if (res.ok && res.data.success) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="5" class="empty-state">
              <div class="empty-state-content">
                <p class="empty-state-text">Tidak ada produk ditemukan.</p>
                <a href="/seller/products/add" class="btn btn-primary">Tambah Produk Pertama</a>
              </div>
            </td>
          </tr>
        `;
      } else {
        throw new Error(res.data.message);
      }
    } catch (error) {
      console.error("Gagal fetch produk:", error);
      tableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Gagal memuat produk.</td></tr>';
    }
  }

  function renderTable(products) {
    tableBody.innerHTML = "";
    products.forEach((product) => {
      const inAuction = !!product.has_active_auction;
      const row = document.createElement("tr");
      row.innerHTML = `
                <td>
                    <div class="product-info">
                        <img src="${product.main_image_path || "/image/logo.png"}" alt="${
        product.product_name
      }" class="product-image">
                        <div>
                            <div class="product-name">${product.product_name}</div>
                            ${
                              inAuction
                                ? '<div class="product-badge"><span class="badge badge-warning">DALAM LELANG</span></div>'
                                : ""
                            }
                        </div>
                    </div>
                </td>
                <td><div class="product-category">${product.category_names || "N/A"}</div></td>
                <td>${formatRupiah(product.price)}</td>
                <td>${product.stock}</td>
                <td>
                    <div class="action-buttons">
                        <a href="/seller/products/edit?id=${product.product_id}" class="btn-edit ${
        inAuction ? "disabled" : ""
      }" ${inAuction ? 'aria-disabled="true" tabindex="-1"' : ""} data-in-auction="${inAuction}">Edit</a>
                        <button class="btn-delete ${inAuction ? "disabled" : ""}" data-id="${product.product_id}" data-name="${
        product.product_name
      }" data-in-auction="${inAuction}">Delete</button>
                        ${
                          inAuction
                            ? `<div class="auction-actions">
                                  <span class="btn btn-warning btn-auction disabled" aria-disabled="true" tabindex="-1" style="pointer-events:none;cursor:not-allowed;">Dalam Lelang</span>
                                  <a href="/seller/auctions" class="btn btn-primary btn-auction" style="margin-left:6px;">Lihat Lelang</a>
                               </div>`
                            : `<a href="/seller/auctions?product=${product.product_id}" class="btn btn-warning btn-auction">Jadikan Lelang</a>`
                        }
                    </div>
                </td>
            `;
      tableBody.appendChild(row);
    });
  }

  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(fetchProducts, 500);
  });

  categoryFilter.addEventListener("change", fetchProducts);
  sortBy.addEventListener("change", fetchProducts);

  tableBody.addEventListener("click", async (e) => {
    if (e.target.classList.contains("btn-edit") && e.target.classList.contains("disabled")) {
      e.preventDefault();
      await showAlert({
        title: "Tidak Dapat Diedit",
        message: "Produk sedang dilelang sehingga tidak bisa diedit.",
        type: "warning",
      });
      return;
    }
    if (e.target.classList.contains("btn-delete")) {
      if (e.target.dataset.inAuction === "true") {
        await showAlert({
          title: "Tidak Dapat Dihapus",
          message: "Produk sedang dilelang sehingga tidak bisa dihapus.",
          type: "warning",
        });
        return;
      }
      currentProductId = e.target.dataset.id;
      productNameDelete.textContent = e.target.dataset.name;
      deleteModal.classList.add("show");
    }
  });

  closeModalBtn.onclick = () => deleteModal.classList.remove("show");
  cancelDeleteBtn.onclick = () => deleteModal.classList.remove("show");
  window.onclick = (e) => {
    if (e.target == deleteModal) {
      deleteModal.classList.remove("show");
    }
  };

  confirmDeleteBtn.addEventListener("click", async () => {
    if (!currentProductId) return;

    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = "Menghapus...";

    try {
      const res = await ajaxDelete(`/api/seller/products/${currentProductId}`);

      if (res.ok && res.data.success) {
        await showAlert({
          title: "Berhasil Dihapus",
          message: "Produk berhasil dihapus dari katalog",
          type: "success",
        });
        fetchProducts();
      } else {
        await showAlert({
          title: "Gagal Menghapus",
          message: res.data.message || "Gagal menghapus produk",
          type: "error",
        });
      }
    } catch (error) {
      await showAlert({
        title: "Terjadi Kesalahan",
        message: "Terjadi kesalahan: " + error.message,
        type: "error",
      });
    } finally {
      deleteModal.classList.remove("show");
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = "Hapus";
      currentProductId = null;
    }
  });

  fetchCategories();
  fetchProducts();
});
