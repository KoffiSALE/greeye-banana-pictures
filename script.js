const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");

toggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll(".nav a").forEach(link => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle?.setAttribute("aria-expanded", "false");
  });
});

// Escape CMS text before placing it in HTML or in an attribute.
function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Only link out to real web addresses.
function isWebUrl(value) {
  return /^https?:\/\//i.test(String(value || "").trim());
}

// A link to a page on this site ("/news/...") or to a real web address.
function isPageLink(value) {
  const link = String(value || "").trim();
  return isWebUrl(link) || (link.startsWith("/") && !link.startsWith("//"));
}

// Serve site images through Netlify's image resizer so phones get light files.
function sized(url, width) {
  const path = String(url || "").trim();
  if (!path.startsWith("/") || path.startsWith("//") || /\.svg$/i.test(path)) return path;
  return `/.netlify/images?url=${encodeURIComponent(path)}&w=${width}&q=75`;
}

function imgAttrs(url, sizes) {
  const path = String(url || "").trim();
  if (sized(path, 1) === path) return `src="${esc(path)}"`;
  const set = [480, 900, 1400].map(w => `${sized(path, w)} ${w}w`).join(", ");
  return `src="${esc(sized(path, 900))}" srcset="${esc(set)}" sizes="${sizes}"`;
}

function socialLinksHTML(company) {
  const links = [
    ["Instagram", company.instagram],
    ["YouTube", company.youtube]
  ].filter(([, url]) => isWebUrl(url));

  return links
    .map(([label, url]) => `<a href="${esc(url.trim())}" target="_blank" rel="noopener">${label}</a>`)
    .join("");
}

async function loadCMSContent() {
  try {
    const [companyRes, filmsRes, newsRes, galleryRes] = await Promise.all([
      fetch("content/company.json"),
      fetch("content/films.json"),
      fetch("content/news.json"),
      fetch("content/gallery.json")
    ]);

    const company = await companyRes.json();
    const filmsData = await filmsRes.json();
    const newsData = await newsRes.json();
    const galleryData = await galleryRes.json();

    const films = filmsData.films || [];
    const news = newsData.news || [];
    const gallery = galleryData.gallery || [];

    // Company information
    const heroCopy = document.querySelector(".hero-copy");
    if (heroCopy && company.about) {
      heroCopy.textContent = company.about;
    }

    const introKicker = document.querySelector(".intro .kicker");
    if (introKicker && company.tagline) {
      introKicker.textContent = company.tagline;
    }

    const introCopy = document.querySelector(".intro-copy p");
    if (introCopy && company.about) {
      introCopy.textContent = company.about;
    }

    // Contact information
    const contactDetails = document.querySelector(".contact-details");
    const socials = socialLinksHTML(company);

    if (contactDetails) {
      contactDetails.innerHTML = `
        <a href="mailto:${esc(company.email)}">${esc(company.email)}</a>
        <a href="tel:${esc((company.phone || "").replace(/\s/g, ""))}">${esc(company.phone)}</a>
        <p>${esc(company.location)}</p>
        ${socials ? `<div class="social-links">${socials}</div>` : ""}
      `;
    }

    const footerSocial = document.querySelector(".footer-social");
    if (footerSocial) {
      footerSocial.innerHTML = socials;
    }

    // Films
    const filmGrid = document.querySelector(".film-grid");

    if (filmGrid && films.length) {
      filmGrid.innerHTML = "";

      films.forEach((film, index) => {
        const card = document.createElement("article");

        let sizeClass = "";
        if (index === 0) sizeClass = "large";
        if (index === films.length - 1) sizeClass = "wide";

        card.className = `film-card ${sizeClass}`;

        const imageClass = `image-${index + 1}`;
        const title = film.title || "";
        const festivals = (Array.isArray(film.festivals) ? film.festivals : [])
          .map(item => String(item || "").trim())
          .filter(Boolean);

        const details = [
          ["Year", film.year],
          ["Director", film.director],
          ["Festivals", festivals.join(", ")]
        ]
          .filter(([, value]) => String(value || "").trim())
          .map(([label, value]) => `<li><span>${label}</span> ${esc(String(value).trim())}</li>`)
          .join("");

        card.innerHTML = `
          <div class="film-image ${imageClass}">
            ${
              film.poster
                ? `<img ${imgAttrs(film.poster, "(max-width: 800px) 92vw, 600px")} alt="${esc(title ? `${title} film poster` : "Film poster")}" loading="lazy" decoding="async">`
                : ""
            }
            <span class="film-type">${esc(film.type || "FILM")}</span>
          </div>

          <div class="film-meta">
            <h3>${esc(title)}</h3>
            <p>${esc(film.synopsis || "")}</p>
            ${details ? `<ul class="film-details">${details}</ul>` : ""}
            ${
              isWebUrl(film.trailer)
                ? `<a class="film-trailer" href="${esc(film.trailer.trim())}" target="_blank" rel="noopener">Watch trailer →</a>`
                : ""
            }
          </div>
        `;

        filmGrid.appendChild(card);
      });
    }

    // News
    const newsGrid = document.querySelector(".news-grid");

    if (newsGrid && news.length) {
      newsGrid.innerHTML = "";

      news.forEach(article => {
        const card = document.createElement("article");
        card.className = "news-card";

        card.innerHTML = `
          ${
            article.image
              ? `<img ${imgAttrs(article.image, "(max-width: 800px) 92vw, 400px")} alt="${esc(article.title || "News")}" loading="lazy" decoding="async">`
              : ""
          }
          <div class="news-meta">
            <p class="news-date">${esc(article.date || "")}</p>
            <h3>${
              isPageLink(article.link)
                ? `<a href="${esc(article.link.trim())}">${esc(article.title || "")}</a>`
                : esc(article.title || "")
            }</h3>
            <p>${esc(article.summary || "")}</p>
            ${
              isPageLink(article.link)
                ? `<a class="news-more" href="${esc(article.link.trim())}">Read the article →</a>`
                : ""
            }
          </div>
        `;

        newsGrid.appendChild(card);
      });
    }

    // Gallery
    const galleryGrid = document.querySelector(".gallery-grid");

    if (galleryGrid && gallery.length) {
      galleryGrid.innerHTML = "";

      gallery.forEach(item => {
        const card = document.createElement("figure");
        card.className = "gallery-item";

        card.innerHTML = `
          ${
            item.image
              ? `<img ${imgAttrs(item.image, "(max-width: 800px) 92vw, 400px")} alt="${esc(item.title || item.caption || "Gallery image")}" loading="lazy" decoding="async">`
              : ""
          }
          ${
            item.caption
              ? `<figcaption>${esc(item.caption)}</figcaption>`
              : ""
          }
        `;

        galleryGrid.appendChild(card);
      });
    }

    console.log("CMS content loaded successfully.");
  } catch (error) {
    console.error("Could not load CMS content:", error);
  }
}

loadCMSContent();
