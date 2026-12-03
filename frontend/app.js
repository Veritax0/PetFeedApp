// Front del comedero de mascotas.
// Habla con el backend a través de /api (ver servidor.py), usando Basic Auth.

const urlApi = "/api";
const segundosRefrescoPeso = 5;
const cantidadLecturasGrafica = 60;
const segundosEsperaTag = 30;
const segundosRefrescoVisitas = 15;
// Todas las fechas se muestran en hora de Colombia, sin importar la zona del dispositivo.
// Colombia no tiene horario de verano: siempre es UTC-5.
const zonaHoraria = "America/Bogota";
const horasDesfaseColombia = -5;
const coloresMascotas = ["#2f7d5b", "#d08a2e", "#4a6fb5", "#b5517a", "#7a5fb0", "#3a9aa3", "#8a8f3a", "#c0563b"];

const estado = {
  credenciales: sessionStorage.getItem("credencialesComedero"),
  comederos: [],
  mascotas: [],
  comederoId: localStorage.getItem("comederoSeleccionado"),
  temporizadorPeso: null,
  temporizadorVisitas: null,
  calibracion: { tara: null, conPeso: null },
};

const $ = (selector) => document.querySelector(selector);

// ---------- Utilidades ----------

class ErrorApi extends Error {
  constructor(codigo, mensaje) {
    super(mensaje);
    this.codigo = codigo;
  }
}

async function llamarApi(metodo, ruta, cuerpo) {
  const opciones = {
    method: metodo,
    headers: { Authorization: `Basic ${estado.credenciales}`, Accept: "application/json" },
  };
  if (cuerpo !== undefined) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(cuerpo);
  }
  const respuesta = await fetch(urlApi + ruta, opciones);
  const texto = await respuesta.text();
  const datos = texto ? JSON.parse(texto) : null;
  if (!respuesta.ok) {
    if (respuesta.status === 401) cerrarSesion("Usuario o clave incorrectos.");
    throw new ErrorApi(respuesta.status, describirError(datos) || `Error ${respuesta.status}`);
  }
  return datos;
}

function describirError(datos) {
  if (!datos || !datos.detail) return null;
  if (typeof datos.detail === "string") return datos.detail;
  // Errores de validación de FastAPI: lista de {loc, msg}
  return datos.detail.map((d) => d.msg).join(". ");
}

// El backend guarda fechas en UTC; si llegan sin zona horaria se asume UTC.
function aFecha(texto) {
  if (!texto) return null;
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(texto) ? texto : texto + "Z");
}

function formatearFecha(fecha, opciones = {}) {
  return fecha.toLocaleString("es-CO", { timeZone: zonaHoraria, ...opciones });
}

function hace(fecha) {
  const segundos = Math.round((Date.now() - fecha.getTime()) / 1000);
  if (segundos < 60) return `hace ${Math.max(segundos, 0)} s`;
  if (segundos < 3600) return `hace ${Math.round(segundos / 60)} min`;
  if (segundos < 86400) return `hace ${Math.round(segundos / 3600)} h`;
  return formatearFecha(fecha);
}

function crear(etiqueta, atributos = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (clave.startsWith("on")) elemento.addEventListener(clave.slice(2), valor);
    else if (valor !== false && valor !== null && valor !== undefined) elemento.setAttribute(clave, valor);
  }
  for (const hijo of hijos) elemento.append(hijo);
  return elemento;
}

function mostrarMensaje(elemento, texto, tipo = "tenue") {
  elemento.textContent = texto;
  elemento.className = tipo;
}

const normalizarTag = (texto) => texto.trim().toUpperCase();
const tagEsValido = (texto) => /^[0-9A-F]{10}$/.test(texto);

// ---------- Sesión ----------

async function iniciarSesion(evento) {
  evento.preventDefault();
  const formulario = new FormData(evento.target);
  estado.credenciales = btoa(unescape(encodeURIComponent(`${formulario.get("usuario")}:${formulario.get("clave")}`)));
  const error = $("#errorLogin");
  error.hidden = true;
  try {
    await llamarApi("GET", "/comederos");
    sessionStorage.setItem("credencialesComedero", estado.credenciales);
    await abrirApp();
  } catch (e) {
    error.textContent = e.codigo === 401 ? "Usuario o clave incorrectos." : e.message;
    error.hidden = false;
  }
}

function cerrarSesion(mensaje) {
  sessionStorage.removeItem("credencialesComedero");
  estado.credenciales = null;
  clearInterval(estado.temporizadorPeso);
  clearInterval(estado.temporizadorVisitas);
  $("#pantallaApp").hidden = true;
  $("#pantallaLogin").hidden = false;
  const error = $("#errorLogin");
  error.textContent = mensaje || "";
  error.hidden = !mensaje;
}

async function abrirApp() {
  $("#pantallaLogin").hidden = true;
  $("#pantallaApp").hidden = false;
  await cargarComederos();
  await cargarMascotas();
  await actualizarPeso();
  clearInterval(estado.temporizadorPeso);
  estado.temporizadorPeso = setInterval(actualizarPeso, segundosRefrescoPeso * 1000);
  await actualizarVisitas();
  clearInterval(estado.temporizadorVisitas);
  estado.temporizadorVisitas = setInterval(actualizarVisitas, segundosRefrescoVisitas * 1000);
}

// ---------- Comederos ----------

async function cargarComederos() {
  estado.comederos = await llamarApi("GET", "/comederos");
  const selector = $("#selectComedero");
  selector.replaceChildren();
  const aviso = $("#avisoGeneral");

  if (estado.comederos.length === 0) {
    estado.comederoId = null;
    aviso.textContent = "Todavía no hay comederos registrados. Enciende el ESP32: el comedero aparece solo cuando envía su primer mensaje.";
    aviso.hidden = false;
    return;
  }
  aviso.hidden = true;

  for (const comedero of estado.comederos) {
    const texto = comedero.nombre ? `${comedero.nombre} (${comedero.id})` : `${comedero.id} · nuevo`;
    selector.append(crear("option", { value: comedero.id }, texto));
  }
  if (!estado.comederos.some((c) => c.id === estado.comederoId)) {
    estado.comederoId = estado.comederos[0].id;
  }
  selector.value = estado.comederoId;

  const nuevos = estado.comederos.filter((c) => c.esNuevo);
  if (nuevos.length) {
    aviso.replaceChildren(
      `Hay ${nuevos.length === 1 ? "un comedero nuevo sin nombre" : "comederos nuevos sin nombre"}. `,
      crear("button", { class: "secundario pequeno", onclick: renombrarComedero }, "Ponerle nombre al seleccionado"),
    );
    aviso.hidden = false;
  }
}

async function renombrarComedero() {
  const nombre = prompt("Nombre para este comedero (ej. Cocina):");
  if (!nombre || !nombre.trim()) return;
  try {
    await llamarApi("PATCH", `/comederos/${encodeURIComponent(estado.comederoId)}`, { nombre: nombre.trim() });
    await cargarComederos();
  } catch (e) {
    alert(e.message);
  }
}

function comederoActual() {
  return estado.comederos.find((c) => c.id === estado.comederoId);
}

async function cambiarComedero(evento) {
  estado.comederoId = evento.target.value;
  localStorage.setItem("comederoSeleccionado", estado.comederoId);
  estado.calibracion = { tara: null, conPeso: null };
  $("#valorTara").textContent = "";
  $("#valorConPeso").textContent = "";
  await cargarComederos();
  pintarMascotas();
  await actualizarPeso();
  await actualizarVisitas();
}

// ---------- Peso ----------

async function actualizarPeso() {
  if (!estado.comederoId) {
    $("#valorPeso").textContent = "—";
    $("#unidadPeso").textContent = "";
    $("#detallePeso").textContent = "Sin comedero seleccionado.";
    $("#graficaPeso").replaceChildren();
    return;
  }
  try {
    const ruta = `/comederos/${encodeURIComponent(estado.comederoId)}/lecturas?limite=${cantidadLecturasGrafica}`;
    const lecturas = await llamarApi("GET", ruta);
    pintarPeso(lecturas);
  } catch (e) {
    if (e.codigo !== 401) $("#detallePeso").textContent = `No se pudo leer el peso: ${e.message}`;
  }
}

function pintarPeso(lecturas) {
  const valor = $("#valorPeso");
  const unidad = $("#unidadPeso");
  const detalle = $("#detallePeso");

  if (lecturas.length === 0) {
    valor.textContent = "—";
    unidad.textContent = "";
    detalle.textContent = "El comedero aún no ha enviado lecturas de peso.";
    $("#graficaPeso").replaceChildren();
    return;
  }

  const ultima = lecturas[lecturas.length - 1];
  const calibrado = ultima.pesoGramos !== null;
  const fecha = aFecha(ultima.fecha);

  if (calibrado) {
    valor.textContent = Math.max(ultima.pesoGramos, 0).toLocaleString("es-CO", { maximumFractionDigits: 1 });
    unidad.textContent = "g";
  } else {
    valor.textContent = ultima.pesoCrudo.toLocaleString("es-CO");
    unidad.textContent = "crudo";
  }

  let texto = `Última lectura ${hace(fecha)}.`;
  if (Date.now() - fecha.getTime() > 2 * 60 * 1000) texto += " ⚠️ El comedero no envía datos desde hace rato.";
  if (!calibrado) texto += " La báscula no está calibrada: abre «Calibrar báscula» para ver gramos.";
  if (ultima.mascotaId) {
    const mascota = estado.mascotas.find((m) => m.id === ultima.mascotaId);
    texto += ` Comiendo ahora: ${mascota ? mascota.nombre : "mascota #" + ultima.mascotaId}.`;
  }
  detalle.textContent = texto;
  $("#panelCalibracion").open ||= !calibrado && !estado.panelCalibracionVisto;
  estado.panelCalibracionVisto = true;

  pintarGrafica(lecturas.map((l) => (calibrado ? l.pesoGramos : l.pesoCrudo)));
}

function pintarGrafica(valores) {
  const svg = $("#graficaPeso");
  const ancho = 300;
  const alto = 80;
  const margen = 6;
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const rango = maximo - minimo || 1;
  const puntos = valores.map((v, i) => {
    const x = valores.length === 1 ? ancho / 2 : (i / (valores.length - 1)) * ancho;
    const y = alto - margen - ((v - minimo) / rango) * (alto - 2 * margen);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const ns = "http://www.w3.org/2000/svg";
  const area = document.createElementNS(ns, "polygon");
  area.setAttribute("points", `0,${alto} ${puntos.join(" ")} ${ancho},${alto}`);
  area.setAttribute("fill", "#e3f1ea");
  const linea = document.createElementNS(ns, "polyline");
  linea.setAttribute("points", puntos.join(" "));
  linea.setAttribute("fill", "none");
  linea.setAttribute("stroke", "#2f7d5b");
  linea.setAttribute("stroke-width", "2");
  linea.setAttribute("vector-effect", "non-scaling-stroke");
  svg.replaceChildren(area, linea);
}

// ---------- Calibración ----------

async function leerPesoCrudo(destino, clave) {
  const etiqueta = $(destino);
  etiqueta.textContent = "leyendo…";
  try {
    const ruta = `/comederos/${encodeURIComponent(estado.comederoId)}/pesoCrudoPromedio?ultimasLecturas=10`;
    const datos = await llamarApi("GET", ruta);
    estado.calibracion[clave] = datos.pesoCrudoPromedio;
    etiqueta.textContent = `${Math.round(datos.pesoCrudoPromedio)} (promedio de ${datos.cantidadLecturas})`;
  } catch (e) {
    etiqueta.textContent = e.message;
  }
}

async function guardarCalibracion() {
  const mensaje = $("#mensajeCalibracion");
  const pesoReferencia = parseFloat($("#inputPesoReferencia").value);
  const { tara, conPeso } = estado.calibracion;
  if (tara === null || conPeso === null) return mostrarMensaje(mensaje, "Primero haz las dos lecturas.", "error");
  if (!(pesoReferencia > 0)) return mostrarMensaje(mensaje, "Escribe el peso del objeto en gramos.", "error");
  try {
    await llamarApi("POST", `/comederos/${encodeURIComponent(estado.comederoId)}/calibracion`, {
      lecturaTara: tara,
      lecturaConPeso: conPeso,
      pesoReferenciaGramos: pesoReferencia,
    });
    mostrarMensaje(mensaje, "Calibración guardada ✔", "exito");
    await actualizarPeso();
  } catch (e) {
    mostrarMensaje(mensaje, e.message, "error");
  }
}

// ---------- Mascotas ----------

async function cargarMascotas() {
  estado.mascotas = await llamarApi("GET", "/mascotas");
  pintarMascotas();
  llenarSelectorMascotasVisitas();
}

function pintarMascotas() {
  const lista = $("#listaMascotas");
  if (estado.mascotas.length === 0) {
    lista.replaceChildren(crear("p", { class: "vacio" }, "Aún no hay mascotas registradas."));
    return;
  }
  const comedero = comederoActual();
  lista.replaceChildren(...estado.mascotas.map((mascota) => pintarMascota(mascota, comedero)));
}

function pintarMascota(mascota, comedero) {
  const autorizada = comedero ? comedero.mascotaIds.includes(mascota.id) : false;
  const fecha = aFecha(mascota.fechaRegistro);

  const casilla = crear("input", {
    type: "checkbox",
    checked: autorizada ? "checked" : false,
    disabled: comedero ? false : "disabled",
    onchange: (e) => cambiarAutorizacion(mascota.id, e.target.checked, e.target),
  });

  const tags = mascota.tags.length
    ? mascota.tags.map((tag) =>
        crear("span", { class: `tag${tag.activo ? "" : " inactivo"}` },
          tag.tagHex,
          crear("button", {
            class: tag.activo ? "peligro" : "secundario",
            title: tag.activo ? "Desactivar este tag" : "Volver a activar este tag",
            onclick: () => cambiarEstadoTag(tag.id, !tag.activo),
          }, tag.activo ? "desactivar" : "activar")))
    : [crear("span", { class: "tenue pequeno" }, "Sin tag: no podrá abrir la puerta.")];

  const inputTag = crear("input", { placeholder: "Nuevo tag", maxlength: "10" });
  const agregarTag = crear("div", { class: "agregarTag" },
    inputTag,
    crear("button", { class: "secundario pequeno", onclick: () => leerTagDelSensor(inputTag) }, "Leer"),
    crear("button", { class: "pequeno", onclick: () => agregarTagAMascota(mascota.id, inputTag.value) }, "Agregar"));

  return crear("article", { class: "mascota" },
    crear("div", { class: "cabeceraMascota" },
      crear("h3", {}, `🐶 ${mascota.nombre}`),
      crear("label", { class: "check" }, casilla,
        comedero ? `Puede comer en ${comedero.nombre || comedero.id}` : "Sin comedero")),
    crear("p", { class: "tenue pequeno" }, `Registrada el ${fecha ? formatearFecha(fecha, { day: "numeric", month: "numeric", year: "numeric" }) : "—"} · id ${mascota.id}`),
    crear("div", { class: "tags" }, ...tags),
    agregarTag);
}

async function cambiarAutorizacion(mascotaId, autorizar, casilla) {
  casilla.disabled = true;
  const ruta = `/comederos/${encodeURIComponent(estado.comederoId)}/mascotas/${mascotaId}`;
  try {
    await llamarApi(autorizar ? "PUT" : "DELETE", ruta);
    await cargarComederos();
  } catch (e) {
    alert(e.message);
  }
  pintarMascotas();
}

async function cambiarEstadoTag(tagId, activo) {
  try {
    await llamarApi("PATCH", `/tags/${tagId}`, { activo });
    await cargarMascotas();
  } catch (e) {
    alert(e.message);
  }
}

async function agregarTagAMascota(mascotaId, texto) {
  const tagHex = normalizarTag(texto);
  if (!tagEsValido(tagHex)) return alert("El tag debe tener 10 caracteres hexadecimales (0-9, A-F).");
  try {
    await llamarApi("POST", `/mascotas/${mascotaId}/tags`, { tagHex });
    await cargarMascotas();
  } catch (e) {
    alert(e.message);
  }
}

// Espera a que alguien acerque un tag desconocido al lector del comedero seleccionado.
async function leerTagDelSensor(input, etiquetaEstado) {
  if (!estado.comederoId) return alert("No hay comedero seleccionado.");
  const avisar = (texto) => (etiquetaEstado ? (etiquetaEstado.textContent = texto) : null);
  const inicio = Date.now();
  input.disabled = true;
  input.value = "";
  input.placeholder = "Acerca el tag…";
  avisar(`Acerca el tag al lector del comedero (esperando ${segundosEsperaTag} s)…`);
  try {
    while (Date.now() - inicio < segundosEsperaTag * 1000) {
      // Solo se aceptan tags leídos después de pulsar el botón.
      const segundos = Math.max(1, Math.ceil((Date.now() - inicio) / 1000) + 1);
      const ruta = `/tags/pendiente?segundos=${segundos}&comederoId=${encodeURIComponent(estado.comederoId)}`;
      const pendiente = await llamarApi("GET", ruta);
      if (pendiente && pendiente.tagHex) {
        input.value = pendiente.tagHex;
        avisar(`Tag leído: ${pendiente.tagHex}`);
        return pendiente.tagHex;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    avisar("No se detectó ningún tag nuevo. Si el tag ya está registrado a otra mascota, no aparecerá aquí.");
  } catch (e) {
    avisar(e.message);
  } finally {
    input.disabled = false;
    input.placeholder = "Ej: 04A1B2C3D4";
  }
  return null;
}

async function guardarMascota(evento) {
  evento.preventDefault();
  const formularioHtml = evento.target;
  const formulario = new FormData(formularioHtml);
  const mensaje = $("#mensajeMascota");
  const nombre = formulario.get("nombre").trim();
  const tagHex = normalizarTag(formulario.get("tagHex") || "");
  const autorizar = formulario.get("autorizar") === "on";

  if (!nombre) return mostrarMensaje(mensaje, "Escribe un nombre.", "error");
  if (tagHex && !tagEsValido(tagHex)) {
    return mostrarMensaje(mensaje, "El tag debe tener 10 caracteres hexadecimales (0-9, A-F).", "error");
  }
  const duena = estado.mascotas.find((m) => m.tags.some((t) => t.tagHex === tagHex));
  if (duena) return mostrarMensaje(mensaje, `Ese tag ya pertenece a ${duena.nombre}.`, "error");

  const boton = formularioHtml.querySelector("button[type=submit]");
  boton.disabled = true;
  const pasosFallidos = [];
  try {
    const mascota = await llamarApi("POST", "/mascotas", { nombre });
    if (tagHex) {
      try {
        await llamarApi("POST", `/mascotas/${mascota.id}/tags`, { tagHex });
      } catch (e) {
        pasosFallidos.push(`no se pudo registrar el tag (${e.message})`);
      }
    }
    if (autorizar && estado.comederoId) {
      try {
        await llamarApi("PUT", `/comederos/${encodeURIComponent(estado.comederoId)}/mascotas/${mascota.id}`);
      } catch (e) {
        pasosFallidos.push(`no se pudo autorizar en el comedero (${e.message})`);
      }
    }
    if (pasosFallidos.length) {
      mostrarMensaje(mensaje, `${mascota.nombre} se creó, pero ${pasosFallidos.join(" y ")}. Puedes corregirlo en la lista.`, "error");
    } else {
      mostrarMensaje(mensaje, `${mascota.nombre} quedó registrada ✔`, "exito");
      formularioHtml.reset();
      $("#estadoLecturaTag").textContent = "";
    }
    await cargarComederos();
    await cargarMascotas();
  } catch (e) {
    mostrarMensaje(mensaje, e.message, "error");
  } finally {
    boton.disabled = false;
  }
}


// ---------- Visitas (sesiones de comida) ----------

function colorDeMascota(mascotaId) {
  const posicion = estado.mascotas.findIndex((m) => m.id === mascotaId);
  return coloresMascotas[(posicion >= 0 ? posicion : mascotaId) % coloresMascotas.length];
}

function nombreDeMascota(mascotaId) {
  const mascota = estado.mascotas.find((m) => m.id === mascotaId);
  return mascota ? mascota.nombre : `Mascota #${mascotaId}`;
}

function llenarSelectorMascotasVisitas() {
  const selector = $("#selectMascotaVisitas");
  const valorActual = selector.value;
  selector.replaceChildren(crear("option", { value: "" }, "Todas las mascotas"),
    ...estado.mascotas.map((m) => crear("option", { value: m.id }, m.nombre)));
  selector.value = estado.mascotas.some((m) => String(m.id) === valorActual) ? valorActual : "";
}

// Clave del día en hora de Colombia (AAAA-MM-DD), para agrupar las visitas por día.
const formatoDiaColombia = new Intl.DateTimeFormat("en-CA", {
  timeZone: zonaHoraria, year: "numeric", month: "2-digit", day: "2-digit",
});
function claveDia(fecha) {
  return formatoDiaColombia.format(fecha);
}

// Medianoche en Colombia de hace `diasAtras` días, como instante real (Date).
function medianocheColombia(diasAtras = 0) {
  const ahoraEnColombia = new Date(Date.now() + horasDesfaseColombia * 3600 * 1000);
  return new Date(Date.UTC(
    ahoraEnColombia.getUTCFullYear(), ahoraEnColombia.getUTCMonth(), ahoraEnColombia.getUTCDate() - diasAtras,
    -horasDesfaseColombia,
  ));
}

function formatearDuracion(milisegundos) {
  const segundos = Math.max(0, Math.round(milisegundos / 1000));
  if (segundos < 60) return `${segundos} s`;
  const minutos = Math.floor(segundos / 60);
  return `${minutos} min ${segundos % 60} s`;
}

async function actualizarVisitas() {
  if (!estado.comederoId) {
    $("#resumenVisitas").textContent = "Sin comedero seleccionado.";
    $("#graficaVisitas").replaceChildren();
    $("#cuerpoVisitas").replaceChildren();
    return;
  }
  const dias = parseInt($("#selectDiasVisitas").value, 10);
  const mascotaId = $("#selectMascotaVisitas").value;
  const desde = medianocheColombia(dias - 1);
  const parametros = new URLSearchParams({ desde: desde.toISOString(), limite: "2000" });
  if (mascotaId) parametros.set("mascotaId", mascotaId);
  try {
    const sesiones = await llamarApi("GET", `/comederos/${encodeURIComponent(estado.comederoId)}/sesiones?${parametros}`);
    pintarVisitas(sesiones, desde, dias);
  } catch (e) {
    if (e.codigo !== 401) $("#resumenVisitas").textContent = `No se pudieron cargar las visitas: ${e.message}`;
  }
}

function pintarVisitas(sesiones, desde, dias) {
  // Días del rango, del más antiguo al más reciente.
  const listaDias = [];
  for (let i = 0; i < dias; i++) {
    // Mediodía de cada día en Colombia, para que las etiquetas no se corran de día.
    listaDias.push(new Date(desde.getTime() + (i * 24 + 12) * 3600 * 1000));
  }
  const conteo = new Map(listaDias.map((d) => [claveDia(d), new Map()]));
  const gramosPorDia = new Map();
  let gramosTotales = 0;
  for (const sesion of sesiones) {
    const clave = claveDia(aFecha(sesion.inicio));
    if (!conteo.has(clave)) continue;
    const porMascota = conteo.get(clave);
    porMascota.set(sesion.mascotaId, (porMascota.get(sesion.mascotaId) || 0) + 1);
    if (sesion.consumoGramos !== null && sesion.consumoGramos > 0) {
      gramosPorDia.set(clave, (gramosPorDia.get(clave) || 0) + sesion.consumoGramos);
      gramosTotales += sesion.consumoGramos;
    }
  }

  // Resumen
  const hoy = conteo.get(claveDia(new Date()));
  const visitasHoy = hoy ? [...hoy.values()].reduce((a, b) => a + b, 0) : 0;
  let resumen = `${sesiones.length} visita${sesiones.length === 1 ? "" : "s"} en los últimos ${dias} días · ${visitasHoy} hoy`;
  if (gramosTotales > 0) resumen += ` · ${Math.round(gramosTotales)} g consumidos`;
  if (sesiones.length === 0) resumen = `No hay visitas registradas en los últimos ${dias} días.`;
  $("#resumenVisitas").textContent = resumen;

  // Gráfica de barras apiladas por mascota
  const maximo = Math.max(1, ...[...conteo.values()].map((m) => [...m.values()].reduce((a, b) => a + b, 0)));
  const columnas = listaDias.map((dia) => {
    const clave = claveDia(dia);
    const porMascota = conteo.get(clave);
    const total = [...porMascota.values()].reduce((a, b) => a + b, 0);
    const gramos = gramosPorDia.get(clave);
    const detalle = [...porMascota.entries()].map(([id, n]) => `${nombreDeMascota(id)}: ${n}`).join(", ");
    const titulo = `${formatearFecha(dia, { weekday: "long", day: "numeric", month: "short" })}: ${total} visita(s)`
      + (detalle ? ` (${detalle})` : "") + (gramos ? ` · ${Math.round(gramos)} g` : "");
    const pila = crear("div", { class: "pilaBarras", style: `height:${(total / maximo) * 85}%` },
      ...[...porMascota.entries()].map(([id, n]) =>
        crear("div", { style: `height:${(n / total) * 100}%;background:${colorDeMascota(id)}` })));
    return crear("div", { class: "columnaDia", title: titulo },
      crear("span", { class: "numeroDia" }, total ? String(total) : ""), pila);
  });
  const etiquetas = crear("div", { class: "etiquetasDias" }, ...listaDias.map((dia) =>
    crear("span", {}, dias <= 14
      ? formatearFecha(dia, { weekday: "short", day: "numeric" })
      : (Number(claveDia(dia).slice(8)) % 5 === 1 ? String(Number(claveDia(dia).slice(8))) : ""))));
  const grafica = $("#graficaVisitas");
  grafica.replaceChildren(...columnas);
  grafica.nextElementSibling?.classList.contains("etiquetasDias") && grafica.nextElementSibling.remove();
  grafica.after(etiquetas);

  // Leyenda
  const idsPresentes = [...new Set(sesiones.map((s) => s.mascotaId))];
  $("#leyendaVisitas").replaceChildren(...idsPresentes.map((id) =>
    crear("span", {}, crear("i", { style: `background:${colorDeMascota(id)}` }), nombreDeMascota(id))));

  // Tabla de últimas visitas (vienen de la más reciente a la más antigua)
  const filas = sesiones.slice(0, 30).map((sesion) => {
    const inicio = aFecha(sesion.inicio);
    const fin = aFecha(sesion.fin || sesion.ultimaDeteccion);
    const enCurso = !sesion.fin;
    return crear("tr", {},
      crear("td", {}, crear("i", { style: `display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${colorDeMascota(sesion.mascotaId)}` }), nombreDeMascota(sesion.mascotaId)),
      crear("td", {}, formatearFecha(inicio, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })),
      crear("td", enCurso ? { class: "enCurso" } : {}, enCurso ? "comiendo ahora" : formatearDuracion(fin - inicio)),
      crear("td", {}, sesion.consumoGramos === null ? "—" : `${Math.max(0, sesion.consumoGramos)} g`));
  });
  $("#cuerpoVisitas").replaceChildren(...(filas.length ? filas
    : [crear("tr", {}, crear("td", { colspan: "4", class: "vacio" }, "Sin visitas todavía."))]));
}

// ---------- Arranque ----------

$("#formLogin").addEventListener("submit", iniciarSesion);
$("#botonSalir").addEventListener("click", () => cerrarSesion());
$("#selectComedero").addEventListener("change", cambiarComedero);
$("#botonActualizarPeso").addEventListener("click", actualizarPeso);
$("#botonActualizarMascotas").addEventListener("click", async () => { await cargarComederos(); await cargarMascotas(); });
$("#botonLeerTara").addEventListener("click", () => leerPesoCrudo("#valorTara", "tara"));
$("#botonLeerConPeso").addEventListener("click", () => leerPesoCrudo("#valorConPeso", "conPeso"));
$("#botonGuardarCalibracion").addEventListener("click", guardarCalibracion);
$("#formMascota").addEventListener("submit", guardarMascota);
$("#selectDiasVisitas").addEventListener("change", actualizarVisitas);
$("#selectMascotaVisitas").addEventListener("change", actualizarVisitas);
$("#botonLeerTag").addEventListener("click", () => leerTagDelSensor($("#inputTagNuevo"), $("#estadoLecturaTag")));

if (estado.credenciales) {
  abrirApp().catch(() => cerrarSesion());
}
