"use strict";

const web = "https://citymind-tripoli-web.onrender.com";
const statusText = document.querySelector("#status");
const detail = document.querySelector("#detail");
const retry = document.querySelector("button");
const track = document.querySelector(".track");

async function isReady(signal) {
  const response = await fetch(web + "/demo-ready", {
    cache: "no-store", credentials: "omit", redirect: "error", signal,
  });
  if (response.status !== 200 || !response.headers.get("content-type")?.startsWith("application/json")) {
    return false;
  }
  const data = await response.json();
  return data.service === "citymind-tripoli-api" && data.status === "ready";
}

async function launch() {
  retry.hidden = true;
  track.hidden = false;
  statusText.textContent = "نجهّز المدينة لاستقبالك…";
  detail.textContent = "ستفتح المنصّة تلقائيًا. قد تستغرق الزيارة الأولى نحو دقيقة.";

  // Wake both services in parallel. An opaque response never authorizes navigation.
  const deadline = Date.now() + 120_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  fetch("https://citymind-tripoli-api.onrender.com/ready", {
    mode: "no-cors", credentials: "omit", cache: "no-store", redirect: "error", signal: controller.signal,
  }).catch(() => {});

  for (let attempt = 0; attempt < 20 && Date.now() < deadline; attempt++) {
    const ready = await isReady(controller.signal).catch(() => false);
    if (Date.now() >= deadline || controller.signal.aborted) break;
    if (ready) {
      clearTimeout(timer);
      controller.abort();
      statusText.textContent = "المنصّة جاهزة";
      detail.textContent = "نفتح لك CityMind Tripoli الآن…";
      window.location.replace(web + "/login");
      return;
    }
    if (attempt === 4) statusText.textContent = "ما زلنا نجهّز المنصّة…";
    await new Promise(resolve => setTimeout(resolve, Math.min(6000, deadline - Date.now())));
  }

  clearTimeout(timer);
  controller.abort();
  track.hidden = true;
  statusText.textContent = "تعذّر فتح المنصّة الآن";
  detail.textContent = "تحقّق من اتصالك بالإنترنت وحاول مجددًا بعد قليل.";
  retry.hidden = false;
}

retry.addEventListener("click", launch);
launch();
