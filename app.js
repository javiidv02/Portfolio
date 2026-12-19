(function () {
  const c = window.CONTENIDO;
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, ...hijos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v;
      else n.setAttribute(k, v);
    }
    hijos.flat().forEach((h) => h != null && h !== "" && n.append(h));
    return n;
  };
  const githubValido = (url) => url && !url.includes("TU-USUARIO") && !url.includes("nombre-del-repo");

  // Cabecera
  $("nombre").textContent = c.nombre;
  $("rol").textContent = `${c.rol}, entre ${c.lugar}`;
  $("presentacion").textContent = c.presentacion;

  const enlaces = [];
  if (c.enlaces.linkedin) enlaces.push(["LinkedIn", c.enlaces.linkedin]);
  if (githubValido(c.enlaces.github)) enlaces.push(["GitHub", c.enlaces.github]);
  if (c.enlaces.email) enlaces.push(["Escríbeme", "mailto:" + c.enlaces.email]);
  enlaces.forEach(([txt, href]) =>
    $("enlaces").append(el("a", { href, rel: "noopener", target: href.startsWith("mailto") ? "_self" : "_blank" }, txt))
  );
  enlaces.forEach(([txt, href], i) => {
    if (i) $("pie-enlaces").append(" ");
    $("pie-enlaces").append(el("a", { href, rel: "noopener" }, txt));
  });

  // Sobre mí
  c.sobreMi.forEach((p) => $("sobre").append(el("p", {}, p)));

  // Proyectos
  const visibles = c.proyectos.filter((p) => !p.borrador);
  if (!visibles.length) {
    $("proyectos").replaceWith(el("p", { class: "vacio" }, "Pronto habrá por aquí el primer proyecto."));
  }
  visibles.forEach((p) => {
    const detalle = el(
      "details",
      {},
      el("summary", {}, "Leer la historia"),
      el("div", { class: "historia" },
        p.historia.map((t) => el("p", {}, t)),
        p.aprendi ? el("p", { class: "aprendi" }, el("strong", {}, "Lo que me llevé: "), p.aprendi) : null
      )
    );
    const pie = el("div", { class: "proyecto-pie" },
      el("ul", { class: "etiquetas", "aria-label": "Herramientas y temas" }, (p.etiquetas || []).map((t) => el("li", {}, t))),
      githubValido(p.github) ? el("a", { href: p.github, target: "_blank", rel: "noopener" }, "Ver el código en GitHub") : null
    );
    $("proyectos").append(
      el("li", { class: "proyecto" },
        el("h3", {}, p.titulo),
        el("p", { class: "pregunta" }, p.pregunta),
        detalle,
        pie
      )
    );
  });

  // Trayectoria
  c.trayectoria.forEach((t) =>
    $("trayectoria").append(
      el("li", {},
        t.cuando ? el("span", { class: "cuando" }, t.cuando) : null,
        el("span", { class: "que" }, t.que),
        el("span", { class: "donde" }, t.donde),
        t.detalle ? el("p", {}, t.detalle) : null
      )
    )
  );
  c.certificaciones.forEach((x) => $("certificaciones").append(el("li", {}, x)));

  // Intereses
  c.intereses.forEach((i) => {
    $("intereses").append(el("dt", {}, i.tema), el("dd", {}, i.texto));
  });
  const h = c.herramientas;
  $("herramientas").textContent = h.length > 1 ? h.slice(0, -1).join(", ") + " y " + h.at(-1) : h[0] || "";
})();
