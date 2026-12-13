/* MiRaíz · Capa de datos
   - Con config.js completo: usa Supabase (PostgreSQL, autenticación, fotos y tiempo real).
   - Sin configuración: modo demostración que guarda los datos en este navegador. */
(function () {
  "use strict";
  const D = window.Datos;
  const CFG = window.MIRAIZ_CONFIG || {};
  const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js";

  // Mensajes de error en lenguaje del usuario
  function traducir(e) {
    const m = String((e && (e.message || e.error_description)) || e || "");
    if (/already registered|already been registered|already exists/i.test(m)) return "Ese celular ya tiene una cuenta. Inicia sesión.";
    if (/invalid login credentials/i.test(m)) return "Celular o contraseña incorrectos.";
    if (/email not confirmed/i.test(m)) return "La cuenta no está activada. Pide al equipo desactivar la confirmación de correo en Supabase.";
    if (/password.*(6|8|characters)/i.test(m)) return "La contraseña debe tener al menos 8 caracteres.";
    if (/failed to fetch|network/i.test(m)) return "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
    if (/no está a la venta|iniciar sesión/i.test(m)) return m;
    if (/row-level security|permission denied/i.test(m)) return "No tienes permiso para hacer esto.";
    if (/celular_check|contactos_celular/i.test(m)) return "El celular debe tener 10 dígitos y empezar por 3.";
    return m || "Ocurrió un error. Inténtalo de nuevo.";
  }
  const fallo = (e) => { throw new Error(traducir(e)); };
  const correoDe = (cel) => `${D.soloCel(cel)}@${CFG.dominioUsuarios || "miraiz.app"}`;

  /* =====================================================================
     Supabase
     ===================================================================== */
  function cargarScript(src) {
    return new Promise((ok, falla) => {
      if (window.supabase && window.supabase.createClient) return ok();
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = () => falla(new Error("No se pudo cargar la conexión con la base de datos."));
      document.head.appendChild(s);
    });
  }

  function crearSupabase() {
    let sb = null, yo = null, canal = null;
    const SEL_PROD = "*, agricultor:perfiles!agricultor_id(id, nombre, vereda, bio, municipio, departamento)";
    async function cargarPerfil(uid) {
      if (!uid) { yo = null; return null; }
      const { data: p, error } = await sb.from("perfiles").select("*").eq("id", uid).maybeSingle();
      if (error) fallo(error);
      if (!p) { yo = null; return null; }
      const { data: c } = await sb.from("contactos").select("celular").eq("id", uid).maybeSingle();
      yo = { ...p, celular: c ? c.celular : "" };
      return yo;
    }
    return {
      modo: "supabase",
      async iniciar() {
        await cargarScript(SUPABASE_JS);
        sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
        const { data } = await sb.auth.getSession();
        return cargarPerfil(data.session && data.session.user.id);
      },
      usuario: () => yo,
      async registrar({ rol, nombre, celular, departamento, municipio, clave }) {
        const { data, error } = await sb.auth.signUp({
          email: correoDe(celular), password: clave,
          options: { data: { rol, nombre, celular: D.soloCel(celular), departamento, municipio } },
        });
        if (error) fallo(error);
        if (!data.session) fallo("La cuenta se creó pero no está activada. Desactiva «Confirm email» en Supabase.");
        return cargarPerfil(data.user.id);
      },
      async ingresar(celular, clave) {
        const { data, error } = await sb.auth.signInWithPassword({ email: correoDe(celular), password: clave });
        if (error) fallo(error);
        return cargarPerfil(data.user.id);
      },
      async salir() { this.dejarDeEscuchar(); await sb.auth.signOut(); yo = null; },
      async listarProductos({ categoria, departamento, texto } = {}) {
        let q = sb.from("productos").select(SEL_PROD).order("creado_en", { ascending: false }).limit(200);
        if (categoria && categoria !== "Todas") q = q.eq("categoria", categoria);
        if (departamento) q = q.eq("departamento", departamento);
        const { data, error } = await q;
        if (error) fallo(error);
        return data.filter((p) => D.coincide(p, texto)); // sin importar tildes ni mayúsculas
      },
      async obtenerProducto(id) {
        const { data, error } = await sb.from("productos").select(SEL_PROD).eq("id", id).maybeSingle();
        if (error) fallo(error);
        if (!data) return null;
        const { data: com, error: e2 } = await sb.from("comentarios")
          .select("id, texto, creado_en, autor:perfiles!autor_id(id, nombre, rol)").eq("producto_id", id).order("creado_en");
        if (e2) fallo(e2);
        return { ...data, comentarios: com };
      },
      async sumarVisita(id) { await sb.rpc("sumar_visita", { p_producto: id }); },
      async comentar(id, texto) {
        const { error } = await sb.from("comentarios").insert({ producto_id: id, texto });
        if (error) fallo(error);
      },
      async marcarInteres(id) {
        const { data, error } = await sb.rpc("marcar_interes", { p_producto: id });
        if (error) fallo(error);
        return data && data[0] ? data[0] : { celular: "", agricultor: "" };
      },
      async misIntereses() {
        const { data, error } = await sb.rpc("mis_intereses");
        if (error) fallo(error);
        if (!data.length) return [];
        const { data: prods, error: e2 } = await sb.from("productos").select(SEL_PROD).in("id", data.map((x) => x.producto_id));
        if (e2) fallo(e2);
        return data.map((x) => ({ producto: prods.find((p) => p.id === x.producto_id), celular: x.celular, creado_en: x.creado_en })).filter((x) => x.producto);
      },
      async misProductos() {
        const [{ data, error }, { data: res, error: e2 }] = await Promise.all([
          sb.from("productos").select(SEL_PROD).eq("agricultor_id", yo.id).order("creado_en", { ascending: false }),
          sb.rpc("resumen_mis_productos"),
        ]);
        if (error) fallo(error);
        if (e2) fallo(e2);
        return data.map((p) => { const r = res.find((x) => x.producto_id === p.id) || {}; return { ...p, interesados: Number(r.interesados || 0), num_comentarios: Number(r.comentarios || 0) }; });
      },
      async subirFoto(blob) {
        const ruta = `${yo.id}/${Date.now()}.jpg`;
        const { error } = await sb.storage.from("productos").upload(ruta, blob, { contentType: "image/jpeg", upsert: false });
        if (error) fallo(error);
        return sb.storage.from("productos").getPublicUrl(ruta).data.publicUrl;
      },
      async guardarProducto(datos, id) {
        const fila = { ...datos }; delete fila.fotoArchivo;
        if (datos.fotoArchivo) fila.foto_url = await this.subirFoto(datos.fotoArchivo);
        const q = id ? sb.from("productos").update(fila).eq("id", id) : sb.from("productos").insert(fila);
        const { data, error } = await q.select().single();
        if (error) fallo(error);
        return data;
      },
      async cambiarEstado(id, estado) {
        const { error } = await sb.from("productos").update({ estado }).eq("id", id);
        if (error) fallo(error);
      },
      async eliminarProducto(id) {
        const { data } = await sb.from("productos").select("foto_url").eq("id", id).maybeSingle();
        const { error } = await sb.from("productos").delete().eq("id", id);
        if (error) fallo(error);
        const m = data && data.foto_url && data.foto_url.split("/object/public/productos/")[1];
        if (m) await sb.storage.from("productos").remove([decodeURIComponent(m)]);
      },
      async avisos() {
        const [i, c] = await Promise.all([
          sb.from("intereses").select("id, leido, creado_en, producto:productos!inner(id, nombre, agricultor_id), quien:perfiles!comprador_id(nombre)")
            .eq("producto.agricultor_id", yo.id).order("creado_en", { ascending: false }).limit(30),
          sb.from("comentarios").select("id, texto, leido, creado_en, producto:productos!inner(id, nombre, agricultor_id), quien:perfiles!autor_id(nombre)")
            .eq("producto.agricultor_id", yo.id).neq("autor_id", yo.id).order("creado_en", { ascending: false }).limit(30),
        ]);
        if (i.error) fallo(i.error);
        if (c.error) fallo(c.error);
        return [...i.data.map((x) => ({ ...x, tipo: "interes" })), ...c.data.map((x) => ({ ...x, tipo: "coment" }))]
          .sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en));
      },
      async marcarAvisosLeidos() {
        const ids = (await sb.from("productos").select("id").eq("agricultor_id", yo.id)).data.map((x) => x.id);
        if (!ids.length) return;
        await Promise.all([
          sb.from("intereses").update({ leido: true }).eq("leido", false).in("producto_id", ids),
          sb.from("comentarios").update({ leido: true }).eq("leido", false).in("producto_id", ids).neq("autor_id", yo.id),
        ]);
      },
      escucharAvisos(alLlegar) {
        this.dejarDeEscuchar();
        canal = sb.channel("avisos-" + yo.id)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "intereses" }, () => alLlegar("interes"))
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "comentarios" }, (p) => { if (p.new.autor_id !== yo.id) alLlegar("coment"); })
          .subscribe();
      },
      dejarDeEscuchar() { if (canal) { sb.removeChannel(canal); canal = null; } },
    };
  }

  /* =====================================================================
     Modo demostración (localStorage)
     ===================================================================== */
  function crearDemo() {
    const LLAVE = "miraiz-demo-v1", LLAVE_SESION = "miraiz-demo-sesion";
    let memoria = null, yo = null, oyente = null;
    const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const escribir = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento: queda en memoria */ } };
    const espera = (ms = 120) => new Promise((r) => setTimeout(r, ms));
    function sembrar() {
      const E = D.EJEMPLOS, ahora = Date.now(), H = 3600e3;
      const usuarios = [...E.agricultores.map((a) => ({ ...a, id: "u-" + a.clave, rol: "agricultor" })), ...E.compradores.map((c) => ({ ...c, id: "u-" + c.clave, rol: "comprador", vereda: null, bio: null }))]
        .map((u) => ({ id: u.id, nombre: u.nombre, rol: u.rol, departamento: u.departamento, municipio: u.municipio, vereda: u.vereda || null, bio: u.bio || null, celular: u.celular, clave: E.clave, creado_en: new Date(ahora - 90 * 86400e3).toISOString() }));
      const productos = E.productos.map((p, i) => {
        const a = usuarios.find((u) => u.id === "u-" + p.agri);
        return { id: i + 1, agricultor_id: a.id, nombre: p.nombre, categoria: p.categoria, precio: p.precio, unidad: p.unidad, estado: p.estado, departamento: a.departamento, municipio: a.municipio, descripcion: p.descripcion, foto_url: null, arte: p.arte, visitas: 15 + ((i * 37) % 90), creado_en: new Date(ahora - p.dias * 86400e3 - i * 600e3).toISOString() };
      });
      const comentarios = E.comentarios.map((c, i) => ({ id: i + 1, producto_id: c.producto + 1, autor_id: "u-" + c.autor, texto: c.texto, leido: false, creado_en: new Date(ahora - c.horas * H).toISOString() }));
      const intereses = E.intereses.map((x, i) => ({ id: i + 1, producto_id: x.producto + 1, comprador_id: "u-" + x.comprador, leido: false, creado_en: new Date(ahora - x.horas * H).toISOString() }));
      return { usuarios, productos, comentarios, intereses, seq: 100 };
    }
    function db() {
      if (memoria) return memoria;
      const t = leer(LLAVE);
      try { memoria = t ? JSON.parse(t) : sembrar(); } catch (e) { memoria = sembrar(); }
      return memoria;
    }
    function guardar() { escribir(LLAVE, JSON.stringify(memoria)); }
    const perfil = (u) => (u ? { id: u.id, nombre: u.nombre, rol: u.rol, departamento: u.departamento, municipio: u.municipio, vereda: u.vereda, bio: u.bio } : null);
    const conAgri = (p) => ({ ...p, agricultor: perfil(db().usuarios.find((u) => u.id === p.agricultor_id)) });
    const sig = () => ++db().seq;
    function requiere(rol) { if (!yo) fallo("Debes iniciar sesión para continuar."); if (rol && yo.rol !== rol) fallo("No tienes permiso para hacer esto."); }

    return {
      modo: "demo",
      async iniciar() {
        db();
        const id = leer(LLAVE_SESION);
        const u = id && db().usuarios.find((x) => x.id === id);
        yo = u ? { ...perfil(u), celular: u.celular } : null;
        window.addEventListener("storage", (e) => {
          if (e.key !== LLAVE || !oyente || !yo) return;
          const antes = memoria; memoria = null; const ahora = db();
          const mios = new Set(ahora.productos.filter((p) => p.agricultor_id === yo.id).map((p) => p.id));
          if (ahora.intereses.length > antes.intereses.length && ahora.intereses.slice(-1)[0] && mios.has(ahora.intereses.slice(-1)[0].producto_id)) oyente("interes");
          else if (ahora.comentarios.length > antes.comentarios.length) { const c = ahora.comentarios.slice(-1)[0]; if (mios.has(c.producto_id) && c.autor_id !== yo.id) oyente("coment"); }
        });
        return yo;
      },
      usuario: () => yo,
      async registrar({ rol, nombre, celular, departamento, municipio, clave }) {
        await espera();
        const cel = D.soloCel(celular);
        if (db().usuarios.some((u) => u.celular === cel)) fallo("already registered");
        const u = { id: "u-" + Date.now(), nombre, rol, departamento, municipio, vereda: null, bio: null, celular: cel, clave, creado_en: new Date().toISOString() };
        db().usuarios.push(u); guardar();
        escribir(LLAVE_SESION, u.id); yo = { ...perfil(u), celular: cel };
        return yo;
      },
      async ingresar(celular, clave) {
        await espera();
        const u = db().usuarios.find((x) => x.celular === D.soloCel(celular) && x.clave === clave);
        if (!u) fallo("Invalid login credentials");
        escribir(LLAVE_SESION, u.id); yo = { ...perfil(u), celular: u.celular };
        return yo;
      },
      async salir() { try { localStorage.removeItem(LLAVE_SESION); } catch (e) { /* nada */ } yo = null; },
      async listarProductos({ categoria, departamento, texto } = {}) {
        await espera();
        return db().productos.filter((p) => (!categoria || categoria === "Todas" || p.categoria === categoria) && (!departamento || p.departamento === departamento) && D.coincide(p, texto))
          .sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en)).map(conAgri);
      },
      async obtenerProducto(id) {
        await espera();
        const p = db().productos.find((x) => x.id === Number(id));
        if (!p) return null;
        const comentarios = db().comentarios.filter((c) => c.producto_id === p.id).sort((a, b) => new Date(a.creado_en) - new Date(b.creado_en))
          .map((c) => ({ id: c.id, texto: c.texto, creado_en: c.creado_en, autor: perfil(db().usuarios.find((u) => u.id === c.autor_id)) }));
        return { ...conAgri(p), comentarios };
      },
      async sumarVisita(id) { const p = db().productos.find((x) => x.id === Number(id)); if (p) { p.visitas++; guardar(); } },
      async comentar(id, texto) {
        requiere(); await espera();
        db().comentarios.push({ id: sig(), producto_id: Number(id), autor_id: yo.id, texto, leido: false, creado_en: new Date().toISOString() }); guardar();
      },
      async marcarInteres(id) {
        requiere(); await espera();
        const p = db().productos.find((x) => x.id === Number(id));
        if (!p || p.estado !== "venta") fallo("Este producto no está a la venta.");
        if (!db().intereses.some((x) => x.producto_id === p.id && x.comprador_id === yo.id)) {
          db().intereses.push({ id: sig(), producto_id: p.id, comprador_id: yo.id, leido: false, creado_en: new Date().toISOString() }); guardar();
        }
        const a = db().usuarios.find((u) => u.id === p.agricultor_id);
        return { celular: a.celular, agricultor: a.nombre };
      },
      async misIntereses() {
        requiere(); await espera();
        return db().intereses.filter((x) => x.comprador_id === yo.id).sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en)).map((x) => {
          const p = db().productos.find((q) => q.id === x.producto_id);
          return p ? { producto: conAgri(p), celular: db().usuarios.find((u) => u.id === p.agricultor_id).celular, creado_en: x.creado_en } : null;
        }).filter(Boolean);
      },
      async misProductos() {
        requiere("agricultor"); await espera();
        return db().productos.filter((p) => p.agricultor_id === yo.id).sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en))
          .map((p) => ({ ...conAgri(p), interesados: db().intereses.filter((x) => x.producto_id === p.id).length, num_comentarios: db().comentarios.filter((c) => c.producto_id === p.id).length }));
      },
      async guardarProducto(datos, id) {
        requiere("agricultor"); await espera(250);
        const fila = { ...datos }; delete fila.fotoArchivo;
        if (datos.fotoArchivo) {
          const chica = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(datos.fotoArchivo); });
          fila.foto_url = chica;
        }
        if (id) {
          const p = db().productos.find((x) => x.id === Number(id) && x.agricultor_id === yo.id);
          if (!p) fallo("permission denied");
          Object.assign(p, fila); guardar(); return p;
        }
        const p = { id: sig(), agricultor_id: yo.id, visitas: 0, creado_en: new Date().toISOString(), foto_url: null, arte: null, ...fila };
        db().productos.push(p); guardar(); return p;
      },
      async cambiarEstado(id, estado) {
        requiere("agricultor");
        const p = db().productos.find((x) => x.id === Number(id) && x.agricultor_id === yo.id);
        if (p) { p.estado = estado; guardar(); }
      },
      async eliminarProducto(id) {
        requiere("agricultor"); await espera();
        const d = db(); const n = Number(id);
        d.productos = d.productos.filter((p) => !(p.id === n && p.agricultor_id === yo.id));
        d.intereses = d.intereses.filter((x) => x.producto_id !== n); d.comentarios = d.comentarios.filter((c) => c.producto_id !== n); guardar();
      },
      async avisos() {
        requiere("agricultor"); await espera();
        const mios = db().productos.filter((p) => p.agricultor_id === yo.id);
        const prodDe = (id) => { const p = mios.find((x) => x.id === id); return p && { id: p.id, nombre: p.nombre }; };
        const quien = (uid) => ({ nombre: (db().usuarios.find((u) => u.id === uid) || {}).nombre || "Alguien" });
        return [
          ...db().intereses.filter((x) => prodDe(x.producto_id)).map((x) => ({ tipo: "interes", id: x.id, leido: x.leido, creado_en: x.creado_en, producto: prodDe(x.producto_id), quien: quien(x.comprador_id) })),
          ...db().comentarios.filter((c) => prodDe(c.producto_id) && c.autor_id !== yo.id).map((c) => ({ tipo: "coment", id: c.id, texto: c.texto, leido: c.leido, creado_en: c.creado_en, producto: prodDe(c.producto_id), quien: quien(c.autor_id) })),
        ].sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en));
      },
      async marcarAvisosLeidos() {
        const mios = new Set(db().productos.filter((p) => p.agricultor_id === yo.id).map((p) => p.id));
        db().intereses.forEach((x) => { if (mios.has(x.producto_id)) x.leido = true; });
        db().comentarios.forEach((c) => { if (mios.has(c.producto_id) && c.autor_id !== yo.id) c.leido = true; });
        guardar();
      },
      escucharAvisos(cb) { oyente = cb; },
      dejarDeEscuchar() { oyente = null; },
      reiniciar() { memoria = sembrar(); guardar(); },
    };
  }

  const conSupabase = Boolean(CFG.supabaseUrl && CFG.supabaseKey);
  window.Api = conSupabase ? crearSupabase() : crearDemo();
})();
