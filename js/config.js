/* Configuración de TE ESCUCHO (asistente: Sam).
   apiBase: URL del servidor con /api/data, /api/chat y /api/health (el backend Next.js de web-next/).
   Déjalo vacío para usar la app sin servidor: todo se guarda en el dispositivo.
   Ejemplo: apiBase: "https://mi-servidor.com" */
window.TE_CONFIG = {
  apiBase: "",
  tesseractSrc: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", // o "js/vendor/tesseract.min.js" para uso sin Internet

  /* Reconocimiento de objetos de Sam (TensorFlow.js, funciona en el teléfono).
     Se descarga la primera vez y queda guardado. Puedes dejarlo así o apuntar a copias locales. */
  tfSrc: "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js",
  cocoSrc: "https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js",
  mobilenetSrc: "https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js",
  cocoBase: "mobilenet_v2" // "lite_mobilenet_v2" = más rápido en móviles antiguos, pero menos preciso
};

/* Redirige las llamadas /api/... al servidor configurado */
(function () {
  var original = window.fetch.bind(window);
  window.fetch = function (url, opts) {
    if (typeof url === "string" && url.indexOf("/api/") === 0) {
      var base = (window.TE_CONFIG.apiBase || "").replace(/\/$/, "");
      if (!base) return Promise.reject(new Error("Sin servidor: modo local"));
      url = base + url;
    }
    return original(url, opts);
  };
})();
