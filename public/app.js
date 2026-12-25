const video = document.getElementById("camera");
const canvas = document.getElementById("capture");
const startBtn = document.getElementById("start");
const stopBtn = document.getElementById("stop");
const statusEl = document.getElementById("status");

let stream = null;
let cancelled = false;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function stopCamera() {
  cancelled = true;
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
  startBtn.disabled = false;
  stopBtn.disabled = true;
}

async function takeJpeg() {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) throw new Error("تصویر دوربین هنوز آماده نیست.");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video, 0, 0, width, height);
  return await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.86));
}

async function uploadPhoto(blob, number) {
  const form = new FormData();
  form.append("photo", blob, `selfie-${number}.jpg`);
  const response = await fetch("/api/upload", { method: "POST", body: form });
  if (!response.ok) throw new Error("ارسال عکس شماره " + number + " ناموفق بود.");
}

startBtn.addEventListener("click", async () => {
  cancelled = false;
  startBtn.disabled = true;
  stopBtn.disabled = false;
  try {
    statusEl.textContent = "در حال درخواست اجازه دوربین…";
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });
    video.srcObject = stream;
    await video.play();

    for (let i = 1; i <= 3; i++) {
      if (cancelled) break;
      statusEl.textContent = `دوربین فعال است؛ عکس ${i} از ۳ گرفته و ارسال می‌شود.`;
      await wait(1200);
      if (cancelled) break;
      const blob = await takeJpeg();
      if (cancelled) break;
      await uploadPhoto(blob, i);
      statusEl.textContent = `عکس ${i} از ۳ با موفقیت ارسال شد.`;
      if (i < 3) await wait(2000);
    }
    if (!cancelled) statusEl.textContent = "فرایند تمام شد؛ ۳ عکس ارسال شد.";
  } catch (error) {
    statusEl.textContent = error.message || "خطا در دسترسی به دوربین یا ارسال عکس.";
  } finally {
    stopCamera();
  }
});

stopBtn.addEventListener("click", () => {
  stopCamera();
  statusEl.textContent = "فرایند توسط کاربر متوقف شد.";
});
