import { getLogoSlug } from "./utils.js";

const SITE_BASE = "https://cityny.github.io/cityny/";

/**
 * Código QR (SVG) con el enlace de un proyecto, visible solo al imprimir
 */

// Texto de una habilidad. Si la etiqueta no es el nombre (idiomas: "Nativo"),
// se muestran los dos ("Español (Nativo)"): la bandera sola no la lee un ATS.
function skillLabel(k, lang) {
  const name = k[`name_${lang}`] || k.name;
  const badge = k[`badge_${lang}`] || k.badge || name;
  return badge.toLowerCase().includes(name.toLowerCase()) ? badge : `${name} (${badge})`;
}

// Vistas del CV: un elemento con "vista": "completa" solo se ve al pulsar «Ver CV completo»
// (nunca en el PDF, salvo un proyecto pedido a propósito); con "vista": "enfocada" solo en
// la vista normal, que es la que se imprime. Sin "vista", en las dos.
function vistaClass(item) {
  if (item.vista === "completa") return " cv-solo-completa";
  if (item.vista === "enfocada") return " cv-solo-enfocada";
  return "";
}
const enPdf = (item) => item.vista !== "completa";

// "Ciudad, Estado (VE)"; sin ciudad ni estado, solo el país ("Venezuela").
function locationText(loc) {
  const parts = [loc.city, loc.region].filter(Boolean);
  if (parts.length) return `${parts.join(", ")} (${loc.countryCode})`;
  return loc.country || loc.countryCode;
}

// Enlace escrito del proyecto: solo se ve en la impresión APA, que no lleva QR.
// Si el proyecto tiene enlace corto, se escribe ese.
function projectUrlHtml(target, shortUrl) {
  if (!target && !shortUrl) return "";
  return `<p class="project-url-print">${shortUrl || new URL(target, SITE_BASE).href}</p>`;
}

function projectQrHtml(target) {
  if (!target || typeof window.qrcode !== "function") return "";
  const absoluteUrl = new URL(target, SITE_BASE).href;
  const qr = window.qrcode(0, "M");
  qr.addData(absoluteUrl);
  qr.make();
  return `<a class="project-qr" href="${absoluteUrl}" aria-hidden="true" tabindex="-1">${qr.createSvgTag({ cellSize: 2, margin: 0, scalable: true })}</a>`;
}

/**
 * Genera el HTML completo del CV
 */
export function generateResumeHTML(staticData, translations, currentLang) {
  const t = translations;
  const s = staticData;
  const currentFullUrl = "https://analista.cc/link/cv";

  const socialIcons = {
    GitHub: "fa-brands fa-github",
    LinkedIn: "fa-brands fa-linkedin",
    Linktree: "fa-solid fa-link",
  };

  const contactLinks = [
    `<span class="contact-item"><span class="material-symbols-outlined icon-contact">mail</span> <a href="mailto:${s.basics.email}">${s.basics.email}</a></span>`,
    ...s.basics.phones.map(
      (p) =>
        `<span class="contact-item"><span class="material-symbols-outlined icon-contact">call</span> <a href="https://wa.me/${p.number.replace(/\D/g, "")}">${p.number}</a></span>`,
    ),
    `<span class="contact-item"><span class="material-symbols-outlined icon-contact">location_on</span> <span class="location-text">${locationText(s.basics.location)}</span></span>`,
    ...s.basics.profiles.map((p) => {
      const shortUrl = p.url
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .replace(/\/$/, "");
      return `<span class="contact-item"><i class="${socialIcons[p.network] || "fa-solid fa-link"} social-icon"></i> <a href="${p.url}" target="_blank" data-print-url="${shortUrl}"> ${p.network}</a></span>`;
    }),
  ];

  const skillsHtml = s.skills
    .map((skill) => {
      const categoryKey = currentLang === "es" ? "category_es" : "category_en";
      return `
            <div class="item-box${vistaClass(skill)}">
                <strong>${skill[categoryKey]}:</strong>
                <div class="skills-badges">
                    ${skill.keywords
                      .map((k) => {
                        const logoSrc =
                          k.logo && k.logo.startsWith("http")
                            ? k.logo
                            : `assets/icons/${getLogoSlug(k.name, k.logo || k.badge)}.svg`;
                        const keywordName = k[`name_${currentLang}`] || k.name;
                        const keywordBadge = skillLabel(k, currentLang);
                        return `
                        <div class="custom-badge-container${vistaClass(k)}" title="${keywordName}">
                            <img src="${logoSrc}" alt="" loading="lazy" decoding="async" onerror="this.remove()">
                            <span>${keywordBadge}</span>
                        </div>`;
                      })
                      .join("")}
                </div>
            </div>`;
    })
    .join("");

  const experienceHtml = s.experience
    .map((job) => {
      const summaryKey = currentLang === "es" ? "summary_es" : "summary_en";
      const positionKey = currentLang === "es" ? "position_es" : "position_en";
      const periodKey = currentLang === "es" ? "period_es" : "period_en";
      // Wrap the job title as the preview trigger when a preview image is available.
      const titleHtml = job.preview
        ? `
          <span class="project-preview-container" style="display:inline-block; position: relative;">
            <span class="job-title" tabindex="0" role="button" aria-haspopup="true" aria-expanded="false">${job[positionKey]}</span>
            <span class="preview-tooltip"><img src="${job.preview}" alt="Preview" loading="lazy" decoding="async"></span>
          </span>`
        : `<span class="job-title" tabindex="0" role="button" aria-haspopup="true" aria-expanded="false">${job[positionKey]}</span>`;
      return `
            <div class="item-box job${vistaClass(job)}">
                <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; margin-bottom: 4px;">
                    <strong style="margin-right: 15px;"><span class="material-symbols-outlined" style="font-size: 1.1em; vertical-align: sub;">work</span> ${titleHtml}</strong>
                    <span style="font-size: 0.9em; opacity: 0.85;">${job.company} &nbsp;|&nbsp; ${job[periodKey]}</span>
                </div>
                <ul style="margin: 3px 0 0 25px; padding: 0; font-size: 0.95em; color: var(--text-secondary);">
                    ${job[summaryKey].map((bullet) => `<li style="margin-bottom: 3px;">${bullet}</li>`).join("")}
                </ul>
            </div>`;
    })
    .join("");

  // Para imprimir: una línea de texto por categoría, que un ATS lee en orden
  // (las columnas de insignias se leen mezcladas fila por fila).
  const skillsPrintHtml = s.skills
    .filter(enPdf)
    .map((skill) => {
      const category = skill[currentLang === "es" ? "category_es" : "category_en"];
      return `<p><strong>${category}:</strong> ${skill.keywords.filter(enPdf).map((k) => skillLabel(k, currentLang)).join(", ")}</p>`;
    })
    .join("");

  const educationHtml = s.education
    .map((edu) => {
      const degreeKey = currentLang === "es" ? "degree_es" : "degree_en";
      const period = edu[currentLang === "es" ? "period_es" : "period_en"];
      return `
            <div class="item-box">
                <span class="material-symbols-outlined">school</span>
                <strong>${edu.institution}</strong>
                ${period ? `<span class="edu-period">&nbsp;|&nbsp; ${period}</span>` : ""}
                <p>${edu[degreeKey]}</p>
            </div>`;
    })
    .join("");

  // Cursos y certificaciones: una línea por curso, para que no ocupen media página
  const certificationsHtml = (s.certifications || [])
    .map((c) => {
      const name = c[`name_${currentLang}`] || c.name_es;
      const institution = c[`institution_${currentLang}`] || c.institution;
      const date = c[`date_${currentLang}`] || c.date;
      return `
            <div class="item-box cert-item${vistaClass(c)}">
                <strong>${name}</strong> — ${institution}${date ? `<span class="edu-period">&nbsp;|&nbsp; ${date}</span>` : ""}
            </div>`;
    })
    .join("");

  const projectsHtml = s.projects
    .map((project) => {
      const descKey =
        currentLang === "es" ? "description_es" : "description_en";
      const linkLabel = currentLang === "es" ? "Ver proyecto" : "View project";
      let projectLink = "";
      // Con "galeria", "Ver proyecto" abre el visor (video e imágenes); el enlace queda de respaldo.
      const galAttr = Array.isArray(project.galeria) && project.galeria.length
        ? ` data-galeria="${project.galeria.join("|")}"${project.poster ? ` data-poster="${project.poster}"` : ""}${project.leyenda ? ` data-leyenda="${project.leyenda}"` : ""}`
        : "";
      if (project.url) {
        projectLink = project.preview
          ? `<p class="project-preview-container" style="display:inline-block;"><a href="${project.url}" target="_blank" rel="noopener"${galAttr}><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> ${linkLabel}</a><span class="preview-tooltip"><img src="${project.preview}" alt="Preview del proyecto" loading="lazy" decoding="async"></span></p>`
          : `<p><a href="${project.url}" target="_blank" rel="noopener"${galAttr}><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> ${linkLabel}</a></p>`;
      }
      const projectVideoButton = project.video
        ? `<p><a href="${project.video}" class="project-action-link" onclick="window.openVideoModal('${project.video}'); return false;"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${linkLabel}</a></p>`
        : "";
      const techKey =
        currentLang === "es" ? "technologies_es" : "technologies_en";
      return `
            <div class="item-box job project-item${vistaClass(project)}">
                <div class="project-body">
                    <strong>${project[`name_${currentLang}`] || project.name}</strong>
                    <p>${project[descKey]}</p>
                    ${projectVideoButton}
                    ${projectLink}
                    <small><strong>${t.project.technologies_label}:</strong> ${project[techKey].join(", ")}</small>
                </div>
                ${projectQrHtml(project.url || project.video)}
                ${projectUrlHtml(project.url || project.video, project.short_url)}
            </div>`;
    })
    .join("");

  const summaryText =
    s.basics[currentLang === "es" ? "summary_es" : "summary_en"] || "";

  return `
    <table class="cv-print-table">
      <thead><tr><td><div class="cv-page-header-space"></div></td></tr></thead>
      <tbody>
        <tr>
          <td class="cv-print-cell">
            <header>

                <h1>
                  <a href="${currentFullUrl}" style="text-decoration: none; color: inherit;">${s.basics.name}</a>
                  <span class="qr-container">
                    <span class="material-symbols-outlined qr-icon">qr_code_2</span>
                    <div class="qr-popup">
                      <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(currentFullUrl)}" alt="QR Code">
                      <p>${currentLang === "es" ? "Escanea para ver online" : "Scan to view online"}</p>
                    </div>
                  </span>
                </h1>
                <p class="subtitle">${s.basics[`title_${currentLang}`] || ""}</p>
                <div class="contact-info">${contactLinks.join(" | ")}</div>
            </header>
            <section class="summary-section">
                <h3>${t.sections.about_me}</h3>
                <p>${summaryText}</p>
            </section>
            <section>
                <h3>${t.sections.technical_skills}</h3>
                <div class="skills-grid">${skillsHtml}</div>
                <div class="skills-print-list">${skillsPrintHtml}</div>
            </section>
            <section>
                <h3>${t.sections.work_experience}</h3>
                ${experienceHtml}
            </section>
            <section>
                <h3>${t.sections.education}</h3>
                ${educationHtml}
            </section>
            ${certificationsHtml ? `
            <section>
                <h3>${t.sections.certifications || "Cursos y Certificaciones"}</h3>
                ${certificationsHtml}
            </section>` : ""}
            <section>
                <h3>${t.sections.featured_projects}</h3>
                ${projectsHtml}
            </section>
                <div class="digital-version-print">
                    ${currentLang === "es" ? "Versión digital:" : "Digital version:"} 
                    <a href="${currentFullUrl}">${currentFullUrl.replace(/^https?:\/\//, "")}</a>
                </div>
          </td>
        </tr>
      </tbody>
    </table>`;
}

/**
 * Renderiza el CV en el contenedor especificado
 */
export function renderResume(container, staticData, translations, currentLang) {
  if (!container) return;

  // Actualizar año en footer (fuera del contenedor dinámico si es posible, pero aquí lo manejamos)
  const dateSpan = document.getElementById("current-date");
  if (dateSpan) dateSpan.textContent = new Date().getFullYear();

  container.innerHTML = generateResumeHTML(
    staticData,
    translations,
    currentLang,
  );
}
