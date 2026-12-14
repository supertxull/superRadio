// Lista de emisoras de superRadio.
// Las URLs de los streams NO están fijadas a mano (cambian a menudo): la app las
// busca al arrancar en la base de datos abierta Radio Browser (radio-browser.info)
// y las guarda en caché. Si una emisora falla, prueba la siguiente coincidencia.
//
// Campos:
//   q       texto (o lista de textos) que se envía al buscador de Radio Browser
//   cc      código de país para filtrar (ES) o null para todo el mundo
//   must    palabras que deben aparecer en el nombre (sin tildes, minúsculas)
//   not     palabras que descartan una coincidencia
//   prefer  palabras que suben de puesto una coincidencia (p. ej. "madrid")
//   sub     subapartado dentro de la categoría (se muestra como encabezado)
//   url     (opcional) stream directo conocido; se usa antes que la búsqueda

window.SR_GROUPS = [
  { id: "nacional", name: "Nacionales", icon: "📻" },
  { id: "electronica", name: "Electrónica", icon: "🎛️" },
];

window.SR_STATIONS = [
  // ── Nacionales en castellano: información y generalistas ──
  { id: "ser",        g: "nacional", sub: "Información", name: "Cadena SER",        tag: "Generalista", q: "SER", cc: "ES", must: ["ser"], not: ["catalunya","galicia","vigo","bilbao","sevilla","valencia","asturias","navarra","cantabria","aragon","murcia","malaga","zaragoza","coruna"], prefer: ["madrid","cadena ser"] },
  { id: "cope",       g: "nacional", sub: "Información", name: "COPE",              tag: "Generalista", q: "COPE", cc: "ES", must: ["cope"], not: ["mas","catalunya","sevilla","valencia","bilbao","galicia"], prefer: ["madrid"] },
  { id: "ondacero",   g: "nacional", sub: "Información", name: "Onda Cero",         tag: "Generalista", q: "Onda Cero", cc: "ES", must: ["onda cero"], not: ["catalunya","valencia","sevilla","galicia"], prefer: ["madrid"] },
  { id: "rne",        g: "nacional", sub: "Información", name: "RNE Radio Nacional",tag: "Pública",     q: "Radio Nacional", cc: "ES", must: ["nacional"], not: ["exterior"], prefer: ["rne","madrid"] },
  { id: "esradio",    g: "nacional", sub: "Información", name: "esRadio",           tag: "Generalista", q: "esRadio", cc: "ES", must: ["esradio"], prefer: ["madrid"] },
  { id: "radio5",     g: "nacional", sub: "Información", name: "Radio 5",           tag: "Noticias",    q: "Radio 5", cc: "ES", must: ["radio 5"], prefer: ["rne","todo noticias"] },
  { id: "radio3",     g: "nacional", sub: "Información", name: "Radio 3",           tag: "Cultural",    q: "Radio 3", cc: "ES", must: ["radio 3"], not: ["extra"], prefer: ["rne"] },
  { id: "clasica",    g: "nacional", sub: "Información", name: "Radio Clásica",     tag: "Clásica",     q: "Clasica", cc: "ES", must: ["clasica"], prefer: ["rne","radio clasica"] },
  { id: "marca",      g: "nacional", sub: "Información", name: "Radio Marca",       tag: "Deportes",    q: "Radio Marca", cc: "ES", must: ["marca"], prefer: ["madrid"] },

  // ── Nacionales en castellano: musicales ──
  { id: "los40",      g: "nacional", sub: "Música", name: "LOS40",             tag: "Éxitos",      q: ["LOS40","Los 40"], cc: "ES", must: ["los40"], not: ["classic","urban","dance","country"], prefer: ["los40","los 40"] },
  { id: "los40c",     g: "nacional", sub: "Música", name: "LOS40 Classic",     tag: "80s-90s",     q: ["LOS40 Classic","Los 40 Classic"], cc: "ES", must: ["classic"] },
  { id: "los40u",     g: "nacional", sub: "Música", name: "LOS40 Urban",       tag: "Urbana",      q: ["LOS40 Urban","Los 40 Urban"], cc: "ES", must: ["urban"] },
  { id: "cadena100",  g: "nacional", sub: "Música", name: "Cadena 100",        tag: "Pop",         q: "Cadena 100", cc: "ES", must: ["100"], prefer: ["madrid"] },
  { id: "dial",       g: "nacional", sub: "Música", name: "Cadena Dial",       tag: "En español",  q: "Cadena Dial", cc: "ES", must: ["dial"] },
  { id: "europafm",   g: "nacional", sub: "Música", name: "Europa FM",         tag: "Pop",         q: "Europa FM", cc: "ES", must: ["europa"] },
  { id: "kissfm",     g: "nacional", sub: "Música", name: "KISS FM",           tag: "Pop-rock",    q: "Kiss FM", cc: "ES", must: ["kiss"] },
  { id: "rockfm",     g: "nacional", sub: "Música", name: "Rock FM",           tag: "Rock",        q: "Rock FM", cc: "ES", must: ["rock fm"] },
  { id: "hitfm",      g: "nacional", sub: "Música", name: "Hit FM",            tag: "Éxitos",      q: "Hit FM", cc: "ES", must: ["hit"] },
  { id: "megastar",   g: "nacional", sub: "Música", name: "Megastar FM",       tag: "Éxitos",      q: "Megastar", cc: "ES", must: ["megastar"] },
  { id: "melodia",    g: "nacional", sub: "Música", name: "Melodía FM",        tag: "Clásicos",    q: "Melod", cc: "ES", must: ["melodia"] },
  { id: "radiole",    g: "nacional", sub: "Música", name: "Radiolé",           tag: "Flamenco",    q: "Radiol", cc: "ES", must: ["radiole"] },

  // ── Electrónica ──
  { id: "los40dance", g: "electronica", sub: "España", name: "LOS40 Dance",       tag: "Dance",       q: ["LOS40 Dance","Los 40 Dance"], cc: "ES", must: ["los40","dance"] },
  { id: "locafm",     g: "electronica", sub: "España", name: "Loca FM",           tag: "House-Techno",q: "Loca FM", cc: "ES", must: ["loca"], prefer: ["madrid"] },
  { id: "ibizaglobal",g: "electronica", sub: "Ibiza", name: "Ibiza Global Radio",tag: "House",       q: "Ibiza Global", cc: null, must: ["ibiza global"] },
  { id: "ibizalive",  g: "electronica", sub: "Ibiza", name: "Ibiza Live Radio",  tag: "House",       q: "Ibiza Live", cc: null, must: ["ibiza live"] },
  { id: "pureibiza",  g: "electronica", sub: "Ibiza", name: "Pure Ibiza Radio",  tag: "Balearic",    q: "Pure Ibiza", cc: null, must: ["pure ibiza"] },
  { id: "radiofg",    g: "electronica", sub: "Europa", name: "Radio FG (París)",  tag: "House-Dance", q: "Radio FG", cc: "FR", must: ["fg"], not: ["chic","vintage","deep","underground"] },
  { id: "sunshine",   g: "electronica", sub: "Europa", name: "sunshine live",     tag: "Techno-Trance",q: "sunshine live", cc: "DE", must: ["sunshine"], prefer: ["sunshine live"] },
  { id: "groovesalad",g: "electronica", sub: "SomaFM (EE. UU.)", name: "SomaFM Groove Salad",tag: "Downtempo",  q: "Groove Salad", cc: null, must: ["groove salad"], url: "https://ice1.somafm.com/groovesalad-128-mp3" },
  { id: "beatblender",g: "electronica", sub: "SomaFM (EE. UU.)", name: "SomaFM Beat Blender",tag: "Deep house", q: "Beat Blender", cc: null, must: ["beat blender"], url: "https://ice1.somafm.com/beatblender-128-mp3" },
  { id: "defcon",     g: "electronica", sub: "SomaFM (EE. UU.)", name: "SomaFM DEF CON",    tag: "Electrónica", q: "DEF CON", cc: null, must: ["def con"], url: "https://ice1.somafm.com/defcon-128-mp3" },
  { id: "fluid",      g: "electronica", sub: "SomaFM (EE. UU.)", name: "SomaFM Fluid",      tag: "Liquid DnB",  q: "SomaFM Fluid", cc: null, must: ["fluid"], url: "https://ice1.somafm.com/fluid-128-mp3" },
  { id: "thetrip",    g: "electronica", sub: "SomaFM (EE. UU.)", name: "SomaFM The Trip",   tag: "Progressive", q: "SomaFM The Trip", cc: null, must: ["trip"], url: "https://ice1.somafm.com/thetrip-128-mp3" },
  { id: "spacestation",g:"electronica", sub: "SomaFM (EE. UU.)", name: "SomaFM Space Station",tag:"Ambient",    q: "Space Station Soma", cc: null, must: ["space station"], url: "https://ice1.somafm.com/spacestation-128-mp3" },
  { id: "cliqhop",    g: "electronica", sub: "SomaFM (EE. UU.)", name: "SomaFM cliqhop idm",tag: "IDM",         q: "cliqhop", cc: null, must: ["cliqhop"], url: "https://ice1.somafm.com/cliqhop-128-mp3" },
];

// Géneros rápidos para la pestaña Buscar
window.SR_GENRES = ["techno","house","deep house","trance","progressive","drum and bass","dubstep","ambient","chillout","lounge","minimal","electro","edm","dance","hardstyle","synthwave"];
