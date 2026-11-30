const storageKey = "silhouette-blog-posts-v1";
const allowedTags = new Set([
  "P", "H2", "H3", "STRONG", "B", "EM", "I", "UL", "OL", "LI", "A",
  "BLOCKQUOTE", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "BR",
]);

// These three legacy publications were withdrawn from the public blog.
// Filter saved copies too: earlier visits seeded them into localStorage.
const withdrawnIds = new Set([
  "silhouette-ligereza",
  "silhouette-atelier",
  "silhouette-pedido",
]);
const withdrawnSlugs = new Set([
  "ligereza-y-precision-en-la-seleccion-silhouette",
  "atelier-next-como-construir-una-propuesta-diferenciada",
  "preparar-un-pedido-profesional-silhouette",
]);

function isAvailable(post) {
  return post && !withdrawnIds.has(post.id) && !withdrawnSlugs.has(post.slug);
}

function sanitizeHtml(value) {
  const root = new DOMParser().parseFromString(`<div>${value || ""}</div>`, "text/html").body.firstElementChild;
  Array.from(root.querySelectorAll("*")).forEach((element) => {
    if (!allowedTags.has(element.tagName)) {
      element.replaceWith(...Array.from(element.childNodes));
      return;
    }
    Array.from(element.attributes).forEach((attribute) => {
      if (element.tagName !== "A" || attribute.name !== "href" || !/^(https?:|mailto:)/i.test(attribute.value)) {
        element.removeAttribute(attribute.name);
      }
    });
    if (element.tagName === "A") {
      element.setAttribute("target", "_blank");
      element.setAttribute("rel", "noopener noreferrer");
    }
  });
  return root.innerHTML;
}

function slugify(value) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
}

function readPosts() {
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(storageKey) || "null");
  } catch {
    localStorage.removeItem(storageKey);
  }
  if (!Array.isArray(stored)) {
    stored = [];
    localStorage.setItem(storageKey, JSON.stringify(stored));
  }
  const preview = window.__silhouetteLocalPreview;
  const published = Array.isArray(window.__silhouettePublishedPosts) ? window.__silhouettePublishedPosts : [];
  const canonical = [...(preview ? [preview] : []), ...published].filter(isAvailable);
  return [...canonical, ...stored.filter((post) => isAvailable(post) && !canonical.some((entry) => entry.id === post.id))];
}

function writePosts(posts) {
  localStorage.setItem(storageKey, JSON.stringify(posts.filter(isAvailable)));
  window.dispatchEvent(new CustomEvent("silhouette:blogchange"));
}

function publishedPosts() {
  return readPosts().filter((post) => post.status === "published")
    .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime());
}

export { slugify as a, publishedPosts as p, readPosts as r, sanitizeHtml as s, writePosts as w };
