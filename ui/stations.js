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
//   url     (opcional) stream directo conocido; se usa antes que la búsqueda

window.SR_GROUPS = [
  { id: "madrid", name: "Madrid · Información", icon: "📻" },
  { id: "musica", name: "Madrid · Musicales", icon: "🎵" },
  { id: "electronica", name: "Electrónica", icon: "🎛️" },
];

window.SR_STATIONS = [
  // ── Información y generalistas (Madrid / nacionales) ──
  { id: "ser",        g: "madrid", name: "Cadena SER",        tag: "Generalista", q: "SER", cc: "ES", must: ["ser"], not: ["catalunya","galicia","vigo","bilbao","sevilla","valencia","asturias","navarra","cantabria","aragon","murcia","malaga","zaragoza","coruna"], prefer: ["madrid","cadena ser"] },
  { id: "cope",       g: "madrid", name: "COPE",              tag: "Generalista", q: "COPE", cc: "ES", must: ["cope"], not: ["mas","catalunya","sevilla","valencia","bilbao","galicia"], prefer: ["madrid"] },
  { id: "ondacero",   g: "madrid", name: "Onda Cero",         tag: "Generalista", q: "Onda Cero", cc: "ES", must: ["onda cero"], not: ["catalunya","valencia","sevilla","galicia"], prefer: ["madrid"] },
  { id: "rne",        g: "madrid", name: "RNE Radio Nacional",tag: "Pública",     q: "Radio Nacional", cc: "ES", must: ["nacional"], not: ["exterior"], prefer: ["rne","madrid"] },
  { id: "esradio",    g: "madrid", name: "esRadio",           tag: "Generalista", q: "esRadio", cc: "ES", must: ["esradio"], prefer: ["madrid"] },
  { id: "ondamadrid", g: "madrid", name: "Onda Madrid",       tag: "Autonómica",  q: "Onda Madrid", cc: "ES", must: ["onda madrid"] },
  { id: "radio5",     g: "madrid", name: "Radio 5",           tag: "Noticias",    q: "Radio 5", cc: "ES", must: ["radio 5"], prefer: ["rne","todo noticias"] },
  { id: "radio3",     g: "madrid", name: "Radio 3",           tag: "Cultural",    q: "Radio 3", cc: "ES", must: ["radio 3"], not: ["extra"], prefer: ["rne"] },
  { id: "clasica",    g: "madrid", name: "Radio Clásica",     tag: "Clásica",     q: "Clasica", cc: "ES", must: ["clasica"], prefer: ["rne","radio clasica"] },
  { id: "marca",      g: "madrid", name: "Radio Marca",       tag: "Deportes",    q: "Radio Marca", cc: "ES", must: ["marca"], prefer: ["madrid"] },

  // ── Musicales (Madrid / nacionales) ──
  { id: "los40",      g: "musica", name: "LOS40",             tag: "Éxitos",      q: ["LOS40","Los 40"], cc: "ES", must: ["los40"], not: ["classic","urban","dance","country"], prefer: ["los40","los 40"] },
  { id: "los40c",     g: "musica", name: "LOS40 Classic",     tag: "80s-90s",     q: ["LOS40 Classic","Los 40 Classic"], cc: "ES", must: ["classic"] },
  { id: "los40u",     g: "musica", name: "LOS40 Urban",       tag: "Urbana",      q: ["LOS40 Urban","Los 40 Urban"], cc: "ES", must: ["urban"] },
  { id: "cadena100",  g: "musica", name: "Cadena 100",        tag: "Pop",         q: "Cadena 100", cc: "ES", must: ["100"], prefer: ["madrid"] },
  { id: "dial",       g: "musica", name: "Cadena Dial",       tag: "En español",  q: "Cadena Dial", cc: "ES", must: ["dial"] },
  { id: "europafm",   g: "musica", name: "Europa FM",         tag: "Pop",         q: "Europa FM", cc: "ES", must: ["europa"] },
  { id: "kissfm",     g: "musica", name: "KISS FM",           tag: "Pop-rock",    q: "Kiss FM", cc: "ES", must: ["kiss"] },
  { id: "rockfm",     g: "musica", name: "Rock FM",           tag: "Rock",        q: "Rock FM", cc: "ES", must: ["rock fm"] },
  { id: "hitfm",      g: "musica", name: "Hit FM",            tag: "Éxitos",      q: "Hit FM", cc: "ES", must: ["hit"] },
  { id: "megastar",   g: "musica", name: "Megastar FM",       tag: "Éxitos",      q: "Megastar", cc: "ES", must: ["megastar"] },
  { id: "melodia",    g: "musica", name: "Melodía FM",        tag: "Clásicos",    q: "Melod", cc: "ES", must: ["melodia"] },
  { id: "radiole",    g: "musica", name: "Radiolé",           tag: "Flamenco",    q: "Radiol", cc: "ES", must: ["radiole"] },
  { id: "vaughan",    g: "musica", name: "Vaughan Radio",     tag: "Inglés",      q: "Vaughan", cc: "ES", must: ["vaughan"] },

  // ── Electrónica ──
  { id: "los40dance", g: "electronica", name: "LOS40 Dance",       tag: "Dance",       q: ["LOS40 Dance","Los 40 Dance"], cc: "ES", must: ["los40","dance"] },
  { id: "locafm",     g: "electronica", name: "Loca FM",           tag: "House-Techno",q: "Loca FM", cc: "ES", must: ["loca"], prefer: ["madrid"] },
  { id: "ibizaglobal",g: "electronica", name: "Ibiza Global Radio",tag: "House",       q: "Ibiza Global", cc: null, must: ["ibiza global"] },
  { id: "ibizalive",  g: "electronica", name: "Ibiza Live Radio",  tag: "House",       q: "Ibiza Live", cc: null, must: ["ibiza live"] },
  { id: "pureibiza",  g: "electronica", name: "Pure Ibiza Radio",  tag: "Balearic",    q: "Pure Ibiza", cc: null, must: ["pure ibiza"] },
  { id: "radiofg",    g: "electronica", name: "Radio FG (París)",  tag: "House-Dance", q: "Radio FG", cc: "FR", must: ["fg"], not: ["chic","vintage","deep","underground"] },
  { id: "sunshine",   g: "electronica", name: "sunshine live",     tag: "Techno-Trance",q: "sunshine live", cc: "DE", must: ["sunshine"], prefer: ["sunshine live"] },
  { id: "groovesalad",g: "electronica", name: "SomaFM Groove Salad",tag: "Downtempo",  q: "Groove Salad", cc: null, must: ["groove salad"], url: "https://ice1.somafm.com/groovesalad-128-mp3" },
  { id: "beatblender",g: "electronica", name: "SomaFM Beat Blender",tag: "Deep house", q: "Beat Blender", cc: null, must: ["beat blender"], url: "https://ice1.somafm.com/beatblender-128-mp3" },
  { id: "defcon",     g: "electronica", name: "SomaFM DEF CON",    tag: "Electrónica", q: "DEF CON", cc: null, must: ["def con"], url: "https://ice1.somafm.com/defcon-128-mp3" },
  { id: "fluid",      g: "electronica", name: "SomaFM Fluid",      tag: "Liquid DnB",  q: "SomaFM Fluid", cc: null, must: ["fluid"], url: "https://ice1.somafm.com/fluid-128-mp3" },
  { id: "thetrip",    g: "electronica", name: "SomaFM The Trip",   tag: "Progressive", q: "SomaFM The Trip", cc: null, must: ["trip"], url: "https://ice1.somafm.com/thetrip-128-mp3" },
  { id: "spacestation",g:"electronica", name: "SomaFM Space Station",tag:"Ambient",    q: "Space Station Soma", cc: null, must: ["space station"], url: "https://ice1.somafm.com/spacestation-128-mp3" },
  { id: "cliqhop",    g: "electronica", name: "SomaFM cliqhop idm",tag: "IDM",         q: "cliqhop", cc: null, must: ["cliqhop"], url: "https://ice1.somafm.com/cliqhop-128-mp3" },
];

// Géneros rápidos para la pestaña Buscar
window.SR_GENRES = ["techno","house","deep house","trance","progressive","drum and bass","dubstep","ambient","chillout","lounge","minimal","electro","edm","dance","hardstyle","synthwave"];
