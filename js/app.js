/* MiRaíz · Aplicación web (MVP)
   Pantallas, navegación por rutas (#) y eventos. Los datos llegan de js/api.js. */
(() => {
  "use strict";
  const { ic, arte } = window.Ilus;
  const D = window.Datos;
  const Api = window.Api;
  const { esc, fmt } = D;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------------- Estado de la interfaz ---------------- */
  const E = {
    yo: null, cat: "Todas", dep: "", busqueda: "",
    intereses: new Map(),   // producto_id → celular del agricultor
    borrador: null, editando: null, confirmarBorrado: null,
    volverA: null, avisoLogin: "", noLeidos: 0, menu: false,
  };
  const SOLO = { intereses: "comprador", publicar: "agricultor", "mis-productos": "agricultor", panel: "agricultor" };
  const TITULOS = { login: "Ingresar", registro: "Crear cuenta", inicio: "Productos del campo", producto: "Producto", intereses: "Mis intereses", publicar: "Publicar producto", "mis-productos": "Mis productos", panel: "Avisos" };

  /* ---------------- Utilidades ---------------- */
  let tToast;
  function toast(msg, icono = "check") {
    const r = $("#avisos-vivos");
    r.innerHTML = `<div class="toast" role="status">${ic(icono)}<span>${msg}</span></div>`;
    clearTimeout(tToast);
    tToast = setTimeout(() => (r.innerHTML = ""), 4200);
  }
  const ir = (r) => { if (location.hash.slice(1) === r) render(); else location.hash = r; };
  const unidadTxt = (p, largo) => (p.unidad === "kg" ? (largo ? "por kilogramo" : "/ kg") : (largo ? "por unidad" : "/ unidad"));
  const ratio = (p) => [1.0, 1.15, 1.3, 0.95, 1.2, 1.1][p.id % 6];
  const lugar = (p) => `${esc(p.municipio)}${p.departamento ? ", " + esc(p.departamento) : ""}`;
  const esMio = (p) => E.yo && p.agricultor_id === E.yo.id;
  // Enlace para que el agricultor comparta su producto en grupos de WhatsApp
  const enlaceProducto = (p) => `${location.origin}${location.pathname}#producto-${p.id}`;
  const compartirLink = (p) => `https://wa.me/?text=${encodeURIComponent(`${p.nombre}${p.estado === "venta" && p.precio ? ` a ${fmt(p.precio)} ${p.unidad === "kg" ? "el kilo" : "la unidad"}` : ""}. Lo cultivo en ${p.municipio}. Míralo en MiRaíz: ${enlaceProducto(p)}`)}`;
  const waLink = (cel, p) => `https://wa.me/57${D.soloCel(cel)}?text=${encodeURIComponent(`Hola ${D.corto(p.agricultor.nombre)}, vi su ${p.nombre} en MiRaíz y me interesa.`)}`;

  function foto(p, r) {
    if (p.foto_url) return `<img class="arte" src="${esc(p.foto_url)}" alt="Foto de ${esc(p.nombre)}" loading="lazy" decoding="async" style="width:100%;height:auto;display:block">`;
    return arte(p.arte || D.artePorNombre(p.nombre) || D.ARTE_POR_CAT[p.categoria], r, "Ilustración de " + p.nombre);
  }
  function logo(href = "#inicio") {
    return `<a class="logo" href="${href}" aria-label="MiRaíz, ir al inicio"><span class="logo-marca">${ic("hoja")}</span><span>Mi<b>Raíz</b></span></a>`;
  }
  function campo({ id, label, tipo = "text", valor = "", ayuda = "", error = "", attrs = "", ojo = false }) {
    const desc = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ");
    const input = `<input class="entrada" id="${id}" name="${id}" type="${tipo}" value="${esc(valor)}" ${desc ? `aria-describedby="${desc}"` : ""} ${attrs}>`;
    return `<div class="campo" data-campo="${id}"><label for="${id}">${label}</label>
      ${ojo ? `<div class="con-icono">${input}<button type="button" class="btn-icono" data-ver="${id}" aria-label="Mostrar contraseña">${ic("ojo")}</button></div>` : input}
      ${ayuda ? `<span class="ayuda" id="${id}-ayuda">${ayuda}</span>` : ""}
      ${error ? `<span class="msj-error" id="${id}-error">${ic("alerta", "ico peq")}${error}</span>` : ""}</div>`;
  }
  const opciones = (lista, sel, vacio) => (vacio ? `<option value="">${vacio}</option>` : "") + lista.map((x) => `<option ${x === sel ? "selected" : ""}>${esc(x)}</option>`).join("");
  function validar(form, reglas) {
    let primero = null;
    Object.entries(reglas).forEach(([id, ok]) => {
      const c = form.querySelector(`[data-campo="${id}"]`);
      const raw = form.elements[id];
      const el = raw && !(raw instanceof RadioNodeList) ? raw : null;
      const valido = ok(el ? el.value.trim() : "");
      c.classList.toggle("con-error", !valido);
      if (el) el.setAttribute("aria-invalid", String(!valido));
      if (!valido && !primero) primero = el || c.querySelector("input, select, textarea");
    });
    if (primero) primero.focus();
    return !primero;
  }
  function ocupado(btn, texto) {
    if (!btn) return () => {};
    const antes = btn.innerHTML; btn.disabled = true; btn.innerHTML = texto;
    return () => { btn.disabled = false; btn.innerHTML = antes; };
  }
  const errorHTML = (e) => `<div class="vacio" role="alert">${ic("alerta")}<h2>No pudimos cargar esta información</h2><p class="sub">${esc(e.message)}</p><button class="btn btn-secundario" data-accion="reintentar">Intentar de nuevo</button></div>`;

  /* ---------------- Marco: encabezado y navegación ---------------- */
  function enlacesNav(ruta) {
    const rol = E.yo ? E.yo.rol : null;
    const items = rol === "agricultor"
      ? [["inicio", "Inicio", "inicio"], ["mis-productos", "Mis productos", "lista"], ["publicar", "Publicar", "mas"], ["panel", "Avisos", "campana"]]
      : rol === "comprador" ? [["inicio", "Inicio", "inicio"], ["intereses", "Mis intereses", "corazon"]]
        : [["inicio", "Inicio", "inicio"], ["login", "Ingresar", "usuario"]];
    const act = (k) => (ruta === k || (ruta === "producto" && k === "inicio") ? ' aria-current="page"' : "");
    const punto = (k) => (k === "panel" && E.noLeidos ? `<span class="punto punto-nav" aria-hidden="true">${E.noLeidos}</span>` : "");
    const sr = (k) => (k === "panel" && E.noLeidos ? `<span class="sr-only">: ${E.noLeidos} sin leer</span>` : "");
    return {
      sup: items.filter(([k]) => k !== "login").map(([k, t]) => `<a href="#${k}"${act(k)}>${t}${sr(k)}</a>`).join(""),
      inf: items.map(([k, t, i]) => k === "publicar"
        ? `<a href="#${k}" class="nav-publicar"${act(k)}><span class="burbuja">${ic(i)}</span>${t}</a>`
        : `<a href="#${k}"${act(k)}><span style="position:relative;display:inline-flex">${ic(i)}${punto(k)}</span>${t}${sr(k)}</a>`).join(""),
    };
  }
  function cabecera(ruta) {
    const n = enlacesNav(ruta), yo = E.yo;
    const letra = `<button class="btn-icono btn-letra" data-accion="letra" aria-pressed="${document.documentElement.classList.contains("letra-grande")}" aria-label="Letra más grande" title="Letra más grande">A<span>A</span></button>`;
    const acciones = !yo
      ? `${letra}<a class="btn btn-secundario btn-peq" href="#login">Ingresar</a>`
      : `${yo.rol === "agricultor" ? `<a class="btn-avisos" href="#panel" aria-label="Avisos: ${E.noLeidos} sin leer"><span style="position:relative;display:inline-flex">${ic("campana")}${E.noLeidos ? `<span class="punto punto-nav" aria-hidden="true">${E.noLeidos}</span>` : ""}</span><span>Avisos</span></a>` : ""}
         ${letra}<button class="btn-icono" id="btn-cuenta" aria-haspopup="true" aria-expanded="false" aria-label="Mi cuenta"><span class="avatar">${esc(D.iniciales(yo.nombre))}</span></button>`;
    return `<div class="cabecera-in">${logo()}<nav class="nav-sup" aria-label="Principal">${n.sup}</nav><div class="cab-acciones">${acciones}</div></div>`;
  }
  function pintarMarco(ruta) {
    const raiz = $("#raiz");
    if (!raiz.querySelector("#contenido.app")) {
      raiz.innerHTML = `<header class="cabecera" id="cab"></header><main id="contenido" class="app" tabindex="-1"></main><nav class="nav-inf" id="nav-inf" aria-label="Navegación inferior"></nav>`;
    }
    $("#cab").innerHTML = cabecera(ruta);
    $("#nav-inf").innerHTML = enlacesNav(ruta).inf;
  }
  function refrescarMarco() {
    const r = rutaActual().ruta;
    if ($("#cab")) { $("#cab").innerHTML = cabecera(r); $("#nav-inf").innerHTML = enlacesNav(r).inf; }
  }

  /* ---------------- Autenticación ---------------- */
  const ultimoCelular = () => { try { const c = localStorage.getItem("miraiz-celular"); return c ? D.celularBonito(c) : ""; } catch (e) { return ""; } };
  const recordarCelular = (c) => { try { localStorage.setItem("miraiz-celular", D.soloCel(c)); } catch (e) { /* nada */ } };
  function pLogin() {
    const demo = Api.modo === "demo";
    return `<div class="auth"><form class="auth-caja" id="f-login" novalidate>
      <a class="volver" href="#inicio">${ic("atras")}Ver productos sin ingresar</a>
      <div class="auth-intro">${logo()}<h1>Ingresa a tu cuenta</h1><p class="sub">Compra y vende productos del campo, sin intermediarios.</p></div>
      ${E.avisoLogin ? `<div class="aviso-inline" role="alert">${ic("info")}<span>${E.avisoLogin}</span></div>` : ""}
      ${campo({ id: "usuario", label: "Número de celular", tipo: "tel", valor: ultimoCelular(), ayuda: ultimoCelular() ? "Recordamos tu número en este celular. Solo escribe tu contraseña." : "El mismo con el que creaste tu cuenta.", error: "Escribe tu celular de 10 dígitos. Ej.: 310 456 7821", attrs: 'inputmode="tel" autocomplete="username" placeholder="Ej.: 310 456 7821" required' })}
      ${campo({ id: "clave", label: "Contraseña", tipo: "password", error: "Escribe tu contraseña.", attrs: 'autocomplete="current-password" required', ojo: true })}
      <div class="msj-form" id="login-error" role="alert" hidden></div>
      <button class="btn btn-primario btn-ancho" type="submit">Ingresar</button>
      <div class="separador">¿Aún no tienes cuenta?</div>
      <a class="btn btn-secundario btn-ancho" href="#registro">Crear una cuenta</a>
      ${demo ? `<p class="sub">Cuentas de prueba: <strong>310 456 7821</strong> (agricultor) o <strong>300 123 4567</strong> (compradora). Contraseña: <strong>cosecha2026</strong>.</p>` : ""}
    </form></div>`;
  }
  function pRegistro() {
    return `<div class="auth"><form class="auth-caja" id="f-registro" novalidate>
      <a class="volver" href="#login">${ic("atras")}Ya tengo cuenta</a>
      <div class="auth-intro">${logo()}<h1>Crea tu cuenta</h1><p class="sub">Toma menos de un minuto. Primero cuéntanos qué quieres hacer.</p></div>
      <fieldset class="campo" data-campo="rol" style="border:0;padding:0;margin:0"><legend class="etiqueta" style="margin-bottom:6px">Quiero…</legend>
        <div class="rol">
          <input type="radio" name="rol" id="rol-agri" value="agricultor"><label for="rol-agri">${ic("hoja")}<strong>Vender</strong><span>Soy agricultor y quiero mostrar mi cosecha</span></label>
          <input type="radio" name="rol" id="rol-comp" value="comprador" checked><label for="rol-comp">${ic("canasta")}<strong>Comprar</strong><span>Busco productos frescos directo del campo</span></label>
        </div></fieldset>
      ${campo({ id: "nombre", label: "Nombre completo", error: "Escribe tu nombre.", attrs: 'autocomplete="name" required' })}
      ${campo({ id: "celular", label: "Número de celular", tipo: "tel", ayuda: "Con él ingresarás. Puedes escribirlo con espacios o con +57. Si vendes, los compradores interesados verán este número.", error: "Revisa el número: debe tener 10 dígitos y empezar por 3. Ej.: 310 456 7821", attrs: 'inputmode="tel" autocomplete="tel" placeholder="Ej.: 310 456 7821" required' })}
      <div class="campo" data-campo="departamento"><label for="departamento">Departamento</label>
        <select class="entrada" id="departamento" name="departamento" required aria-describedby="departamento-error">${opciones(D.DEPARTAMENTOS, "", "Selecciona tu departamento")}</select>
        <span class="msj-error" id="departamento-error">${ic("alerta", "ico peq")}Selecciona un departamento.</span></div>
      ${campo({ id: "municipio", label: "Municipio", error: "Escribe tu municipio.", attrs: 'autocomplete="address-level2" placeholder="Ej.: Fusagasugá" required' })}
      ${campo({ id: "clave2", label: "Crea una contraseña", tipo: "password", ayuda: "Mínimo 8 caracteres.", error: "La contraseña debe tener al menos 8 caracteres.", attrs: 'autocomplete="new-password" required', ojo: true })}
      <div class="campo" data-campo="terminos"><label class="fila" style="font-weight:400;gap:10px;align-items:flex-start;flex-wrap:nowrap"><input type="checkbox" id="terminos" name="terminos" style="width:22px;height:22px;margin-top:2px;flex:none">
        <span>Acepto los términos de uso y el tratamiento de mis datos personales (Ley 1581 de 2012).</span></label>
        <span class="msj-error">${ic("alerta", "ico peq")}Debes aceptar los términos para continuar.</span></div>
      <div class="msj-form" id="registro-error" role="alert" hidden></div>
      <button class="btn btn-primario btn-ancho" type="submit">Crear cuenta</button>
    </form></div>`;
  }

  /* ---------------- Galería (panel principal) ---------------- */
  function tarjeta(p) {
    return `<a class="tarjeta" href="#producto-${p.id}">${foto(p, ratio(p))}<div class="tarjeta-cuerpo">
      ${p.estado === "exhibicion" ? `<span><span class="insignia ins-exhibicion">Solo exhibición</span></span>` : (Date.now() - new Date(p.creado_en)) < 86400e3 ? `<span><span class="insignia ins-nuevo">Nuevo hoy</span></span>` : ""}
      <h3>${esc(p.nombre)}</h3>
      ${p.estado === "venta" ? (p.precio ? `<p class="precio">${fmt(p.precio)} <small>${unidadTxt(p)}</small></p>` : `<p class="sub">Precio por definir</p>`) : ""}
      <p class="lugar">${ic("lugar", "ico peq")}${lugar(p)}${p.agricultor ? " · " + esc(D.corto(p.agricultor.nombre)) : ""}</p></div></a>`;
  }
  async function cargarGaleria() {
    const zona = $("#zona-galeria"); if (!zona) return;
    zona.setAttribute("aria-busy", "true");
    try {
      const l = await Api.listarProductos({ categoria: E.cat, departamento: E.dep, texto: E.busqueda });
      if (!$("#zona-galeria")) return;
      const filtro = E.cat !== "Todas" || E.dep || E.busqueda;
      const res = `<p class="resultado" id="resultado">${l.length} ${l.length === 1 ? "producto" : "productos"}${E.dep ? " en " + esc(E.dep) : ""}</p>`;
      zona.innerHTML = l.length ? res + `<div class="galeria">${l.map(tarjeta).join("")}</div>`
        : res + (filtro
          ? `<div class="vacio">${ic("canasta")}<h2>No encontramos ${E.cat === "Todas" ? "productos" : esc(E.cat.toLowerCase())}${E.dep ? " en " + esc(E.dep) : E.busqueda ? " con esa búsqueda" : ""}</h2><p class="sub">Prueba con otro departamento u otra categoría.</p><button class="btn btn-secundario" data-accion="limpiar">Quitar filtros</button></div>`
          : `<div class="vacio">${ic("hoja")}<h2>Aún no hay productos publicados</h2><p class="sub">¿Eres agricultor? Crea tu cuenta y publica el primero.</p><a class="btn btn-primario" href="#${E.yo ? "publicar" : "registro"}">Publicar un producto</a></div>`);
    } catch (e) { zona.innerHTML = errorHTML(e); }
    zona.removeAttribute("aria-busy");
  }
  async function avisoDestacado() {
    if (!E.yo || E.yo.rol !== "agricultor" || !E.noLeidos) return "";
    try {
      const a = (await Api.avisos()).find((x) => !x.leido); if (!a) return "";
      return `<a class="aviso-destacado" href="#panel">${ic("campana")}<span><strong>Tienes ${E.noLeidos} ${E.noLeidos === 1 ? "aviso nuevo" : "avisos nuevos"}.</strong> ${esc(a.quien.nombre)} ${a.tipo === "interes" ? "mostró interés en" : "comentó en"} ${esc(a.producto.nombre)}.</span><span class="ver">Ver avisos</span></a>`;
    } catch (e) { return ""; }
  }
  async function pInicio() {
    const yo = E.yo, agri = yo && yo.rol === "agricultor";
    const titulo = agri ? "Galería de productos" : yo ? `Hola, ${esc(D.corto(yo.nombre))}` : "Del campo a tu mesa";
    const sub = agri ? "Así ven los compradores tus publicaciones y las de otros agricultores." : "Productos frescos publicados por agricultores de toda Colombia. Contáctalos directamente, sin intermediarios.";
    return `<div class="pila">
      <div class="fila" style="justify-content:space-between;align-items:flex-end">
        <div class="pila" style="gap:4px"><h1>${titulo}</h1><p class="sub">${sub}</p></div>
        ${agri ? `<a class="btn btn-primario" href="#publicar" data-accion="nuevo">${ic("mas")}Publicar producto</a>` : !yo ? `<a class="btn btn-secundario" href="#registro">Vender mi cosecha</a>` : ""}
      </div>
      ${await avisoDestacado()}
      <div class="barra-busqueda" role="search">
        <div class="con-icono"><label for="busca" class="sr-only">Buscar productos</label><span class="lupa">${ic("buscar")}</span>
          <input class="entrada" id="busca" type="search" placeholder="Buscar: tomate, mora, Fusagasugá…" value="${esc(E.busqueda)}" autocomplete="off"></div>
        <label for="f-dep" class="sr-only">Filtrar por departamento</label>
        <select class="entrada" id="f-dep">${opciones(D.DEPARTAMENTOS, E.dep, "Todos los departamentos")}</select>
      </div>
      <div class="chips" role="group" aria-label="Filtrar por categoría">${["Todas"].concat(D.CATEGORIAS).map((c) => `<button class="chip" data-cat="${c}" aria-pressed="${E.cat === c}">${c}</button>`).join("")}</div>
      <div id="zona-galeria" aria-live="polite"><p class="resultado">Cargando productos…</p><div class="galeria esqueleto" aria-hidden="true">${"<div></div>".repeat(6)}</div></div></div>`;
  }

  /* ---------------- Detalle del producto ---------------- */
  function contacto(p, celular) {
    return `<div class="contacto" tabindex="-1" id="caja-contacto"><p class="fila" style="gap:6px;font-weight:700;color:var(--verde-900)">${ic("check")}Le avisamos a ${esc(D.corto(p.agricultor.nombre))} que te interesa este producto</p>
      <p>Llámalo o escríbele por WhatsApp para acordar cantidad, precio final y entrega:</p>
      <p class="telefono">${ic("telefono")} ${esc(D.celularBonito(celular))}</p>
      <div class="fila"><a class="btn btn-primario btn-peq" href="${waLink(celular, p)}" target="_blank" rel="noopener">${ic("mensaje")}Escribir por WhatsApp</a><button class="btn btn-secundario btn-peq" data-copiar="${esc(celular)}">${ic("copiar")}Copiar número</button></div>
      <p class="sub">El pago y la entrega se acuerdan directamente con el agricultor.</p></div>`;
  }
  function comentariosHTML(p) {
    const l = p.comentarios || [];
    return `<section class="pila" aria-labelledby="t-coment" style="margin-top:var(--e-6)">
      <h2 id="t-coment">Preguntas y comentarios (${l.length})</h2>
      ${l.length ? l.map((c) => { const ag = c.autor && c.autor.id === p.agricultor_id; return `<div class="comentario${ag ? " respuesta" : ""}"><span class="avatar" aria-hidden="true">${esc(D.iniciales(c.autor && c.autor.nombre))}</span>
        <div class="burbuja-c"><p><span class="quien">${esc(c.autor ? c.autor.nombre : "Usuario")}</span>${ag ? ` <span class="insignia ins-venta">Agricultor</span>` : ""} <span class="cuando">· ${D.hace(c.creado_en)}</span></p><p>${esc(c.texto)}</p></div></div>`; }).join("")
      : `<p class="sub">Nadie ha preguntado todavía. Sé la primera persona en comentar.</p>`}
      ${E.yo ? `<form id="f-coment" class="pila" style="gap:var(--e-2)" data-producto="${p.id}" novalidate>
        <div class="campo" data-campo="coment"><label for="coment">${esMio(p) ? "Responde a los compradores" : "Escribe una pregunta o comentario"}</label>
          <textarea class="entrada" id="coment" name="coment" maxlength="300" aria-describedby="coment-error" placeholder="${esMio(p) ? "Ej.: Sí, tengo disponibilidad para el sábado." : "Ej.: ¿Tiene disponibilidad para el sábado?"}"></textarea>
          <span class="msj-error" id="coment-error">${ic("alerta", "ico peq")}Escribe algo antes de publicar.</span></div>
        <div><button class="btn btn-secundario" type="submit">${ic("mensaje")}Publicar comentario</button></div>
      </form>` : `<p class="sub"><a href="#login" data-volver="producto-${p.id}">Ingresa</a> para preguntar o comentar.</p>`}</section>`;
  }
  async function pProducto(id) {
    const p = await Api.obtenerProducto(id);
    if (!p) return `<div class="vacio"><h1>No encontramos este producto</h1><p class="sub">Puede que el agricultor lo haya retirado.</p><a class="btn btn-primario" href="#inicio">Volver a la galería</a></div>`;
    if (!esMio(p)) Api.sumarVisita(p.id).catch(() => {});
    const a = p.agricultor || { nombre: "Agricultor" };
    let accion;
    if (esMio(p)) accion = `<div class="fila"><a class="btn btn-primario" href="${compartirLink(p)}" target="_blank" rel="noopener">${ic("compartir")}Compartir por WhatsApp</a><button class="btn btn-secundario" data-editar="${p.id}">${ic("editar")}Editar</button><span class="sub">${p.visitas} visitas</span></div>`;
    else if (p.estado === "exhibicion") accion = `<div class="aviso-inline">${ic("info")}<span>${esc(D.corto(a.nombre))} todavía no vende este producto. Puedes dejarle una pregunta en los comentarios.</span></div>`;
    else if (E.yo && E.yo.rol === "agricultor") accion = `<div class="aviso-inline">${ic("info")}<span>Estás viendo la publicación de otro agricultor.</span></div>`;
    else if (E.intereses.has(p.id)) accion = contacto(p, E.intereses.get(p.id));
    else accion = `<div class="pila" style="gap:var(--e-2)"><button class="btn btn-acento btn-ancho" data-interes="${p.id}">${ic("corazon")}Me interesa</button>
        <p class="sub">${E.yo ? `Te mostraremos el número de ${esc(D.corto(a.nombre))} y le avisaremos que te interesa.` : "Ingresa o crea tu cuenta gratis para ver el número del agricultor."}</p></div>`;
    return `<a class="volver" href="#inicio">${ic("atras")}Volver a la galería</a>
      <div class="detalle" style="margin-top:var(--e-3)">
        <div class="detalle-foto">${foto(p, 0.85)}</div>
        <div class="pila">
          <div class="fila" style="gap:var(--e-2)">${p.estado === "venta" ? `<span class="insignia ins-venta">${ic("check", "ico peq")}En venta</span>` : `<span class="insignia ins-exhibicion">Solo exhibición</span>`}<span class="insignia ins-info">${esc(p.categoria)}</span></div>
          <h1>${esc(p.nombre)}</h1>
          ${p.estado === "venta" && p.precio ? `<p class="precio-grande">${fmt(p.precio)} <small>${unidadTxt(p, true)}</small></p>` : ""}
          ${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ""}
          <p class="lugar">${ic("lugar", "ico peq")}${lugar(p)}${a.vereda ? " · " + esc(a.vereda) : ""} · Publicado: ${D.hace(p.creado_en).toLowerCase()}</p>
          <div class="productor"><span class="avatar" aria-hidden="true">${esc(D.iniciales(a.nombre))}</span><div><p><strong>${esc(a.nombre)}</strong></p><p class="sub">${a.bio ? esc(a.bio) : `Agricultor en ${esc(a.municipio || p.municipio)}`}</p></div></div>
          <div id="zona-accion">${accion}</div>
        </div></div>${comentariosHTML(p)}`;
  }

  /* ---------------- Comprador: mis intereses ---------------- */
  async function pIntereses() {
    const l = await Api.misIntereses();
    l.forEach((x) => E.intereses.set(x.producto.id, x.celular));
    return `<div class="pila"><h1>Mis intereses</h1><p class="sub">Productos en los que pulsaste “Me interesa”. Aquí tienes siempre el contacto del agricultor.</p>
      ${l.length ? `<div class="lista-gestion">${l.map(({ producto: p, celular }) => `<article class="item-gestion"><div class="mini">${foto(p, 1)}</div>
        <div class="info"><h3><a href="#producto-${p.id}" style="color:inherit">${esc(p.nombre)}</a></h3>${p.estado === "venta" && p.precio ? `<p class="precio">${fmt(p.precio)} <small>${unidadTxt(p)}</small></p>` : `<p><span class="insignia ins-exhibicion">Ya no está en venta</span></p>`}<p class="lugar">${ic("lugar", "ico peq")}${lugar(p)} · ${esc(p.agricultor.nombre)}</p></div>
        <div class="acciones"><span class="telefono" style="font-size:1.125rem">${ic("telefono", "ico peq")} ${esc(D.celularBonito(celular))}</span><button class="btn btn-texto btn-peq" data-copiar="${esc(celular)}">${ic("copiar")}Copiar</button><a class="btn btn-primario btn-peq" href="${waLink(celular, p)}" target="_blank" rel="noopener" style="margin-left:auto">${ic("mensaje")}WhatsApp</a></div></article>`).join("")}</div>`
      : `<div class="vacio">${ic("corazon")}<h2>Todavía no has marcado productos</h2><p class="sub">Cuando pulses “Me interesa” en un producto, lo verás aquí con el número del agricultor.</p><a class="btn btn-primario" href="#inicio">Explorar productos</a></div>`}</div>`;
  }

  /* ---------------- Agricultor: publicar / editar ---------------- */
  async function pPublicar() {
    if (!E.borrador) {
      if (E.editando) {
        const p = await Api.obtenerProducto(E.editando);
        if (!p || !esMio(p)) { E.editando = null; return `<div class="vacio"><h1>No puedes editar este producto</h1><a class="btn btn-primario" href="#mis-productos">Mis productos</a></div>`; }
        E.borrador = { nombre: p.nombre, categoria: p.categoria, precio: p.precio || "", unidad: p.unidad, estado: p.estado, departamento: p.departamento, municipio: p.municipio, descripcion: p.descripcion || "", arte: p.arte, foto_url: p.foto_url, fotoArchivo: null, previa: null };
      } else {
        E.borrador = { nombre: "", categoria: "", precio: "", unidad: "kg", estado: "venta", departamento: E.yo.departamento, municipio: E.yo.municipio, descripcion: "", arte: null, foto_url: null, fotoArchivo: null, previa: null };
      }
    }
    const b = E.borrador, ed = !!E.editando;
    const verFoto = b.previa || b.foto_url;
    const fotoHTML = verFoto ? `<img src="${esc(verFoto)}" alt="Foto seleccionada" style="width:100%;display:block">` : b.arte ? arte(b.arte, 0.7, "Ilustración seleccionada")
      : `${ic("camara")}<span>Toca para tomar o subir una foto</span><span class="sub" style="font-weight:400">Usa buena luz y muestra el producto de cerca. La reducimos para que cargue rápido.</span>`;
    return `<a class="volver" href="#mis-productos">${ic("atras")}Mis productos</a>
      <h1 style="margin-block:var(--e-2) var(--e-5)">${ed ? "Editar producto" : "Publicar un producto"}</h1>
      <div class="form-publicar"><form id="f-publicar" class="pila" novalidate>
        <div class="campo" data-campo="foto"><span class="etiqueta" id="foto-lbl">Foto del producto</span>
          <label class="subir${verFoto || b.arte ? " con-foto" : ""}" for="foto" aria-describedby="foto-error">${fotoHTML}</label>
          <input type="file" id="foto" name="foto" accept="image/*" class="sr-only" aria-labelledby="foto-lbl">
          <div class="fila"><label class="btn btn-secundario btn-peq" for="foto">${ic("camara")}${verFoto || b.arte ? "Cambiar foto" : "Tomar o subir foto"}</label><button type="button" class="btn btn-texto btn-peq" data-accion="foto-ejemplo">Usar ilustración</button></div>
          <span class="msj-error" id="foto-error">${ic("alerta", "ico peq")}Agrega una foto o una ilustración: los compradores eligen por lo que ven.</span></div>
        ${campo({ id: "p-nombre", label: "¿Qué vas a publicar?", valor: b.nombre, error: "Escribe el nombre del producto.", attrs: 'placeholder="Ej.: Tomate chonto orgánico" maxlength="80" required' })}
        <div class="campo" data-campo="p-cat"><label for="p-cat">Categoría</label>
          <select class="entrada" id="p-cat" name="p-cat" required aria-describedby="p-cat-error">${opciones(D.CATEGORIAS, b.categoria, "Elige una categoría")}</select>
          <span class="msj-error" id="p-cat-error">${ic("alerta", "ico peq")}Elige una categoría para que te encuentren en los filtros.</span></div>
        <fieldset class="campo" style="border:0;padding:0;margin:0"><legend class="etiqueta" style="margin-bottom:6px">¿Lo vas a vender ahora?</legend>
          <div class="segmentado"><input type="radio" name="p-estado" id="e-venta" value="venta" ${b.estado === "venta" ? "checked" : ""}><label for="e-venta">Sí, está en venta</label>
          <input type="radio" name="p-estado" id="e-exh" value="exhibicion" ${b.estado === "exhibicion" ? "checked" : ""}><label for="e-exh">Solo mostrarlo</label></div>
          <span class="ayuda">“Solo mostrarlo” sirve para anunciar una próxima cosecha. No se muestra precio ni el botón “Me interesa”.</span></fieldset>
        <div class="dos-col" ${b.estado === "exhibicion" ? "hidden" : ""} id="bloque-precio">
          ${campo({ id: "p-precio", label: "Precio en pesos", valor: D.miles(b.precio), ayuda: "Escríbelo como quieras: 3500 o 3.500.", error: "Escribe el precio en números. Ej.: 3.500", attrs: 'inputmode="numeric" placeholder="Ej.: 3.500"' })}
          <fieldset class="campo" style="border:0;padding:0;margin:0"><legend class="etiqueta" style="margin-bottom:6px">El precio es…</legend>
            <div class="segmentado"><input type="radio" name="p-unidad" id="u-kg" value="kg" ${b.unidad === "kg" ? "checked" : ""}><label for="u-kg">Por kilo</label>
            <input type="radio" name="p-unidad" id="u-un" value="unidad" ${b.unidad === "unidad" ? "checked" : ""}><label for="u-un">Por unidad</label></div></fieldset>
        </div>
        <div class="dos-col">
          <div class="campo" data-campo="p-dep"><label for="p-dep">Departamento</label><select class="entrada" id="p-dep" name="p-dep" aria-describedby="p-dep-error">${opciones(D.DEPARTAMENTOS, b.departamento, "Selecciona")}</select>
            <span class="msj-error" id="p-dep-error">${ic("alerta", "ico peq")}Selecciona el departamento.</span></div>
          ${campo({ id: "p-mun", label: "Municipio donde entregas", valor: b.municipio, error: "Escribe el municipio.", attrs: 'placeholder="Ej.: Fusagasugá"' })}
        </div>
        <div class="campo"><label for="p-desc">Descripción <span class="sub">(opcional)</span></label>
          <textarea class="entrada" id="p-desc" name="p-desc" maxlength="300" aria-describedby="p-desc-ayuda" placeholder="Cuéntales cómo lo cultivas, cuánto tienes disponible y cómo entregas.">${esc(b.descripcion)}</textarea>
          <span class="ayuda" id="p-desc-ayuda"><span id="contador">${b.descripcion.length}</span>/300 caracteres</span></div>
        <div class="barra-accion"><a class="btn btn-texto" href="#mis-productos" data-accion="cancelar">Cancelar</a><button class="btn btn-primario" type="submit">${ic("check")}${ed ? "Guardar cambios" : "Publicar"}</button></div>
      </form>
      <aside class="pila" aria-label="Vista previa"><p class="etiqueta">Así la verán los compradores</p><div id="vista-previa" style="max-width:280px">${previa()}</div></aside></div>`;
  }
  function previa() {
    const b = E.borrador;
    const p = { id: 0, nombre: b.nombre || "Nombre del producto", categoria: b.categoria || "Hortalizas", precio: Number(D.soloNum(b.precio)) || 0, unidad: b.unidad, estado: b.estado, municipio: b.municipio || "Tu municipio", departamento: b.departamento, arte: b.arte || "tomate", foto_url: b.previa || b.foto_url, creado_en: new Date().toISOString(), agricultor: E.yo };
    const html = tarjeta(p).replace('href="#producto-0"', 'href="#publicar" tabindex="-1" aria-hidden="true"');
    return b.previa || b.foto_url || b.arte ? html : html.replace("<svg", '<svg style="opacity:.35"');
  }
  function guardarBorrador() {
    const f = $("#f-publicar"); if (!f) return;
    const b = E.borrador;
    b.nombre = f.elements["p-nombre"].value; b.categoria = f.elements["p-cat"].value; b.precio = D.soloNum(f.elements["p-precio"].value);
    b.unidad = f.elements["p-unidad"].value; b.estado = f.elements["p-estado"].value; b.departamento = f.elements["p-dep"].value;
    b.municipio = f.elements["p-mun"].value; b.descripcion = f.elements["p-desc"].value;
  }

  /* ---------------- Agricultor: mis productos ---------------- */
  async function pMisProductos() {
    const l = await Api.misProductos();
    const venta = l.filter((p) => p.estado === "venta").length;
    return `<div class="pila"><div class="fila" style="justify-content:space-between"><div><h1>Mis productos</h1><p class="sub">${l.length} ${l.length === 1 ? "publicación" : "publicaciones"} · ${venta} en venta</p></div>
      <a class="btn btn-primario" href="#publicar" data-accion="nuevo">${ic("mas")}Publicar producto</a></div>
      ${await avisoDestacado()}
      ${l.length ? `<div class="lista-gestion">${l.map((p) => `<article class="item-gestion" aria-labelledby="g-${p.id}"><div class="mini">${foto(p, 1)}</div>
        <div class="info"><h3 id="g-${p.id}"><a href="#producto-${p.id}" style="color:inherit">${esc(p.nombre)}</a></h3>
          <p>${p.estado === "venta" ? `<span class="precio">${fmt(p.precio)} <small>${unidadTxt(p)}</small></span>` : `<span class="insignia ins-exhibicion">Solo exhibición</span>`}</p>
          <p class="sub">${p.interesados} interesados · ${p.num_comentarios} comentarios · ${p.visitas} visitas</p></div>
        <div class="acciones"><label class="interruptor"><input type="checkbox" data-estado="${p.id}" data-precio="${p.precio || ""}" ${p.estado === "venta" ? "checked" : ""}>En venta</label>
          <a class="btn btn-texto btn-peq" style="margin-left:auto" href="${compartirLink(p)}" target="_blank" rel="noopener" aria-label="Compartir ${esc(p.nombre)} por WhatsApp" title="Compartir por WhatsApp">${ic("compartir")}<span class="solo-ancho">Compartir</span></a>
          <button class="btn btn-secundario btn-peq" data-editar="${p.id}">${ic("editar")}Editar</button>
          <button class="btn btn-texto btn-peq" style="color:var(--error)" data-borrar="${p.id}" aria-label="Eliminar ${esc(p.nombre)}">${ic("borrar")}</button></div>
        ${E.confirmarBorrado === p.id ? `<div class="confirmar" role="alertdialog" aria-label="Confirmar eliminación"><p>¿Eliminar “${esc(p.nombre)}”? Los compradores ya no lo verán.</p>
          <button class="btn btn-peligro btn-peq" data-si-borrar="${p.id}">Sí, eliminar</button><button class="btn btn-texto btn-peq" data-accion="no-borrar">Cancelar</button></div>` : ""}
        </article>`).join("")}</div>`
      : `<div class="vacio">${ic("hoja")}<h2>Aún no has publicado productos</h2><p class="sub">Publica tu primera cosecha: solo necesitas una foto y el precio.</p><a class="btn btn-primario" href="#publicar" data-accion="nuevo">Publicar producto</a></div>`}</div>`;
  }

  /* ---------------- Agricultor: avisos y resumen ---------------- */
  function itemAviso(a) {
    return `<div class="feed-item${a.leido ? "" : " nuevo"}"><span class="tipo ${a.tipo === "interes" ? "interes" : "coment"}">${ic(a.tipo === "interes" ? "corazon" : "mensaje", "ico peq")}</span>
      <div class="txt"><p>${a.tipo === "interes" ? `<strong>${esc(a.quien.nombre)}</strong> mostró interés en <a href="#producto-${a.producto.id}">${esc(a.producto.nombre)}</a>` : `<strong>${esc(a.quien.nombre)}</strong> comentó en <a href="#producto-${a.producto.id}">${esc(a.producto.nombre)}</a>: “${esc(a.texto)}”`}</p>
      <p class="sub">${D.hace(a.creado_en)}${a.leido ? "" : ' · <strong style="color:var(--verde-700)">Nuevo</strong>'}</p></div>
      ${a.tipo === "coment" ? `<a class="btn btn-texto btn-peq" href="#producto-${a.producto.id}" data-responder="1">Responder</a>` : ""}</div>`;
  }
  async function pPanel() {
    const [avisos, prods] = await Promise.all([Api.avisos(), Api.misProductos()]);
    E.noLeidos = avisos.filter((a) => !a.leido).length; refrescarMarco();
    const tot = prods.reduce((s, p) => s + p.interesados, 0), com = prods.reduce((s, p) => s + p.num_comentarios, 0), vis = prods.reduce((s, p) => s + p.visitas, 0);
    const max = Math.max(1, ...prods.map((p) => p.interesados));
    return `<div class="pila"><div class="fila" style="justify-content:space-between;align-items:flex-end"><div><h1>Avisos y resumen</h1><p class="sub">Hola, ${esc(D.corto(E.yo.nombre))}. Aquí ves quién se interesa por tus productos.</p></div>
      <a class="btn btn-primario" href="#publicar" data-accion="nuevo">${ic("mas")}Publicar producto</a></div>
      <div class="kpis">
        <div class="kpi"><span class="num">${tot}</span><span class="lbl">Personas interesadas</span></div>
        <div class="kpi"><span class="num">${com}</span><span class="lbl">Comentarios recibidos</span></div>
        <div class="kpi"><span class="num">${prods.filter((p) => p.estado === "venta").length}</span><span class="lbl">Productos en venta</span><span class="delta" style="color:var(--texto-2)">de ${prods.length} publicados</span></div>
        <div class="kpi"><span class="num">${vis}</span><span class="lbl">Visitas a tus productos</span></div>
      </div>
      <div class="panel-rejilla pila">
        <section class="panel pila" aria-labelledby="t-avisos"><div class="fila" style="justify-content:space-between"><h2 id="t-avisos">Avisos recientes</h2>${E.noLeidos ? `<button class="btn btn-texto btn-peq" data-accion="leidos">Marcar como leídos</button>` : ""}</div>
          <div class="feed" id="feed">${avisos.length ? avisos.slice(0, 15).map(itemAviso).join("") : `<p class="sub">Todavía no tienes avisos. Cuando alguien pulse “Me interesa” o comente, aparecerá aquí al instante.</p>`}</div></section>
        <section class="panel pila" aria-labelledby="t-barras"><h2 id="t-barras">Interés por producto</h2>
          ${prods.length ? `<div class="barras">${prods.slice().sort((a, b) => b.interesados - a.interesados).map((p) => `<div class="barra"><span>${esc(p.nombre)}</span><div class="pista" role="img" aria-label="${p.interesados} interesados"><div class="relleno" style="width:${(p.interesados / max) * 100}%"></div></div><span class="val">${p.interesados}</span></div>`).join("")}</div>` : `<p class="sub">Publica tu primer producto para ver estadísticas.</p>`}
          <p class="sub">Consejo: los productos con foto clara y precio por kilo reciben más interés.</p></section>
      </div></div>`;
  }

  /* ---------------- Navegación ---------------- */
  function rutaActual() {
    const hash = location.hash.slice(1) || "inicio";
    return hash.startsWith("producto-") ? { ruta: "producto", id: Number(hash.split("-")[1]) } : { ruta: hash, id: null };
  }
  const PANTALLAS = { inicio: pInicio, producto: pProducto, intereses: pIntereses, publicar: pPublicar, "mis-productos": pMisProductos, panel: pPanel };
  let turno = 0;
  async function render() {
    const t = ++turno;
    let { ruta, id } = rutaActual();
    const req = SOLO[ruta];
    if (req && !E.yo) { E.avisoLogin = "Ingresa a tu cuenta para continuar."; E.volverA = location.hash.slice(1); history.replaceState(null, "", "#login"); ruta = "login"; }
    else if (req && E.yo.rol !== req) { history.replaceState(null, "", "#inicio"); ruta = "inicio"; }
    if (E.yo && (ruta === "login" || ruta === "registro")) { history.replaceState(null, "", "#inicio"); ruta = "inicio"; }
    if (ruta !== "publicar") { E.borrador = null; E.editando = null; }
    if (ruta !== "mis-productos") E.confirmarBorrado = null;
    if (!PANTALLAS[ruta] && ruta !== "login" && ruta !== "registro") { history.replaceState(null, "", "#inicio"); ruta = "inicio"; }
    document.title = `${TITULOS[ruta] || "MiRaíz"} · MiRaíz`;
    const raiz = $("#raiz");
    if (ruta === "login" || ruta === "registro") {
      raiz.innerHTML = `<main id="contenido" tabindex="-1">${ruta === "login" ? pLogin() : pRegistro()}</main>`;
      if (ruta === "login") { E.avisoLogin = ""; if (ultimoCelular()) setTimeout(() => { const c = $("#clave"); if (c) c.focus(); }, 0); }
      window.scrollTo(0, 0);
      return;
    }
    pintarMarco(ruta);
    const main = $("#contenido");
    if (!main.innerHTML || main.dataset.ruta !== ruta + (id || "")) main.innerHTML = `<p class="resultado" role="status">Cargando…</p>`;
    try {
      const html = await PANTALLAS[ruta](id);
      if (t !== turno) return;
      main.innerHTML = html; main.dataset.ruta = ruta + (id || "");
      if (ruta === "inicio") cargarGaleria();
    } catch (e) {
      if (t !== turno) return;
      main.innerHTML = errorHTML(e); main.dataset.ruta = "";
    }
    if (!render.mantenerScroll) window.scrollTo(0, 0);
    render.mantenerScroll = false;
  }
  async function actualizarAvisos() {
    if (!E.yo || E.yo.rol !== "agricultor") { E.noLeidos = 0; return; }
    try { E.noLeidos = (await Api.avisos()).filter((a) => !a.leido).length; } catch (e) { /* sin conexión: se intenta luego */ }
    refrescarMarco();
  }
  async function alEntrar(yo, bienvenida) {
    E.yo = yo; E.intereses.clear();
    E.cat = "Todas"; E.dep = ""; E.busqueda = "";
    if (!yo) return;
    if (yo.rol === "comprador") { try { (await Api.misIntereses()).forEach((x) => E.intereses.set(x.producto.id, x.celular)); } catch (e) { /* se recarga después */ } }
    if (yo.rol === "agricultor") {
      await actualizarAvisos();
      Api.escucharAvisos(async (tipo) => {
        await actualizarAvisos();
        toast(tipo === "interes" ? "Alguien mostró interés en uno de tus productos." : "Tienes un comentario nuevo.", "campana");
        if (rutaActual().ruta === "panel") { render.mantenerScroll = true; render(); }
      });
    }
    if (bienvenida) toast(bienvenida);
  }

  /* ---------------- Eventos ---------------- */
  document.addEventListener("click", async (ev) => {
    const t = ev.target.closest("button, a"); if (!t) return;
    const d = t.dataset;
    if (t.id === "btn-cuenta") {
      const m = $(".menu-cuenta");
      if (m) m.remove();
      else $("#cab").insertAdjacentHTML("beforeend", `<div class="menu-cuenta" role="menu"><p><strong>${esc(E.yo.nombre)}</strong><br>${E.yo.rol === "agricultor" ? "Agricultor" : "Comprador"} · ${esc(E.yo.municipio)}</p><button role="menuitem" data-accion="salir">${ic("salir")}Cerrar sesión</button></div>`);
      t.setAttribute("aria-expanded", String(!!$(".menu-cuenta")));
      return;
    }
    if (d.volver) E.volverA = d.volver;
    if (d.ver) { const i = $("#" + d.ver); const v = i.type === "password"; i.type = v ? "text" : "password"; t.innerHTML = ic(v ? "ojoNo" : "ojo"); t.setAttribute("aria-label", v ? "Ocultar contraseña" : "Mostrar contraseña"); return; }
    if (d.cat) { E.cat = d.cat; $$(".chip[data-cat]").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.cat === d.cat))); cargarGaleria(); return; }
    if (d.interes) {
      const id = Number(d.interes);
      if (!E.yo) { E.volverA = "producto-" + id; E.avisoLogin = "Ingresa o crea tu cuenta para ver el número del agricultor. Es gratis."; ir("login"); return; }
      const listo = ocupado(t, "Un momento…");
      try {
        const r = await Api.marcarInteres(id);
        E.intereses.set(id, r.celular);
        const p = await Api.obtenerProducto(id);
        $("#zona-accion").innerHTML = contacto(p, r.celular); $("#caja-contacto").focus();
        toast(`Listo. ${esc(D.corto(r.agricultor))} ya sabe que te interesa.`);
      } catch (e) { listo(); toast(esc(e.message), "alerta"); }
      return;
    }
    if (d.copiar) {
      ev.preventDefault();
      const ok = () => toast(`Número copiado: ${esc(D.celularBonito(d.copiar))}`, "copiar");
      try { navigator.clipboard.writeText(D.soloCel(d.copiar)).then(ok, ok); } catch (e) { ok(); }
      return;
    }
    if (d.editar) { E.editando = Number(d.editar); E.borrador = null; ir("publicar"); return; }
    if (d.borrar) { E.confirmarBorrado = Number(d.borrar); render.mantenerScroll = true; render(); return; }
    if (d.siBorrar) {
      const listo = ocupado(t, "Eliminando…");
      try { await Api.eliminarProducto(Number(d.siBorrar)); E.confirmarBorrado = null; render.mantenerScroll = true; await render(); toast("La publicación se eliminó.", "borrar"); }
      catch (e) { listo(); toast(esc(e.message), "alerta"); }
      return;
    }
    switch (d.accion) {
      case "salir": await Api.salir(); await alEntrar(null); E.noLeidos = 0; ir("inicio"); toast("Cerraste sesión.", "salir"); break;
      case "limpiar": E.cat = "Todas"; E.dep = ""; E.busqueda = ""; render(); break;
      case "no-borrar": E.confirmarBorrado = null; render.mantenerScroll = true; render(); break;
      case "leidos": await Api.marcarAvisosLeidos(); E.noLeidos = 0; render.mantenerScroll = true; render(); toast("Avisos marcados como leídos."); break;
      case "nuevo": case "cancelar": E.editando = null; E.borrador = null; break;
      case "reintentar": render(); break;
      case "letra": {
        const on = document.documentElement.classList.toggle("letra-grande");
        try { localStorage.setItem("miraiz-letra", on ? "grande" : "normal"); } catch (e) { /* sin almacenamiento */ }
        $$("[data-accion=letra]").forEach((b) => b.setAttribute("aria-pressed", String(on)));
        toast(on ? "Letra más grande activada." : "Tamaño de letra normal.", "check");
        break;
      }
      case "reiniciar-demo": if (Api.reiniciar) { Api.reiniciar(); await Api.salir(); E.yo = null; E.intereses.clear(); ir("inicio"); toast("Datos de ejemplo restablecidos."); } break;
      case "foto-ejemplo": guardarBorrador(); Object.assign(E.borrador, { arte: D.artePorNombre($("#p-nombre").value) || D.ARTE_POR_CAT[$("#p-cat").value] || "tomate", previa: null, fotoArchivo: null, foto_url: null }); render.mantenerScroll = true; render(); break;
    }
  });
  let tBusca;
  // Quita el mensaje de error de un campo en cuanto la persona lo corrige
  function limpiarError(t) {
    const c = t.closest && t.closest(".campo.con-error");
    if (c && (t.type === "checkbox" ? t.checked : String(t.value).trim())) { c.classList.remove("con-error"); t.setAttribute("aria-invalid", "false"); }
    const f = t.closest && t.closest("form"); const m = f && f.querySelector(".msj-form"); if (m) m.hidden = true;
  }
  document.addEventListener("input", (ev) => {
    const t = ev.target;
    limpiarError(t);
    if (t.id === "busca") { E.busqueda = t.value; clearTimeout(tBusca); tBusca = setTimeout(cargarGaleria, 300); return; }
    if (t.closest("#f-publicar")) {
      guardarBorrador();
      $("#vista-previa").innerHTML = previa();
      if (t.id === "p-desc") $("#contador").textContent = t.value.length;
      if (t.name === "p-estado") $("#bloque-precio").hidden = t.value === "exhibicion";
    }
  });
  document.addEventListener("change", async (ev) => {
    const t = ev.target;
    limpiarError(t);
    if (t.id === "f-dep") { E.dep = t.value; cargarGaleria(); return; }
    if (t.dataset.estado) {
      const id = Number(t.dataset.estado);
      if (t.checked && !t.dataset.precio) { t.checked = false; toast("Agrega un precio para ponerlo en venta.", "info"); E.editando = id; E.borrador = null; ir("publicar"); return; }
      try { await Api.cambiarEstado(id, t.checked ? "venta" : "exhibicion"); render.mantenerScroll = true; await render(); toast(t.checked ? "Ahora está en venta." : "Ahora es solo exhibición."); }
      catch (e) { t.checked = !t.checked; toast(esc(e.message), "alerta"); }
      return;
    }
    if (t.id === "foto" && t.files && t.files[0]) {
      guardarBorrador();
      try {
        const blob = await D.comprimirImagen(t.files[0]);
        Object.assign(E.borrador, { fotoArchivo: blob, previa: URL.createObjectURL(blob), arte: null });
        $("#f-publicar [data-campo=foto]").classList.remove("con-error");
        render.mantenerScroll = true; render();
      } catch (e) { toast(esc(e.message), "alerta"); }
    }
  });
  document.addEventListener("focusout", (ev) => { if (ev.target.id === "p-precio") ev.target.value = D.miles(ev.target.value); });
  document.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target, btn = f.querySelector("button[type=submit]");
    const errorForm = (id, msg) => { const el = $("#" + id); if (el) { el.textContent = msg; el.hidden = false; } };
    if (f.id === "f-login") {
      if (!validar(f, { usuario: (v) => /^3\d{9}$/.test(D.soloCel(v)), clave: (v) => v.length > 0 })) return;
      const listo = ocupado(btn, "Ingresando…");
      try {
        const yo = await Api.ingresar(f.elements.usuario.value, f.elements.clave.value);
        recordarCelular(f.elements.usuario.value);
        await alEntrar(yo, `Hola, ${esc(D.corto(yo.nombre))}. Qué bueno verte.`);
        const destino = E.volverA || (yo.rol === "agricultor" ? "mis-productos" : "inicio"); E.volverA = null; ir(destino);
      } catch (e) { listo(); errorForm("login-error", e.message); }
    }
    if (f.id === "f-registro") {
      const ok = validar(f, { nombre: (v) => v.length > 2, celular: (v) => /^3\d{9}$/.test(D.soloCel(v)), departamento: (v) => !!v, municipio: (v) => v.length > 1, clave2: (v) => v.length >= 8, terminos: () => f.elements.terminos.checked });
      if (!ok) return;
      const listo = ocupado(btn, "Creando cuenta…");
      try {
        const rol = f.elements.rol.value;
        recordarCelular(f.elements.celular.value);
        const yo = await Api.registrar({ rol, nombre: f.elements.nombre.value.trim(), celular: f.elements.celular.value, departamento: f.elements.departamento.value, municipio: f.elements.municipio.value.trim(), clave: f.elements.clave2.value });
        await alEntrar(yo, rol === "agricultor" ? "Cuenta creada. Ahora publica tu primer producto." : "Cuenta creada. Ya puedes contactar agricultores.");
        const destino = E.volverA || (rol === "agricultor" ? "publicar" : "inicio"); E.volverA = null; ir(destino);
      } catch (e) { listo(); errorForm("registro-error", e.message); }
    }
    if (f.id === "f-coment") {
      if (!validar(f, { coment: (v) => v.length > 0 })) return;
      const listo = ocupado(btn, "Publicando…");
      try { await Api.comentar(Number(f.dataset.producto), f.elements.coment.value.trim()); render.mantenerScroll = true; await render(); toast("Comentario publicado. El agricultor recibió un aviso.", "mensaje"); }
      catch (e) { listo(); toast(esc(e.message), "alerta"); }
    }
    if (f.id === "f-publicar") {
      guardarBorrador(); const b = E.borrador;
      const ok = validar(f, { foto: () => !!(b.fotoArchivo || b.foto_url || b.arte), "p-nombre": (v) => v.length > 1, "p-cat": (v) => !!v, "p-precio": (v) => b.estado === "exhibicion" || /^\d{2,8}$/.test(D.soloNum(v)), "p-dep": (v) => !!v, "p-mun": (v) => v.length > 1 });
      if (!ok) return;
      const listo = ocupado(btn, E.editando ? "Guardando…" : "Publicando…");
      try {
        const datos = { nombre: b.nombre.trim(), categoria: b.categoria, estado: b.estado, unidad: b.unidad, precio: b.estado === "venta" ? Number(b.precio) : null, departamento: b.departamento, municipio: b.municipio.trim(), descripcion: b.descripcion.trim() || null, arte: b.fotoArchivo ? null : b.arte };
        if (b.fotoArchivo) datos.fotoArchivo = b.fotoArchivo;
        if (!b.foto_url && !b.fotoArchivo) datos.foto_url = null;
        await Api.guardarProducto(datos, E.editando);
        toast(E.editando ? "Cambios guardados." : "Producto publicado. Ya aparece en la galería.");
        E.editando = null; E.borrador = null; ir("mis-productos");
      } catch (e) { listo(); toast(esc(e.message), "alerta"); }
    }
  });
  document.addEventListener("click", (ev) => { const m = $(".menu-cuenta"); if (m && !ev.target.closest(".menu-cuenta, #btn-cuenta")) m.remove(); });

  /* ---------------- Inicio ---------------- */
  window.addEventListener("hashchange", render);
  try { if (localStorage.getItem("miraiz-letra") === "grande") document.documentElement.classList.add("letra-grande"); } catch (e) { /* nada */ }
  (async () => {
    if (Api.modo === "demo") {
      $("#banda-demo").hidden = false;
    }
    try { await alEntrar(await Api.iniciar()); }
    catch (e) { $("#raiz").innerHTML = `<main id="contenido" class="auth">${errorHTML(e)}</main>`; return; }
    render();
  })();
  window.MiRaiz = { E, render, Api }; // acceso para pruebas automatizadas
})();
