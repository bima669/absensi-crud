let allData = [];
let filtered = [];
let currentPage = 1;
let perPage = 10;
let deleteTargetId = null;

function loadData() {
  const raw = localStorage.getItem("absensi_data");
  allData = raw ? JSON.parse(raw) : [];
}

function saveData() {
  localStorage.setItem("absensi_data", JSON.stringify(allData));
}

function render() {
  loadData();
  applyFilterSort();
  updateStats();
  renderTable();
  renderPagination();
}

function applyFilterSort() {
  const keyword = document.getElementById("searchInput").value.toLowerCase();
  const sort = document.getElementById("sortSelect").value;

  filtered = allData.filter((d) => d.nama.toLowerCase().includes(keyword));

  if (sort === "nama_asc")
    filtered.sort((a, b) => a.nama.localeCompare(b.nama));
  else if (sort === "nama_desc")
    filtered.sort((a, b) => b.nama.localeCompare(a.nama));
  else if (sort === "tanggal_desc")
    filtered.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
  else if (sort === "tanggal_asc")
    filtered.sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));

  currentPage = 1;
}

function renderTable() {
  const tbody = document.getElementById("tableBody");
  perPage = parseInt(document.getElementById("perPage").value);
  const start = (currentPage - 1) * perPage;
  const end = start + perPage;
  const paginated = filtered.slice(start, end);

  if (paginated.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8">
        <div class="empty-state">
          <i class="fas fa-inbox d-block"></i>
          <p>Tidak ada data absensi${document.getElementById("searchInput").value ? " yang cocok" : ""}.<br>
          <a href="tambah.html" class="btn btn-primary btn-sm mt-2"><i class="fas fa-plus mr-1"></i>Tambah Absensi</a></p>
        </div>
      </td></tr>`;
    return;
  }

  tbody.innerHTML = paginated
    .map(
      (d, i) => `
      <tr>
        <td class="text-muted">${start + i + 1}</td>
        <td><strong>${escHtml(d.nama)}</strong></td>
        <td class="text-muted" style="max-width:160px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">${escHtml(d.alamat)}</td>
        <td>
          <span class="badge-gender ${d.jenisKelamin === "Laki-laki" ? "badge-laki" : "badge-perempuan"}">
            <i class="fas ${d.jenisKelamin === "Laki-laki" ? "fa-mars" : "fa-venus"} mr-1"></i>${d.jenisKelamin}
          </span>
        </td>
        <td>${formatTanggal(d.tanggal)}</td>
        <td>${d.jamMasuk}</td>
        <td>${d.jamKeluar}</td>
        <td>
          <button class="btn-action edit" title="Edit" onclick="openEdit('${d.id}')"><i class="fas fa-pen"></i></button>
          <button class="btn-action delete" title="Hapus" onclick="openDelete('${d.id}', '${escHtml(d.nama)}')"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `,
    )
    .join("");
}

function renderPagination() {
  perPage = parseInt(document.getElementById("perPage").value);
  const totalPages = Math.ceil(filtered.length / perPage);
  const start = Math.min((currentPage - 1) * perPage + 1, filtered.length);
  const end = Math.min(currentPage * perPage, filtered.length);

  document.getElementById("info-text").textContent =
    filtered.length === 0
      ? "Tidak ada data"
      : `Menampilkan ${start}–${end} dari ${filtered.length} data`;

  document.getElementById("btnPrev").disabled = currentPage === 1;
  document.getElementById("btnNext").disabled = currentPage >= totalPages;

  const pageNums = document.getElementById("pageNumbers");
  pageNums.innerHTML = "";
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1) {
      const btn = document.createElement("button");
      btn.className = "page-btn" + (p === currentPage ? " active" : "");
      btn.textContent = p;
      btn.onclick = () => {
        currentPage = p;
        renderTable();
        renderPagination();
      };
      pageNums.appendChild(btn);
    } else if (Math.abs(p - currentPage) === 2) {
      const span = document.createElement("span");
      span.textContent = "…";
      span.style.cssText = "padding: 0 4px; color: var(--muted)";
      pageNums.appendChild(span);
    }
  }
}

function updateStats() {
  document.getElementById("stat-total").textContent = allData.length;
  document.getElementById("stat-laki").textContent = allData.filter(
    (d) => d.jenisKelamin === "Laki-laki",
  ).length;
  document.getElementById("stat-perempuan").textContent = allData.filter(
    (d) => d.jenisKelamin === "Perempuan",
  ).length;
}

// ========== EDIT ==========
function openEdit(id) {
  const d = allData.find((x) => x.id === id);
  if (!d) return;
  document.getElementById("editId").value = d.id;
  document.getElementById("editNama").value = d.nama;
  document.getElementById("editAlamat").value = d.alamat;
  document.getElementById("editJK").value = d.jenisKelamin;
  document.getElementById("editTanggal").value = d.tanggal;
  document.getElementById("editJamMasuk").value = d.jamMasuk;
  document.getElementById("editJamKeluar").value = d.jamKeluar;
  $("#editModal").modal("show");
}

function saveEdit() {
  const id = document.getElementById("editId").value;
  const nama = document.getElementById("editNama").value.trim();
  const alamat = document.getElementById("editAlamat").value.trim();
  const jk = document.getElementById("editJK").value;
  const tanggal = document.getElementById("editTanggal").value;
  const masuk = document.getElementById("editJamMasuk").value;
  const keluar = document.getElementById("editJamKeluar").value;

  if (!nama || !alamat || !tanggal || !masuk || !keluar) {
    showToast("Semua field wajib diisi!", "error");
    return;
  }

  const idx = allData.findIndex((x) => x.id === id);
  if (idx !== -1) {
    allData[idx] = {
      ...allData[idx],
      nama,
      alamat,
      jenisKelamin: jk,
      tanggal,
      jamMasuk: masuk,
      jamKeluar: keluar,
    };
    saveData();
    $("#editModal").modal("hide");
    render();
    showToast("Data berhasil diperbarui!", "success");
  }
}

// Delete
function openDelete(id, nama) {
  deleteTargetId = id;
  document.getElementById("deleteNama").textContent = nama;
  $("#deleteModal").modal("show");
}

function confirmDelete() {
  allData = allData.filter((d) => d.id !== deleteTargetId);
  saveData();
  $("#deleteModal").modal("hide");
  render();
  showToast("Data berhasil dihapus.", "success");
}

// pagination
function changePage(dir) {
  perPage = parseInt(document.getElementById("perPage").value);
  const totalPages = Math.ceil(filtered.length / perPage);
  currentPage = Math.max(1, Math.min(currentPage + dir, totalPages));
  renderTable();
  renderPagination();
}

function escHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatTanggal(str) {
  if (!str) return "-";
  const [y, m, d] = str.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Ags",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${d} ${months[parseInt(m) - 1]} ${y}`;
}

function showToast(msg, type = "success") {
  const container = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = `toast-notif ${type}`;
  el.innerHTML = `<i class="fas ${type === "success" ? "fa-check-circle" : "fa-exclamation-circle"}"></i> ${msg}`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

document.getElementById("searchInput").addEventListener("input", () => {
  applyFilterSort();
  renderTable();
  renderPagination();
});
document.getElementById("sortSelect").addEventListener("change", () => {
  applyFilterSort();
  renderTable();
  renderPagination();
});
document.getElementById("perPage").addEventListener("change", () => {
  currentPage = 1;
  renderTable();
  renderPagination();
});

render();

// Cek apakah ada pesan sukses dari halaman tambah
const msg = sessionStorage.getItem("flash_message");
if (msg) {
  showToast(msg, "success");
  sessionStorage.removeItem("flash_message");
}
