const API = "";

const showLoginBtn = document.getElementById("showLoginBtn");
const showRegisterBtn = document.getElementById("showRegisterBtn");
const logoutBtn = document.getElementById("logoutBtn");

const loginBox = document.getElementById("loginBox");
const registerBox = document.getElementById("registerBox");

const loginBtn = document.getElementById("loginBtn");
const registerBtn = document.getElementById("registerBtn");

const welcomeText = document.getElementById("welcomeText");
const roleBadge = document.getElementById("roleBadge");

const tourList = document.getElementById("tourList");
const favoriteList = document.getElementById("favoriteList");
const historyList = document.getElementById("historyList");
const tourSearch = document.getElementById("tourSearch");

const adminSection = document.getElementById("adminSection");
const adminTourTable = document.getElementById("adminTourTable");
const tourForm = document.getElementById("tourForm");
const resetTourFormBtn = document.getElementById("resetTourFormBtn");

const chatLocked = document.getElementById("chatLocked");
const chatArea = document.getElementById("chatArea");
const chatBox = document.getElementById("chatBox");
const chatInput = document.getElementById("chatInput");
const sendChatBtn = document.getElementById("sendChatBtn");

let currentTours = [];
let currentFavorites = [];

function getToken() {
  return localStorage.getItem("token");
}

function getUser() {
  const raw = localStorage.getItem("user");
  return raw ? JSON.parse(raw) : null;
}

function setAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

function formatPrice(price) {
  return Number(price).toLocaleString("vi-VN") + " VNĐ";
}

function escapeHtml(str = "") {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function appendChatMessage(role, text) {
  const div = document.createElement("div");
  div.style.marginBottom = "12px";
  div.style.lineHeight = "1.6";
  div.innerHTML = `<strong>${role}:</strong> ${escapeHtml(text)}`;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function updateChatUI() {
  const token = getToken();
  if (token) {
    chatLocked.classList.add("hidden");
    chatArea.classList.remove("hidden");
  } else {
    chatLocked.classList.remove("hidden");
    chatArea.classList.add("hidden");
    chatBox.innerHTML = "";
  }
}

function updateUI() {
  const token = getToken();
  const user = getUser();
  const loggedIn = !!token;

  showLoginBtn.classList.toggle("hidden", loggedIn);
  showRegisterBtn.classList.toggle("hidden", loggedIn);
  logoutBtn.classList.toggle("hidden", !loggedIn);

  if (loggedIn && user) {
    welcomeText.textContent = `Xin chào, ${user.fullName} (${user.email})`;
    roleBadge.textContent = user.role === "admin" ? "Admin" : "User";
    roleBadge.classList.remove("hidden");
    loginBox.classList.add("hidden");
    registerBox.classList.add("hidden");

    if (user.role === "admin") {
      adminSection.classList.remove("hidden");
      loadAdminTours();
    } else {
      adminSection.classList.add("hidden");
    }

    loadFavorites();
    loadHistory();
  } else {
    welcomeText.textContent = "Bạn chưa đăng nhập.";
    roleBadge.classList.add("hidden");
    adminSection.classList.add("hidden");
    favoriteList.innerHTML = "Đăng nhập để lưu tour yêu thích.";
    historyList.innerHTML = "Chưa có lịch sử chat.";
  }

  updateChatUI();
}

showLoginBtn.addEventListener("click", () => {
  loginBox.classList.remove("hidden");
  registerBox.classList.add("hidden");
});

showRegisterBtn.addEventListener("click", () => {
  registerBox.classList.remove("hidden");
  loginBox.classList.add("hidden");
});

logoutBtn.addEventListener("click", () => {
  clearAuth();
  updateUI();
  renderTours(currentTours);
  alert("Đã đăng xuất.");
});

loginBtn.addEventListener("click", async () => {
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();

  const res = await fetch(`${API}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message || "Đăng nhập thất bại.");
    return;
  }

  setAuth(data.token, data.user);
  updateUI();
  renderTours(currentTours);
  alert("Đăng nhập thành công.");
});

registerBtn.addEventListener("click", async () => {
  const fullName = document.getElementById("registerFullName").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const password = document.getElementById("registerPassword").value.trim();

  const res = await fetch(`${API}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fullName, email, password })
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.message || "Đăng ký thất bại.");
    return;
  }

  alert("Đăng ký thành công. Hãy đăng nhập.");
  registerBox.classList.add("hidden");
  loginBox.classList.remove("hidden");
});

async function loadTours(keyword = "") {
  const url = keyword ? `${API}/api/tours?q=${encodeURIComponent(keyword)}` : `${API}/api/tours`;
  const res = await fetch(url);
  const data = await res.json();
  currentTours = data;
  renderTours(data);
}

function renderTours(tours) {
  const user = getUser();
  const loggedIn = !!getToken();

  tourList.innerHTML = "";
  if (!tours.length) {
    tourList.innerHTML = `<div class="empty-state">Không tìm thấy tour phù hợp.</div>`;
    return;
  }

  tours.forEach((tour) => {
    const isFavorite = currentFavorites.some((fav) => Number(fav.id) === Number(tour.id));

    const div = document.createElement("div");
    div.className = "tour-card";
    div.innerHTML = `
      <div class="tour-thumb" style="background-image:url('${escapeHtml(tour.image_url || "")}')">
        <span class="tour-chip">${escapeHtml(tour.category)}</span>
        <span class="tour-chip right">${escapeHtml(tour.duration)}</span>
      </div>
      <div class="tour-body">
        <h3>${escapeHtml(tour.name)}</h3>
        <p class="tour-meta">${escapeHtml(tour.destination)} • ${formatPrice(tour.price)}</p>
        <p class="tour-desc">${escapeHtml(tour.description)}</p>
        <div class="tour-actions">
          <button class="btn btn-light suggest-btn" data-tour='${JSON.stringify(tour)}'>Gợi ý chat</button>
          ${
            loggedIn
              ? `<button class="btn btn-primary favorite-btn" data-id="${tour.id}">
                  ${isFavorite ? "Bỏ thích" : "Yêu thích"}
                 </button>`
              : ""
          }
        </div>
      </div>
    `;
    tourList.appendChild(div);
  });

  document.querySelectorAll(".favorite-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      await toggleFavorite(id);
    });
  });

  document.querySelectorAll(".suggest-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tour = JSON.parse(btn.dataset.tour);
      chatInput.value = `Tôi muốn tư vấn tour ${tour.name}, thời gian ${tour.duration}, ngân sách khoảng ${tour.price} VNĐ.`;
      chatInput.focus();
    });
  });
}

tourSearch.addEventListener("input", (e) => {
  loadTours(e.target.value.trim());
});

async function loadFavorites() {
  const token = getToken();
  if (!token) return;

  const res = await fetch(`${API}/api/favorites`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();

  if (!res.ok) {
    favoriteList.innerHTML = "Không tải được danh sách yêu thích.";
    return;
  }

  currentFavorites = data;
  renderFavoriteList();
  renderTours(currentTours);
}

function renderFavoriteList() {
  if (!currentFavorites.length) {
    favoriteList.innerHTML = "Chưa có tour yêu thích.";
    return;
  }

  favoriteList.innerHTML = currentFavorites
    .map(
      (tour) => `
      <div class="stack-item">
        <strong>${escapeHtml(tour.name)}</strong>
        <div>${escapeHtml(tour.destination)} • ${formatPrice(tour.price)}</div>
      </div>
    `
    )
    .join("");
}

async function toggleFavorite(tourId) {
  const token = getToken();
  if (!token) {
    alert("Hãy đăng nhập trước.");
    return;
  }

  const exists = currentFavorites.some((t) => Number(t.id) === Number(tourId));

  const res = await fetch(`${API}/api/favorites/${tourId}`, {
    method: exists ? "DELETE" : "POST",
    headers: { Authorization: `Bearer ${token}` }
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.message || "Thao tác thất bại.");
    return;
  }

  await loadFavorites();
}

async function loadHistory() {
  const token = getToken();
  if (!token) return;

  const res = await fetch(`${API}/api/history`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();

  if (!res.ok) {
    historyList.innerHTML = "Không tải được lịch sử chat.";
    return;
  }

  if (!data.length) {
    historyList.innerHTML = "Chưa có lịch sử chat.";
    return;
  }

  historyList.innerHTML = data
    .map(
      (item) => `
      <div class="stack-item">
        <div><strong>Hỏi:</strong> ${escapeHtml(item.question)}</div>
        <div><strong>Đáp:</strong> ${escapeHtml(item.answer)}</div>
      </div>
    `
    )
    .join("");
}

async function saveHistory(question, answer) {
  const token = getToken();
  if (!token) return;

  await fetch(`${API}/api/history`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ question, answer })
  });
}

sendChatBtn.addEventListener("click", async () => {
  const token = getToken();
  if (!token) {
    alert("Bạn cần đăng nhập trước.");
    return;
  }

  const message = chatInput.value.trim();
  if (!message) return;

  appendChatMessage("Bạn", message);
  chatInput.value = "";

  try {
    const res = await fetch(`${API}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });

    const data = await res.json();
    const reply = data.reply || "Không có phản hồi từ chatbot.";

    appendChatMessage("Gemini", reply);
    await saveHistory(message, reply);
    await loadHistory();
  } catch (err) {
    appendChatMessage("Gemini", "Lỗi kết nối chatbot.");
  }
});

chatInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    sendChatBtn.click();
  }
});

function fillTourForm(tour) {
  document.getElementById("tourId").value = tour.id || "";
  document.getElementById("tourName").value = tour.name || "";
  document.getElementById("tourDestination").value = tour.destination || "";
  document.getElementById("tourDuration").value = tour.duration || "";
  document.getElementById("tourPrice").value = tour.price || "";
  document.getElementById("tourCategory").value = tour.category || "";
  document.getElementById("tourImageUrl").value = tour.image_url || "";
  document.getElementById("tourDescription").value = tour.description || "";
  document.getElementById("tourFeatured").checked = !!tour.featured;
}

function resetTourForm() {
  tourForm.reset();
  document.getElementById("tourId").value = "";
}

resetTourFormBtn.addEventListener("click", resetTourForm);

async function loadAdminTours() {
  const token = getToken();
  const res = await fetch(`${API}/api/admin/tours`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();

  if (!res.ok) {
    adminTourTable.innerHTML = "Không tải được dữ liệu admin.";
    return;
  }

  adminTourTable.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Tên tour</th>
          <th>Điểm đến</th>
          <th>Giá</th>
          <th>Hành động</th>
        </tr>
      </thead>
      <tbody>
        ${data
          .map(
            (tour) => `
          <tr>
            <td>${tour.id}</td>
            <td>${escapeHtml(tour.name)}</td>
            <td>${escapeHtml(tour.destination)}</td>
            <td>${formatPrice(tour.price)}</td>
            <td>
              <button class="btn btn-light edit-tour-btn" data-tour='${JSON.stringify(tour)}'>Sửa</button>
              <button class="btn btn-danger delete-tour-btn" data-id="${tour.id}">Xóa</button>
            </td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;

  document.querySelectorAll(".edit-tour-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tour = JSON.parse(btn.dataset.tour);
      fillTourForm(tour);
      window.scrollTo({ top: adminSection.offsetTop - 40, behavior: "smooth" });
    });
  });

  document.querySelectorAll(".delete-tour-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("Bạn có chắc muốn xóa tour này?")) return;

      const id = btn.dataset.id;
      const res = await fetch(`${API}/api/admin/tours/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      const data = await res.json();
      alert(data.message || "Đã xóa.");
      await loadAdminTours();
      await loadTours(tourSearch.value.trim());
    });
  });
}

tourForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    name: document.getElementById("tourName").value.trim(),
    destination: document.getElementById("tourDestination").value.trim(),
    duration: document.getElementById("tourDuration").value.trim(),
    price: Number(document.getElementById("tourPrice").value),
    category: document.getElementById("tourCategory").value.trim(),
    imageUrl: document.getElementById("tourImageUrl").value.trim(),
    description: document.getElementById("tourDescription").value.trim(),
    featured: document.getElementById("tourFeatured").checked
  };

  const id = document.getElementById("tourId").value.trim();
  const method = id ? "PUT" : "POST";
  const url = id ? `${API}/api/admin/tours/${id}` : `${API}/api/admin/tours`;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  alert(data.message || "Đã lưu tour.");
  resetTourForm();
  await loadAdminTours();
  await loadTours(tourSearch.value.trim());
});
document.getElementById("clearHistoryBtn").onclick = async () => {
  if (!confirm("Bạn có chắc muốn xóa toàn bộ lịch sử chat?")) return;

  const res = await fetch("/api/history", {
    method: "DELETE",
    headers: {
      Authorization: "Bearer " + localStorage.getItem("token"),
    },
  });

  const data = await res.json();
  alert(data.message);

  location.reload();
};
loadTours();
updateUI();