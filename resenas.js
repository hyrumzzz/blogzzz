/* resenas.js - pestana de reseñas e imagenes en los textos.
   Se carga con una linea al final de index.html. Las reseñas son .txt dentro de la carpeta resenas/
   Imagenes en un texto (en su propio parrafo, el pie es opcional):
     @@link|pie@@   imagen pequeña a la izquierda
     @@>link|pie@@  imagen pequeña a la derecha
     El pie es opcional: @@link@@ o @@>link@@ sin nada mas. Tambien vale pegar solo el link
     (que termine en .jpg, .png, .webp o .gif) en su propio parrafo; con > delante va a la derecha.
   Se pueden poner varias, en cualquier parte. Si el link falla, en su lugar sale el texto "Aquí debería ir una imagen" (y el pie, si lo hay); nunca se ve el link.
   Al tocar una imagen se abre grande; se cierra tocando en cualquier lado, con la x o con Esc.
   Ventanas virus: al cerrar una se guarda en el navegador (clave "virus-cerrado") y ya no
   vuelven a salir, ni al recargar ni al volver a entrar a la pagina. */
(function () {
  const TAB = "resenas", CARPETA_R = "resenas", TITULO = "reseñas";
  const IMG_RE = /^@@([<>])?(https?:\/\/[^|\s@]+|[\w\-./]+\.(?:jpe?g|png|webp|gif))(?:\|([^@\n]*))?@@$/i;
  const src = u => u.replace(/^http:\/\//i, "https://");

  /* ---------- estilos ---------- */
  const st = document.createElement("style");
  st.textContent = `
.box{display:flow-root}
.img{float:left;display:block;width:34%;max-width:170px;margin:4px 14px 8px 0}
.img.der{float:right;margin:4px 0 8px 14px}
.img img{display:block;width:100%;height:auto;border:1px solid var(--fg);cursor:zoom-in}
.img .cap{display:block;color:var(--dim);font-size:13px;line-height:1.3;margin-top:4px}
.img .fail{display:block;border:1px dashed var(--dim);color:var(--dim);font-size:13px;line-height:1.3;padding:10px 6px;text-align:center}
.cart{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.cc{display:block;color:var(--fg)}
.cc:hover,.cc:focus{background:none;color:var(--fg)}
.cc img,.cc .ph{display:block;width:100%;height:auto;aspect-ratio:2/3;object-fit:cover;border:1px solid var(--fg)}
.cc:hover img,.cc:hover .ph,.cc:focus img,.cc:focus .ph{border-color:var(--red)}
.cc .t{display:block;font-weight:bold;font-size:12px;line-height:1.3;margin-top:6px}
.cc .stars{display:block;font-size:12px;letter-spacing:1px;margin-top:2px}
.stars{color:var(--red);letter-spacing:2px;white-space:nowrap}
.stars i{font-style:normal;color:var(--dim)}
.lb{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:12px;cursor:zoom-out}
.lb[hidden]{display:none}
.lb-w{max-width:96vw;background:#000;border:2px solid var(--red);box-shadow:0 0 14px rgba(255,26,26,.6),6px 6px 0 rgba(255,26,26,.35)}
.lb-w img{display:block;max-width:calc(96vw - 4px);max-height:78vh;width:auto;height:auto;margin:0 auto}
.lb-cap{display:block;padding:6px 10px;color:var(--dim);font-size:13px;line-height:1.3}
.lb-cap:empty{display:none}`;
  document.head.appendChild(st);

  /* ---------- imagen dentro de un texto: @@link|pie@@ (izquierda) o @@>link|pie@@ (derecha), en su propio parrafo ---------- */
  const IMG_SUELTA = /^([<>])?(https?:\/\/\S+\.(?:jpe?g|png|webp|gif)(?:\?\S*)?)$/i;
  const FALLA = "Aquí debería ir una imagen";
  const figura = (u, pie, der) => `<span class="img${der ? " der" : ""}"><img src="${esc(src(u))}" loading="lazy" alt="" onerror="this.outerHTML='<span class=&quot;fail&quot;>${FALLA}</span>'">${pie ? `<span class="cap">${esc(pie)}</span>` : ""}</span>`;
  // marca de imagen en cualquier parte del parrafo (aunque no este sola): nunca se muestra el link en crudo
  const IMG_EN_TEXTO = /@@([<>])?([^|@\n]+?)(?:\|([^@\n]*))?@{1,2}/g;   // acepta tambien un solo @ al cerrar
  const limpio = u => u.replace(/[\u200b-\u200d\ufeff]/g, "").trim();
  const figuraSegura = (m, lado, u, pie) => /^(?:https?:\/\/\S+|[\w\-./]+\.(?:jpe?g|png|webp|gif))$/i.test(limpio(u))
    ? figura(limpio(u), pie, lado === ">")
    : `<span class="img${lado === ">" ? " der" : ""}"><span class="fail">${FALLA}</span>${pie ? `<span class="cap">${esc(pie)}</span>` : ""}</span>`;
  const fx0 = window.fx;
  window.fx = s => {
    s = String(s);
    const m = s.trim().match(IMG_RE);
    if (m) return figura(m[2], m[3], m[1] === ">");
    const b = s.trim().match(IMG_SUELTA);   // solo el link, sin @@ ni pie
    if (b) return figura(b[2], "", b[1] === ">");
    let out = "", last = 0;
    for (const k of s.matchAll(IMG_EN_TEXTO)) {
      out += fx0(s.slice(last, k.index)) + figuraSegura(k[0], k[1], k[2], k[3]);
      last = k.index + k[0].length;
    }
    return last ? out + fx0(s.slice(last)) : fx0(s);
  };

  /* ---------- imagen grande (se abre al tocar una imagen de un texto) ---------- */
  const lb = document.createElement("div");
  lb.className = "lb";
  lb.hidden = true;
  lb.innerHTML = '<div class="lb-w"><div class="v-bar"><span>IMAGEN</span><button type="button" class="v-x" aria-label="cerrar">x</button></div><img alt=""><span class="lb-cap"></span></div>';
  document.body.appendChild(lb);
  const lbImg = lb.querySelector("img"), lbCap = lb.querySelector(".lb-cap");
  const abrirImg = im => {
    const cap = im.parentNode.querySelector(".cap");
    lbImg.src = im.currentSrc || im.src;
    lbCap.textContent = cap ? cap.textContent : "";
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  };
  const cerrarImg = () => {
    if (lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.style.overflow = "";
  };
  document.addEventListener("click", e => {
    if (!lb.hidden) { cerrarImg(); return; }
    const im = e.target.closest(".img img");
    if (im) abrirImg(im);
  });
  addEventListener("keydown", e => { if (e.key === "Escape") cerrarImg(); });
  addEventListener("hashchange", cerrarImg);

  /* ---------- ventanas virus: si cierras una, no vuelven a salir (se guarda en el navegador) ---------- */
  const VIRUS_KEY = "virus-cerrado";
  try {
    if (localStorage.getItem(VIRUS_KEY) === "1") {
      silencio = true;
      ventanasEl.forEach(it => { it.cerrada = true; it.el.style.display = "none"; });
    }
  } catch (e) {}
  document.addEventListener("click", e => {
    if (e.target.closest(".virus button")) { try { localStorage.setItem(VIRUS_KEY, "1"); } catch (err) {} }
  }, true);

  /* ---------- utilidades ---------- */
  const est = n => { n = Math.max(0, Math.min(5, n)); const f = Math.floor(n), h = n % 1 >= .5; return "★".repeat(f) + (h ? "½" : "") + "<i>" + "☆".repeat(5 - f - (h ? 1 : 0)) + "</i>"; };
  const sinfx = s => s.replace(FX_RE, (m, a, b, c, d, e, f) => a ?? b ?? c ?? d ?? f);

  /* ---------- lectura de la carpeta resenas/ ---------- */
  async function leerLista() {
    const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${CARPETA_R}`);
    if (r.status === 404) return [];
    if (!r.ok) throw new Error(r.status);
    const files = await r.json();
    return files.filter(f => f.type === "file" && /\.txt$/i.test(f.name)).map(f => {
      const base = f.name.replace(/\.txt$/i, "");
      const m = base.match(/^(\d{4}-\d{2}-\d{2}(?:-\d{1,2})?)\s+(.+)$/);
      return { name: f.name, id: "r-" + slug(base), orden: m ? m[1] : "", titulo: m ? m[2] : base };
    }).sort((a, b) => b.orden.localeCompare(a.orden) || a.titulo.localeCompare(b.titulo));
  }
  let LISTA = null;
  const cargar = () => LISTA || (LISTA = leerLista().catch(e => { LISTA = null; throw e; }));

  /* Formato de cada .txt:  linea 1 = estrellas (ej. 4.5), linea 2 = link de la imagen o nombre de un archivo del repo (opcional), el resto = texto */
  function datos(x) {
    return x.d || (x.d = fetch(`${CARPETA_R}/${encodeURIComponent(x.name)}?v=${Date.now()}`, { cache: "no-store" })
      .then(r => { if (!r.ok) throw 0; return r.text(); })
      .then(t => {
        const l = t.replace(/\r/g, "").trim().split("\n");
        let r = null, img = "";
        if (l.length && /^\d(?:[.,][05])?$/.test(l[0].trim())) r = parseFloat(l.shift().replace(",", "."));
        if (l.length && /^(?:https?:\/\/\S+|[\w\-./]+\.(?:jpe?g|png|webp|gif))$/i.test(l[0].trim())) img = l.shift().trim();
        return { r, img, texto: l.join("\n").trim().split(/\n\s*\n/).filter(Boolean) };
      })
      .catch(() => ({ falla: true, texto: [] })));
  }

  /* ---------- vistas ---------- */
  async function vistaLista(h) {
    app.innerHTML = "<p class='dim'>cargando...</p>";
    try {
      const l = await cargar();
      const d = await Promise.all(l.map(datos));
      if (actual() !== h) return;
      const celdas = l.map((x, i) => {
        const t = d[i];
        const portada = t.img ? `<img src="${esc(src(t.img))}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;ph&quot;></span>'">` : `<span class="ph"></span>`;
        return `<a class="cc" href="#${x.id}">${portada}<span class="t">${esc(x.titulo)}</span>${t.r != null ? `<span class="stars">${est(t.r)}</span>` : ""}</a>`;
      }).join("");
      app.innerHTML = `<h2>&gt; ${TITULO}</h2>` + (celdas ? `<div class="cart">${celdas}</div>` : "<p class='dim'>No hay reseñas todavía.</p>");
    } catch (e) {
      if (actual() === h) app.innerHTML = "<div class='box'>No se pudieron cargar las reseñas.</div>";
    }
  }

  async function vistaResena(h) {
    app.innerHTML = "<p class='dim'>cargando...</p>";
    try {
      const x = (await cargar()).find(y => y.id === h);
      if (!x) { location.hash = TAB; return; }
      const t = await datos(x);
      if (actual() !== h) return;
      if (t.falla) { app.innerHTML = `<div class='box'>Esta reseña aún se está publicando. Intenta de nuevo en un minuto.</div><a href="#${TAB}">&lt;-- volver</a>`; return; }
      app.innerHTML = `<div class="row"><h2>&gt; ${esc(x.titulo)}</h2>${t.r != null ? `<span class="f stars">${est(t.r)}</span>` : ""}</div><div class="box body">${t.img ? figura(t.img, "", true) : ""}${parrafos(t.texto)}</div><a href="#${TAB}">&lt;-- volver</a>`;
    } catch (e) {
      if (actual() === h) app.innerHTML = "<div class='box'>No se pudo cargar la reseña.</div>";
    }
  }

  /* ---------- enganche con la pagina ---------- */
  function ruta() {
    const h = actual();
    if (h === TAB) vistaLista(h);
    else if (h.startsWith("r-")) vistaResena(h);
  }
  addEventListener("hashchange", ruta);
  const render0 = window.render;
  window.render = async function () { await render0(); ruta(); };

  const nav = document.querySelector("nav");
  if (nav) {
    const a = document.createElement("a");
    a.href = "#" + TAB;
    a.textContent = `[ ${TITULO.toLowerCase()} ]`;
    nav.insertBefore(a, nav.querySelector('a[href="#acerca"]'));
  }
})();
