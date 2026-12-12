# Teclea

App personal para aprender a tocar la organeta **Yamaha PSR-E283**: las notas caen hacia un teclado
de 61 teclas y la app comprueba lo que tocas.

El PSR-E283 no tiene USB ni MIDI, así que la entrada principal será el **audio** del teclado
(cable desde PHONES/OUTPUT a la entrada de línea del PC, o micrófono). MIDI USB y el teclado del
ordenador también estarán disponibles.

## Requisitos

- Node.js 20 o superior (probado con Node 24).
- Para la app de escritorio (Tauri 2), además:
  - **Rust**: instálalo desde <https://rustup.rs> (en Windows, `rustup-init.exe`).
  - **Microsoft C++ Build Tools** con la carga de trabajo "Desarrollo para el escritorio con C++"
    (el instalador de Rust te lo ofrece).
  - **WebView2**: ya viene con Windows 11.

## Instalar

`npm run tauri build` crea el instalador `Teclea_1.2.0_x64-setup.exe` (en
`<CARGO_TARGET_DIR>/release/bundle/nsis/`). Cómo instalarlo en otro PC, la primera prueba con el
PSR-E283 y cómo preparar un PC para desarrollar: [INSTALAR.md](INSTALAR.md).

## Comandos

```powershell
npm install          # dependencias
npm run dev          # versión web en http://localhost:1420 (Chrome/Edge)
npm test             # tests (Vitest)
npm run lint         # ESLint
npm run build        # compila la parte web en dist/
npm run tauri dev    # app de escritorio (necesita Rust)
npm run tauri build  # instalador .msi / .exe (necesita Rust)
```

## Estructura

```
src/
  core/music/   teoría de notas y del teclado de 61 teclas
  core/song/    modelo de canción, importadores MIDI y MusicXML (.musicxml/.xml/.mxl),
                ajuste al rango del teclado y canciones de ejemplo
  core/transport/ reloj de reproducción (velocidad, saltos, bucle) y programador de notas
  render/       notas que caen sobre el teclado (PixiJS / WebGL) y su geometría
  audio/        sonido de piano (Tone.js)
  playback/     motor que une transporte, programador y sonido
  core/practice/ sesión de práctica: modos Espera y Ritmo, manos, aciertos, fallos y puntuación
  practice/     controlador que une la práctica con las entradas, el motor y el detector
  core/sheet/   partitura MusicXML generada a partir de las notas (para canciones MIDI)
  core/progress/ rachas, días practicados y resumen por canción
  state/        estado de la app (Zustand): biblioteca, ajustes, práctica y progreso
  storage/      base de datos local (IndexedDB con Dexie): canciones importadas e historial
  progress/     contador del tiempo practicado y de las notas acertadas
  input/        entradas de notas: audio del PSR-E283 (cable o micrófono), teclado del PC,
                ratón o táctil y MIDI (Web MIDI), unidas en un centro común
  audio-detect/ reconocimiento de notas por audio: FFT, espectro en semitonos, huellas de
                cada tecla, separación de acordes (NMF), detector y calibración
  ui/           componentes de interfaz
src-tauri/      envoltorio de escritorio (Rust)
```

## Practicar

- **Espera**: la canción se para en cada nota hasta que la tocas. Importa el orden, no el ritmo.
- **Ritmo**: la canción sigue; cada nota se puntúa (Perfecto < 50 ms, Bien < 100 ms, margen de ±200 ms).
- **Escuchar**: la app lo toca todo.
- Elige qué mano practicas: la otra la toca la app y sus notas se ven tenues. Al terminar verás la
  precisión, las estrellas y si has batido tu marca.

## Biblioteca, progreso y partitura

- Las canciones importadas se guardan en el equipo (IndexedDB) junto con el papel de cada pista, y
  Teclea abre la última canción que tenías. Se pueden quitar desde la biblioteca.
- **Progreso** (arriba a la derecha): racha de días, tiempo de hoy y de la semana, gráfica de las dos
  últimas semanas, mejor y última precisión de cada canción e historial de las últimas veces.
- **Vista** (barra de reproducción): _Notas_, _Las dos_ o _Partitura_. La partitura usa el MusicXML
  original si lo importaste; para MIDI se genera una a partir de las notas. Marca el compás que suena y
  pulsando un compás saltas a él.
- **Ajustes**: volumen del piano, metrónomo, clics en la cuenta atrás, atajos de teclado y borrar el
  progreso.

## Perfiles y modo «Aprende»

- **Perfiles:** al abrir Teclea con varios perfiles aparece «¿Quién va a tocar?». Cada perfil tiene su
  racha, su progreso, sus récords y sus estrellas; las canciones y la calibración son para todos.
- **Aprende** (botón en la cabecera; los perfiles infantiles entran directamente): 16 lecciones en 5
  unidades para niños de 6 a 10 años que empiezan desde cero.
  1. El teclado: blancas y negras, grupos de 2 y 3, dónde está Do.
  2. Las notas: Do Re Mi, Fa y Sol, La y Si, los números de los dedos.
  3. Leer partituras: el pentagrama, la clave de Sol y la clave de Fa.
  4. Ritmo y teclas negras: negra, blanca y redonda; sostenidos y bemoles.
  5. Las dos manos: la mano izquierda, manos por turnos, las dos a la vez y melodía con bajo.
- Cada lección se supera con 1 a 3 estrellas y desbloquea la siguiente. Se juega con el teclado de
  verdad (por audio o MIDI), con el del ordenador o pulsando el teclado de la pantalla.
- **Mis canciones:** las canciones fáciles se abren en modo Espera al 80 %. Las que tienen dos manos
  se pueden tocar con la derecha, con la izquierda o con las dos.

## Dónde conseguir canciones

Teclea abre MIDI (.mid) y MusicXML (.musicxml, .xml, .mxl). Para aprender van mejor las partituras
MusicXML de piano a dos pentagramas: traen las manos separadas y, a veces, los dedos.

- [MuseScore.com](https://musescore.com): la mayor colección. Con una cuenta gratuita se descargan en
  MusicXML o MIDI las partituras de **dominio público** y las originales de sus autores (hay un límite
  diario); el resto pide la suscripción Pro. Busca «easy piano» o «piano fácil».
- [OpenScore](https://openscore.cc): partituras de dominio público pasadas a MusicXML, libres para
  cualquier uso.
- [Mutopia Project](https://www.mutopiaproject.org): música clásica libre en MIDI y PDF; más de un
  tercio de las obras son para piano.
- [IMSLP](https://imslp.org): la mayor biblioteca de partituras de dominio público, casi todo en PDF
  (algunas obras traen MusicXML).
- [Proyecto Gutenberg](https://www.gutenberg.org): partituras en MusicXML, MIDI y PDF.

Consejos:

- Si un MIDI trae muchos instrumentos, quita las pistas que sobren en «Pistas y manos».
- Un PDF se puede pasar a MusicXML con MuseScore Studio (Importar PDF) o con Audiveris.
- Las canciones modernas tienen derechos de autor: úsalas solo para tu práctica personal.

## Escuchar el PSR-E283 por audio

1. Conecta la salida **PHONES/OUTPUT** del teclado a la entrada de línea (o de micrófono) del PC con
   un cable jack 6,3 mm → 3,5 mm. También vale un micrófono, aunque es menos fiable.
2. En Teclea: **Entrada** (arriba a la derecha) → _Tu Yamaha PSR-E283_ → activa «Escuchar mi teclado
   por audio» y elige la entrada.
3. Pulsa **Calibrar**: mide el ruido, la afinación, la huella de cada tecla (21 o 61) y la latencia.
   Sin calibrar funciona con huellas genéricas, pero falla más en acordes con octavas.

Si Windows no deja usar el audio: _Configuración › Privacidad y seguridad › Micrófono_ y permite el
acceso a las aplicaciones de escritorio.

## Plan de trabajo

| Fase | Contenido                                                               |
| ---- | ----------------------------------------------------------------------- |
| 0    | Base: Vite, React, TypeScript, Tailwind, Vitest, Tauri                  |
| 1    | Canciones: importar MIDI y MusicXML, reproducción con sonido            |
| 2    | Notas que caen (PixiJS) sobre el teclado de 61 teclas                   |
| 3    | Entradas: teclado del PC y MIDI USB                                     |
| 4    | Audio del PSR-E283: cable o micrófono, calibración y detección de notas |
| 5    | Práctica: modos Espera y Ritmo, manos separadas, puntuación             |
| 6    | Biblioteca, progreso, vista de partitura, pulido                        |
| 7    | Instalador para Windows (NSIS), seguridad (CSP) y versión 1.0.0         |
| 8    | Perfiles, modo «Aprende» para niños y 9 canciones nuevas                |
| 9    | «Aprende»: unidad «Las dos manos» y canciones a dos manos               |

Las ideas para seguir mejorando están en [MEJORAS.md](MEJORAS.md).

El prototipo interactivo de la interfaz está en `teclea-prototipo.html`.
