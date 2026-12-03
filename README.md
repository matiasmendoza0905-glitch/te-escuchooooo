# TE ESCUCHO — Tu mundo, sin límites

Aplicación móvil inteligente de asistencia, orientación y acompañamiento por voz para personas ciegas y con discapacidad visual. **Escucha, comprende, pregunta, explica, confirma y acompaña** — no es un simple lanzador de comandos.

## Qué incluye esta entrega

### Experiencia y diseño premium
- Identidad morado/lavanda/turquesa/crema (`#49336D`, `#7655A6`, `#DCCCF5`, `#EDE4F8`, `#55BDB2`, `#BCE9E4`, `#FFF7EE`, `#35313D`), glassmorphism, fondo vivo con partículas.
- Logotipo original (oído + ondas de sonido) en bienvenida, cabecera y accesos, con animación de entrada por trazos.
- **Orbe central con estados**: reposo (respira), escuchando, pensando, hablando y alerta (cambia y vibra). Tócalo para interrumpir la voz o hablar.
- Diseño sonoro propio con WebAudio (abrir, escuchar, pensar, confirmar, alerta, éxito, volver) y vibraciones diferenciadas (confirmación, éxito, alerta, obstáculo). Todo regulable en Ajustes.
- Alto contraste claro y oscuro conservando la identidad, tamaño de texto x4, `prefers-reduced-motion` y modo “reducir movimiento”.

### Se usa solo con la voz (la función principal)
- **Habla desde el primer segundo:** al abrir la app saluda y dice las opciones numeradas (1 Leer, 2 Objetos, 3 Colores, 4 Mi casa, 5 Calle, 6 Mensajes, 7 Aprender, 8 Historial, 9 Ajustes, 10 Conversar). No hay pantallas de bienvenida ni de registro que tocar.
- **Bucle hablar → tono → escuchar:** después de cada respuesta suena un tono y la app escucha. El usuario contesta y la app entra, pregunta lo que falta y confirma con «sí/no» antes de acciones importantes (enviar, llamar, borrar, guardar).
- **Órdenes que funcionan en cualquier pantalla:** «menú», «opciones» (qué puedo decir aquí), «repite», «detente», «más despacio / más rápido», «sube / baja el volumen», «voz masculina / femenina», «modo guiado / independiente / experto», «emergencia», «duérmete», «cierra la aplicación». Los números del 1 al 10 llevan a cada opción desde cualquier sitio.
- **Cada pantalla se maneja hablando:** «cámara», «foto», «leer», «párrafos», «siguiente» · «es una silla» · «llévame a la cocina» → «llegué» (ruta paso a paso) · «registrar habitación» y «agregar contacto de emergencia» (asistentes por preguntas) · «dónde estoy», «regresar a casa», «busca una farmacia» · «para María» → dictado → «enviar» → «sí».
- **Si nadie responde**, insiste dos veces con calma y luego queda en reposo para no gastar batería; un toque en cualquier parte de la pantalla la despierta. Al volver a la app desde otra (mapas, llamada) saluda y sigue escuchando.
- **Android (APK):** usa la voz y el reconocedor nativos del teléfono (plugins `cordova-plugin-tts` y `cordova-plugin-speech-recognition`), así que habla y escucha sin ningún toque. **Navegador:** usa la Web Speech API; algunos navegadores (Chrome, Safari) bloquean la voz hasta el primer toque: en ese caso aparece una pantalla completa «Toca en cualquier lugar» y desde ahí todo sigue por voz. El reconocimiento de Chrome necesita internet.
- Cerebro local sin internet + backend de IA opcional (`/api/chat`) para la conversación libre; la clave nunca está en la app.

### Módulos funcionales (sin botones decorativos)
| Módulo | Función real |
|---|---|
| **Leer textos** | Cámara/galería → **OCR real con Tesseract.js (spa+eng)** en el dispositivo → lectura en voz alta, pausa/continuar/repetir, velocidad, lectura por párrafos anterior/siguiente, edición y guardado en historial. Si la foto no es clara, lo dice y pide otra. |
| **Reconocer objetos** | Cámara → análisis de imagen (colores por zonas, luz) con descripción hablada **sin inventar**: comunica incertidumbre y deja confirmar qué objeto cree el usuario. Integración IA visual documentada para el backend. |
| **Colores** | Paleta dominante con nombres en español, porcentajes, zonas (izquierda/centro/derecha) y combinaciones; cada color se puede escuchar. |
| **Mi espacio seguro** | Mapa del hogar: registrar habitaciones (nombre, tipo, referencias, muebles, entrada principal), conexiones entre ellas, **grafo visual + rutas habladas con búsqueda de caminos** (“llévame a la cocina”), “Ayúdame a salir” hasta la puerta principal, exploración con cámara, contactos de emergencia. Avisos de seguridad: nunca afirma que un camino está libre sin evidencia. |
| **Orientación exterior** | GPS en vivo (`watchPosition`) con precisión, distancia a casa guardada, lugares cercanos (Maps), búsqueda de lugares, compartir ubicación, destinos guardados, “quiero regresar a casa” y “¿cuánto falta?”. Con límites honestos del GPS. |
| **Mensajes** | Dictar por voz o escribir, escuchar antes de enviar, confirmación explícita, compartir con el menú nativo (WhatsApp/SMS/correo), copiar. |
| **Aprender** | Biblioteca narrada (primeros pasos, lectura con cámara, hogar, seguridad, audiolibro, privacidad) con reproducir/pausar/repetir/resumen y filtros por categoría. |
| **Historial** | Conversaciones, textos leídos, objetos, colores, exploraciones y mensajes; escuchar de nuevo, filtrar, eliminar y borrar todo. |
| **Ajustes** | Voz, idioma, velocidad, volumen, modo, contraste, texto, sonidos, vibración, escucha continua, permisos (micrófono/cámara/ubicación), emergencia, privacidad. |
| **Acceso** | Opcional: la app arranca directamente como invitado y hablando. Crear cuenta / iniciar sesión desde Ajustes o diciendo «crear cuenta» (necesita escribir correo y contraseña). |

### Datos y backend
PostgreSQL (Drizzle): usuarios, ajustes, habitaciones y conexiones del hogar, historial, destinos, contactos de emergencia y mensajes de chat, por propietario (cuenta o invitado). Sin conexión, todo se guarda en el dispositivo y la app sigue funcionando.

## Ejecutar y generar el APK (Apache Cordova)

`index.html`, `css/`, `js/`, `images/` y `config.xml` están juntos en la raíz (ya no hay carpeta `www/`), que es lo que piden los compiladores en línea que reciben un `.zip` (formato PhoneGap Build / VoltBuilder). `config.xml` ya declara los plugins de voz, permisos (`RECORD_AUDIO`, `CAMERA`, ubicación, vibración, internet), las consultas de Android 11+ para que el teléfono deje usar su reconocedor y su voz, y `MediaPlaybackRequiresUserAction=false` para que hable al abrir.

Con la línea de comandos de Cordova, que sí exige una carpeta `www/`:

```bash
npm install -g cordova
cordova create te-escucho com.teescucho.app "TE ESCUCHO"
# copia index.html, manifest.webmanifest, css/, js/ e images/ dentro de te-escucho/www/
# y reemplaza te-escucho/config.xml por el de este proyecto
cd te-escucho
cordova platform add android
cordova build android          # APK en platforms/android/app/build/outputs/apk/debug/
```

> **Honestidad técnica:** el reconocimiento automático de objetos por IA y la navegación visual en tiempo real requieren un servicio de visión en el backend o un modelo en el dispositivo (p. ej. ML Kit / ARCore cuando el teléfono lo soporta). Esta versión describe con fiabilidad colores, luz y zonas, pide confirmación al usuario y nunca simula precisión espacial. Ninguna función de esta app sustituye el bastón blanco, el perro guía ni la formación en orientación y movilidad.

## Estructura de la carpeta
```
config.xml              Proyecto Apache Cordova / Android
index.html              Página principal (abre la app)
manifest.webmanifest    PWA
css/tailwind.css        Utilidades compiladas (generado)
css/estilos.css         Sistema de diseño propio + accesibilidad
js/config.js            Servidor (apiBase), OCR y redirección de /api
js/vendor/react.min.js  React (librería)
js/app.js               Toda la app: interfaz, voz, cerebro conversacional (generado)
images/                 Poner aquí bienvenida.jpg (icono del manifiesto)
web-next/               Proyecto fuente Next.js/TypeScript + backend PostgreSQL
  src/app/page.tsx      Interfaz y bucle de voz (menú hablado, órdenes de cada pantalla)
  src/lib/voice.ts      Voz nativa (Cordova) o Web Speech, sonido y vibración
  src/lib/brain.ts      Cerebro conversacional, menú hablado, rutas del hogar, biblioteca
  src/app/api/          Backend: chat (IA opcional), data, health
  src/db/schema.ts      Esquema PostgreSQL
herramientas/build-www.mjs   Regenera js/ y css/ desde web-next/ tras cambiar el código
```
Abre `index.html` en el navegador (mejor Google Chrome). Sin servidor la app guarda todo en el dispositivo; para usar el backend, pon su URL en `apiBase` de `js/config.js`. Si editas `web-next/src`, regenera con `node herramientas/build-www.mjs` (requiere `npm i esbuild tailwindcss react react-dom` dentro de `herramientas/`). Al empaquetar el APK con un compilador en línea, puedes dejar fuera `web-next/` y `herramientas/`: no los necesita la app.

## Pruebas recomendadas antes de producción
Probar con usuarios con discapacidad visual y especialistas en accesibilidad y orientación/movilidad: TalkBack, dictado en distintos navegadores/WebView, OCR con documentos reales, GPS en exteriores, brillo bajo, gama media y el modo “reducir movimiento”.
