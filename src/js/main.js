import { loadResumeData } from "./modules/api.js";
import { renderResume } from "./modules/renderer.js?v=20261215a";
import {
  toggleTheme,
  initBackgroundVideo,
  closeVideoModal,
  togglePrintOptions,
  closePrintOptions,
  initMobilePreviewTooltips,
} from "./modules/ui.js?v=20261215a";
import { printApa, printBothLanguages, printPersonal, printSingleLanguage } from "./modules/print.js?v=20261215a";
import { initVisitCounter } from "./modules/ui/visits.js";

/**
 * Punto de entrada principal
 */

let currentLang = "es";
let staticData = null;
let translations = null;
// Datos en edición (vista previa) y último currículo publicado desde el editor
let draftData = null;
let publishedData = null;

const container = document.getElementById("resume-container");

/**
 * Inicialización de la aplicación
 */
async function init(lang = "es") {
  if (lang === currentLang && staticData) return;
  currentLang = lang;
  try {
    const data = await loadResumeData(lang);
    // Tras publicar, GitHub Pages tarda un poco en servir el archivo nuevo
    staticData = publishedData || data.staticData;
    translations = data.translations;

    document.documentElement.lang = currentLang;
    applyUiTranslations(translations);
    renderResume(container, draftData || staticData, translations, currentLang);
    initBackgroundVideo();
    initMobilePreviewTooltips();
  } catch (error) {
    container.innerHTML = `<h2>Error: ${error.message}</h2>`;
  }
}

/**
 * Conexión del editor con la página (modules/editor)
 */
const editorPage = {
  preview(data) {
    draftData = data;
    renderResume(container, data, translations, currentLang);
  },
  commit(data) {
    draftData = null;
    publishedData = data;
    staticData = data;
    renderResume(container, staticData, translations, currentLang);
    initMobilePreviewTooltips();
  },
  discard() {
    draftData = null;
    renderResume(container, staticData, translations, currentLang);
    initMobilePreviewTooltips();
  },
};

/**
 * Tres clics seguidos sobre el nombre del pie de página muestran el botón de editar
 * y muestran u ocultan la opción de imprimir "Personal" (CV con datos personales)
 */
function setupEditorTrigger() {
  const name = document.getElementById("footer-name");
  if (!name) return;
  let clicks = 0;
  let timer = null;
  name.addEventListener("click", async () => {
    clicks += 1;
    clearTimeout(timer);
    timer = setTimeout(() => (clicks = 0), 600);
    if (clicks < 3) return;
    clicks = 0;
    const personal = document.getElementById("print-personal");
    if (personal) personal.style.display = personal.style.display === "none" ? "" : "none";
    const editor = await import("./modules/editor/index.js?v=20261215a");
    editor.revealEditButton(editorPage);
  });
}

/**
 * Traduce los textos fijos de la barra superior
 */
function applyUiTranslations(t) {
  updateViewToggle(t);
  const visitsLabel = document.getElementById("visit-counter-label");
  if (visitsLabel && t.ui && t.ui.visits) visitsLabel.textContent = t.ui.visits;
  if (!t.print) return;
  const labels = {
    "print-es": t.print.option_es,
    "print-en": t.print.option_en,
    "print-both": t.print.option_both,
    "print-apa": t.print.option_apa,
    "print-personal": t.print.option_personal,
  };
  Object.entries(labels).forEach(([id, text]) => {
    const btn = document.getElementById(id);
    if (btn && text) btn.textContent = text;
  });
  const printBtn = document.getElementById("print-btn");
  if (printBtn && t.print.button_title) printBtn.title = t.print.button_title;
}

/**
 * Botón «Ver CV completo» / «Ver CV enfocado»: muestra u oculta lo marcado con
 * "vista" en static.json (renderer.js). Solo cambia la pantalla: el PDF sale enfocado.
 */
function updateViewToggle(t = translations) {
  const btn = document.getElementById("view-toggle");
  if (!btn) return;
  const completo = document.body.classList.contains("cv-completo");
  const ui = (t && t.ui) || {};
  const text = completo ? ui.view_focused || "Ver CV enfocado" : ui.view_full || "Ver CV completo";
  document.getElementById("view-toggle-label").textContent = text;
  btn.title = text;
  btn.setAttribute("aria-label", text);
  btn.setAttribute("aria-pressed", String(completo));
  btn.querySelector(".material-symbols-outlined").textContent = completo ? "unfold_less" : "unfold_more";
}

/**
 * Configuración de Event Listeners
 */
function setupEventListeners() {
  const viewBtn = document.getElementById("view-toggle");
  if (viewBtn)
    viewBtn.addEventListener("click", () => {
      document.body.classList.toggle("cv-completo");
      updateViewToggle();
    });

  // Cambio de tema
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  // Menú de Impresión
  const printBtn = document.getElementById("print-btn");
  if (printBtn)
    printBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePrintOptions();
    });

  // Cerrar menú de impresión al hacer clic fuera
  document.addEventListener("click", () => {
    closePrintOptions();
  });

  // Opciones de Impresión
  const btnEs = document.getElementById("print-es");
  if (btnEs)
    btnEs.addEventListener("click", () => {
      printSingleLanguage(
        "es",
        staticData,
        currentLang,
        loadResumeData,
        renderResume,
      );
    });

  const btnEn = document.getElementById("print-en");
  if (btnEn)
    btnEn.addEventListener("click", () => {
      printSingleLanguage(
        "en",
        staticData,
        currentLang,
        loadResumeData,
        renderResume,
      );
    });

  const btnBoth = document.getElementById("print-both");
  if (btnBoth)
    btnBoth.addEventListener("click", () => {
      printBothLanguages(staticData, currentLang, loadResumeData, renderResume);
    });

  const btnApa = document.getElementById("print-apa");
  if (btnApa)
    btnApa.addEventListener("click", () => {
      printApa(staticData, currentLang, loadResumeData, renderResume);
    });

  const btnPersonal = document.getElementById("print-personal");
  if (btnPersonal)
    btnPersonal.addEventListener("click", () => {
      printPersonal(staticData, currentLang, loadResumeData, renderResume);
    });

  // Cerrar modal con escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeVideoModal();
  });

  // Cambio de idioma
  document.querySelectorAll(".lang-selector button[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => init(btn.dataset.lang));
  });
  window.setLanguage = (lang) => init(lang);
  window.printBothLanguages = () =>
    printBothLanguages(staticData, currentLang, loadResumeData, renderResume);
}

// Carga inicial
document.addEventListener("DOMContentLoaded", () => {
  init("es");
  setupEventListeners();
  setupEditorTrigger();
  initVisitCounter();
});

// Carga tardía de video
window.addEventListener("load", initBackgroundVideo);
