const login = document.getElementById("login");
const gallery = document.getElementById("gallery");
const form = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const loginError = document.getElementById("loginError");
const photosEl = document.getElementById("photos");
const countEl = document.getElementById("count");
const statusEl = document.getElementById("status");
const logoutBtn = document.getElementById("logout");
let password = "";

function showLogin(message = "") {
  password = "";
  gallery.hidden = true;
  login.hidden = false;
  logoutBtn.hidden = true;
  loginError.textContent = message;
  photosEl.replaceChildren();
  passwordInput.value = "";
}

async function loadPhotos() {
  statusEl.textContent = "در حال دریافت فهرست عکس‌ها…";
  photosEl.replaceChildren();
  try {
    const response = await fetch("/api/photos", {
      headers: { "x-admin-password": password },
      cache: "no-store"
    });
    if (response.status === 401) return showLogin("رمز عبور نادرست است یا نشست معتبر نیست.");
    if (!response.ok) throw new Error("دریافت عکس‌ها ناموفق بود.");
    const photos = await response.json();
    countEl.textContent = `${photos.length} عکس`;
    document.getElementById("updated").textContent = "آخرین بروزرسانی: " + new Date().toLocaleString("fa-IR");
    if (!photos.length) {
      statusEl.textContent = "هنوز عکسی دریافت نشده است.";
      return;
    }
    statusEl.textContent = "";
    for (const photo of photos) {
      const imageResponse = await fetch(photo.url, {
        headers: { "x-admin-password": password },
        cache: "no-store"
      });
      if (!imageResponse.ok) continue;
      const blobUrl = URL.createObjectURL(await imageResponse.blob());
      const card = document.createElement("article");
      card.className = "photo";
      const img = document.createElement("img");
      img.src = blobUrl;
      img.alt = "عکس دریافتی";
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = photo.name;
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = photo.name;
      link.textContent = "دانلود عکس";
      link.style.display = "inline-block";
      link.style.marginTop = "8px";
      meta.appendChild(document.createElement("br"));
      meta.appendChild(link);
      card.append(img, meta);
      photosEl.appendChild(card);
    }
  } catch (error) {
    statusEl.textContent = error.message || "خطا در ارتباط با سرور.";
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  password = passwordInput.value;
  login.hidden = true;
  gallery.hidden = false;
  logoutBtn.hidden = false;
  await loadPhotos();
});

document.getElementById("refresh").addEventListener("click", loadPhotos);
logoutBtn.addEventListener("click", () => showLogin("از پنل خارج شدید."));
showLogin();
