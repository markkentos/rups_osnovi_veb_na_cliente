const API_BASE_URL = "http://95.163.242.125";
const RETRY_LIMIT = 3;
const RETRY_DELAY_MS = 1500;

const toastsContainer = document.querySelector("#toast-container");
const themeToggle = document.querySelector("#theme-toggle");
const galleryGrid = document.querySelector("#gallery-grid");
const galleryLoader = document.querySelector("#gallery-loader");
const galleryMessage = document.querySelector("#gallery-message");
const galleryReloadButton = document.querySelector("#gallery-reload");
const temperatureForm = document.querySelector("#temperature-form");
const temperatureSubmit = document.querySelector("#temperature-submit");

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const text = document.createElement("p");
  text.className = "toast__text";
  text.textContent = message;

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "toast__close";
  closeButton.setAttribute("aria-label", "Закрыть уведомление");
  closeButton.innerHTML = "&times;";
  closeButton.addEventListener("click", () => {
    toast.classList.remove("toast--visible");
    const removeToast = () => toast.remove();
    toast.addEventListener("transitionend", removeToast, { once: true });
    setTimeout(removeToast, 400);
  });

  toast.append(text, closeButton);
  toastsContainer.append(toast);
  requestAnimationFrame(() => toast.classList.add("toast--visible"));
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  themeToggle.textContent = theme === "dark" ? "Светлая тема" : "Тёмная тема";
}

applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", () => {
  const nextTheme =
    document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", nextTheme);
  localStorage.setItem("theme", nextTheme);
  applyTheme(nextTheme);
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function setGalleryLoading(isLoading) {
  galleryLoader.hidden = !isLoading;
  galleryReloadButton.disabled = isLoading;
  galleryGrid.setAttribute("aria-busy", isLoading ? "true" : "false");
}

function showGalleryMessage(text) {
  galleryMessage.textContent = text;
  galleryMessage.hidden = false;
}

function renderGallery(images) {
  galleryMessage.hidden = true;
  galleryGrid.innerHTML = "";
  if (images.length === 0) {
    showGalleryMessage("Изображения не найдены");
    return;
  }
  const fragment = document.createDocumentFragment();
  images.forEach((image) => {
    const card = document.createElement("li");
    card.className = "gallery-card";

    const img = document.createElement("img");
    img.className = "gallery-card__image";
    img.src = image.url;
    img.alt = image.alt || "Изображение";
    img.loading = "lazy";

    const caption = document.createElement("p");
    caption.className = "gallery-card__caption";
    caption.textContent = image.description || image.alt || "Без описания";

    card.append(img, caption);
    fragment.append(card);
  });
  galleryGrid.append(fragment);
}

function getErrorMessage(error) {
  return error.name === "TypeError" ? "Ошибка сети. Сервер недоступен" : error.message;
}

function parseJson(text) {
  if (!text) {
    return {};
  }
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

async function loadGallery() {
  setGalleryLoading(true);
  let retries = 0;
  let lastError;
  while (true) {
    try {
      const response = await fetch(`${API_BASE_URL}/images`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(`сервер ответил со статусом ${response.status}`);
      }
      const images = await response.json();
      if (!Array.isArray(images)) {
        throw new Error("сервер вернул данные неверного формата");
      }
      setGalleryLoading(false);
      renderGallery(images);
      return;
    } catch (error) {
      lastError = error;
      if (retries >= RETRY_LIMIT) {
        break;
      }
      retries += 1;
      await sleep(RETRY_DELAY_MS);
    }
  }
  setGalleryLoading(false);
  showGalleryMessage("Не удалось загрузить изображения. Попробуйте позже.");
  showToast(`Не удалось загрузить галерею: ${getErrorMessage(lastError)}`, "error");
}

galleryReloadButton.addEventListener("click", () => {
  loadGallery();
});

loadGallery();

let isSending = false;

temperatureForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSending) {
    return;
  }
  isSending = true;
  temperatureSubmit.disabled = true;

  const classValue = document.querySelector("#temperature-class").value.trim();
  const tempValue = Number(document.querySelector("#temperature-value").value);

  try {
    const response = await fetch(`${API_BASE_URL}/temp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ class: classValue, temp: tempValue }),
    });
    const data = parseJson(await response.text());
    if (!response.ok) {
      throw new Error(data.message || "Не удалось отправить данные");
    }
    showToast(data.message || "Данные успешно отправлены", "success");
    temperatureForm.reset();
  } catch (error) {
    showToast(getErrorMessage(error), "error");
  } finally {
    isSending = false;
    temperatureSubmit.disabled = false;
  }
});
