/* Configuración de TE ESCUCHO.
   apiBase: URL del servidor con /api/data, /api/chat y /api/health (el backend Next.js de web-next/).
   Déjalo vacío para usar la app sin servidor: todo se guarda en el dispositivo.
   Ejemplo: apiBase: "https://mi-servidor.com" */
window.TE_CONFIG = {
  apiBase: "",
  tesseractSrc: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js" // o "js/vendor/tesseract.min.js" para uso sin Internet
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
