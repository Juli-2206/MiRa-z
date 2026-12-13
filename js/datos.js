/* MiRaíz · Constantes, utilidades y datos de ejemplo */
(function () {
  "use strict";

  const CATEGORIAS = ["Frutas", "Hortalizas", "Verduras", "Flores", "Cárnicos", "Abonos y fertilizantes"];
  const DEPARTAMENTOS = [
    "Amazonas", "Antioquia", "Arauca", "Atlántico", "Bogotá D.C.", "Bolívar", "Boyacá", "Caldas", "Caquetá", "Casanare",
    "Cauca", "Cesar", "Chocó", "Córdoba", "Cundinamarca", "Guainía", "Guaviare", "Huila", "La Guajira", "Magdalena",
    "Meta", "Nariño", "Norte de Santander", "Putumayo", "Quindío", "Risaralda", "San Andrés y Providencia", "Santander",
    "Sucre", "Tolima", "Valle del Cauca", "Vaupés", "Vichada",
  ];
  const ARTE_POR_CAT = { Frutas: "mango", Hortalizas: "tomate", Verduras: "papa", Flores: "girasol", "Cárnicos": "frijol", "Abonos y fertilizantes": "abono" };

  const normalizar = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const coincide = (p, t) => !t || [p.nombre, p.municipio, p.categoria, p.departamento].some((x) => normalizar(x).includes(normalizar(t)));
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n) => "$ " + Number(n || 0).toLocaleString("es-CO");
  // Acepta el celular con espacios, guiones o +57
  const soloCel = (v) => { let d = String(v ?? "").replace(/\D/g, ""); if (d.length === 12 && d.startsWith("57")) d = d.slice(2); return d; };
  // Acepta el precio con o sin puntos de miles
  const soloNum = (v) => String(v ?? "").replace(/\D/g, "");
  const miles = (v) => (soloNum(v) ? Number(soloNum(v)).toLocaleString("es-CO") : "");
  const celularBonito = (c) => { const d = soloCel(c); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : c; };
  const iniciales = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const corto = (n) => String(n || "").trim().split(/\s+/)[0];
  function hace(fecha) {
    const s = Math.max(0, (Date.now() - new Date(fecha).getTime()) / 1000);
    if (s < 60) return "Justo ahora";
    if (s < 3600) return `Hace ${Math.floor(s / 60)} min`;
    if (s < 86400) return `Hace ${Math.floor(s / 3600)} h`;
    const d = Math.floor(s / 86400);
    return d === 1 ? "Ayer" : `Hace ${d} días`;
  }
  function artePorNombre(n) {
    const t = String(n || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const claves = { tomate: "tomate", mora: "mora", aguacate: "aguacate", platano: "platano", papa: "papa", lechuga: "lechuga", girasol: "girasol", rosa: "rosas", abono: "abono", compost: "abono", frijol: "frijol", cebolla: "cebolla", mango: "mango" };
    const k = Object.keys(claves).find((c) => t.includes(c));
    return k ? claves[k] : null;
  }

  // Reduce la foto antes de subirla: carga rápida en celulares antiguos (RNF2)
  function comprimirImagen(archivo, lado = 1200, calidad = 0.8) {
    return new Promise((ok, falla) => {
      const lector = new FileReader();
      lector.onerror = () => falla(new Error("No se pudo leer la foto."));
      lector.onload = () => {
        const img = new Image();
        img.onerror = () => falla(new Error("El archivo no es una imagen válida."));
        img.onload = () => {
          const escala = Math.min(1, lado / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * escala);
          c.height = Math.round(img.height * escala);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          c.toBlob((b) => (b ? ok(b) : falla(new Error("No se pudo procesar la foto."))), "image/jpeg", calidad);
        };
        img.src = lector.result;
      };
      lector.readAsDataURL(archivo);
    });
  }

  /* Datos de ejemplo: los usa el modo demostración y la página cargar-ejemplos.html */
  const EJEMPLOS = {
    agricultores: [
      { clave: "alirio", nombre: "Alirio Rojas", celular: "3104567821", departamento: "Cundinamarca", municipio: "Fusagasugá", vereda: "Vereda La Aguadita", bio: "Cultivo tomate, fríjol y mora sin químicos desde hace 25 años." },
      { clave: "marleny", nombre: "Marleny Cárdenas", celular: "3127780943", departamento: "Boyacá", municipio: "Ventaquemada", vereda: "Vereda Montoya", bio: "Huerta familiar de hortalizas, papa criolla y flores de corte." },
      { clave: "rosa", nombre: "Rosa Pinzón", celular: "3132205617", departamento: "Tolima", municipio: "Mariquita", vereda: "Vereda El Rano", bio: "Frutales y plátano en clima cálido." },
      { clave: "hernan", nombre: "Hernán Ruiz", celular: "3119083345", departamento: "Caldas", municipio: "Chinchiná", vereda: "Vereda La Quiebra", bio: "Aguacate Hass y abonos orgánicos de lombricultura." },
    ],
    compradores: [{ clave: "laura", nombre: "Laura Gómez", celular: "3001234567", departamento: "Bogotá D.C.", municipio: "Bogotá" }],
    productos: [
      { agri: "alirio", nombre: "Tomate chonto orgánico", categoria: "Hortalizas", precio: 3500, unidad: "kg", estado: "venta", arte: "tomate", dias: 2, descripcion: "Tomate maduro, cosechado esta semana. Cultivado sin agroquímicos. Disponibles 40 kg." },
      { agri: "alirio", nombre: "Mora de castilla", categoria: "Frutas", precio: 6000, unidad: "kg", estado: "venta", arte: "mora", dias: 1, descripcion: "Mora dulce y firme, ideal para jugos y mermeladas. Se entrega en canastilla." },
      { agri: "hernan", nombre: "Aguacate Hass", categoria: "Frutas", precio: 2500, unidad: "unidad", estado: "venta", arte: "aguacate", dias: 3, descripcion: "Aguacate de buen tamaño, listo para consumir en 2 o 3 días." },
      { agri: "rosa", nombre: "Plátano hartón", categoria: "Verduras", precio: 2000, unidad: "kg", estado: "venta", arte: "platano", dias: 4, descripcion: "Plátano verde y pintón. Se vende por kilo o por racimo completo." },
      { agri: "marleny", nombre: "Papa criolla", categoria: "Verduras", precio: 4200, unidad: "kg", estado: "venta", arte: "papa", dias: 2, descripcion: "Papa criolla lavada y seleccionada, tamaño parejo." },
      { agri: "marleny", nombre: "Lechuga crespa", categoria: "Hortalizas", precio: 1500, unidad: "unidad", estado: "venta", arte: "lechuga", dias: 0, descripcion: "Lechuga cosechada el mismo día de la entrega." },
      { agri: "rosa", nombre: "Ramo de girasoles (10 tallos)", categoria: "Flores", precio: 15000, unidad: "unidad", estado: "venta", arte: "girasol", dias: 5, descripcion: "Girasoles de tallo largo para decoración o eventos." },
      { agri: "hernan", nombre: "Lombricompost (bulto 25 kg)", categoria: "Abonos y fertilizantes", precio: 18000, unidad: "unidad", estado: "venta", arte: "abono", dias: 6, descripcion: "Abono orgánico de lombriz roja californiana, cernido y seco." },
      { agri: "alirio", nombre: "Fríjol cargamanto", categoria: "Hortalizas", precio: 7000, unidad: "kg", estado: "venta", arte: "frijol", dias: 6, descripcion: "Fríjol rojo moteado, seco y limpio. Cosecha del mes pasado." },
      { agri: "rosa", nombre: "Mango tommy", categoria: "Frutas", precio: 3000, unidad: "kg", estado: "venta", arte: "mango", dias: 1, descripcion: "Mango maduro de árbol, dulce y sin fibra." },
      { agri: "alirio", nombre: "Cebolla cabezona roja", categoria: "Hortalizas", precio: null, unidad: "kg", estado: "exhibicion", arte: "cebolla", dias: 8, descripcion: "Próxima cosecha a mediados de diciembre. Puedes preguntar por cantidades." },
      { agri: "marleny", nombre: "Rosas rojas (docena)", categoria: "Flores", precio: 20000, unidad: "unidad", estado: "venta", arte: "rosas", dias: 3, descripcion: "Rosas de corte, botón grande, duración de 8 a 10 días." },
    ],
    comentarios: [
      { producto: 0, autor: "laura", texto: "¿Tiene disponibilidad de 5 kilos para el sábado?", horas: 26 },
      { producto: 0, autor: "alirio", texto: "Sí señora, para el sábado le tengo los 5 kilos. Llámeme y cuadramos la entrega.", horas: 25 },
      { producto: 1, autor: "laura", texto: "¿La mora es más para jugo o para mermelada?", horas: 1 },
    ],
    intereses: [{ producto: 2, comprador: "laura", horas: 50 }, { producto: 0, comprador: "laura", horas: 0.2 }],
    clave: "cosecha2026",
  };

  window.Datos = { normalizar, coincide, CATEGORIAS, DEPARTAMENTOS, ARTE_POR_CAT, EJEMPLOS, esc, fmt, soloCel, soloNum, miles, celularBonito, iniciales, corto, hace, artePorNombre, comprimirImagen };
})();
