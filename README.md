# superRadio

Radio online **portable** para Windows 10/11 (un solo `.exe`, sin instalador), hecha con [Tauri 2](https://tauri.app) + HTML/JS.

- Emisoras principales de Madrid (información y musicales) y una sección de **electrónica** (LOS40 Dance, Loca FM, Ibiza Global, Pure Ibiza, Radio FG, sunshine live, SomaFM…).
- Buscador mundial por nombre o género (techno, house, trance, drum and bass, ambient…) sobre el directorio abierto [Radio Browser](https://www.radio-browser.info).
- Favoritas, temporizador de apagado, atajos de teclado, controles multimedia de Windows.
- Si un stream falla, prueba automáticamente otra fuente; con ⇄ (o clic derecho) eliges fuente o pegas una URL.

## Compilar
Cada `push` a `main` compila en GitHub Actions → pestaña **Actions** → artefacto `superRadio-portable`.
Con una etiqueta `v1.0.0` se publica además un *release* con el zip.

## Probar sin compilar
Abre `ui/index.html` con Edge o Chrome.

## Estructura
- `ui/` interfaz (index.html, styles.css, app.js, `stations.js` = lista de emisoras editable)
- `src-tauri/` envoltorio de escritorio
