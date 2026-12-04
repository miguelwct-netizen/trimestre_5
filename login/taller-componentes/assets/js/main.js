/**
 * Orquestador principal de la SPA basada en componentes.
 * - Importa y registra los Web Components.
 * - Enruta por hash (#/login, #/register, #/forgot, #/reset).
 * - Escucha eventos compuestos (navigate, form-submit, form-cancel).
 * - Aplica la validación compartida y gestiona peticiones cancelables.
 */

import "./components/HeaderComponent.js";
import "./components/AuthForm.js";
import { validateForm } from "./validation.js";

const VIEWS = ["login", "register", "forgot", "reset"];
let activeController = null;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}

function init() {
  const appContainer = document.getElementById("app-container");
  const header = document.getElementById("app-header");
  const preloader = document.getElementById("preloader");

  console.info("Aplicación basada en componentes iniciada");

  document.addEventListener("navigate", (event) => {
    const view = event.detail && event.detail.view;
    if (!VIEWS.includes(view)) {
      return;
    }
    if (readHash() === view) {
      renderView(view);
    } else {
      location.hash = "#/" + view;
    }
  });

  window.addEventListener("hashchange", () => renderView(readHash()));

  document.addEventListener("form-cancel", () => {
    if (activeController) {
      activeController.abort("user-cancel");
    }
  });

  document.addEventListener("form-submit", (event) => {
    onSubmit(event, appContainer, preloader);
  });

  renderView(readHash());

  function renderView(view) {
    if (activeController) {
      activeController.abort("navigation");
      activeController = null;
    }

    header.setAttribute("active", view);

    let authForm = document.getElementById("auth-form");
    if (!authForm) {
      authForm = document.createElement("auth-form");
      authForm.id = "auth-form";
      appContainer.appendChild(authForm);
    }
    authForm.setAttribute("type", view);

    setPreloader(false, preloader);
    document.title = "Taller de Componentes · " + view;
  }
}

function readHash() {
  const raw = (location.hash || "").replace(/^#\/?/, "").toLowerCase();
  return VIEWS.includes(raw) ? raw : "login";
}

function onSubmit(event, appContainer, preloader) {
  const detail = event.detail || {};
  const target = event.target;
  const component =
    target && target.matches && target.matches("auth-form")
      ? target
      : appContainer.querySelector("auth-form");

  if (!component || !detail.formElement) {
    return;
  }

  const form = detail.formElement;
  const renderedType = detail.type;

  component.clearMessage();
  const result = validateForm(form);
  result.errors.forEach(({ name, message }) => component.setFieldError(name, message));

  if (!result.valid) {
    component.showMessage(result.message, "error");
    component.focusFirstInvalid();
    setPreloader(false, preloader);
    return;
  }

  if (typeof AbortController !== "function") {
    component.showMessage(
      "Tu navegador no admite AbortController. Actualízalo para continuar.",
      "error"
    );
    return;
  }

  if (activeController) {
    activeController.abort("replaced");
  }
  const controller = new AbortController();
  activeController = controller;

  component.setLoading(true);
  setPreloader(true, preloader);

  const endpoint = component.getAttribute("endpoint");

  sendData(detail.formData, endpoint, controller.signal)
    .then((response) => {
      console.info("Respuesta recibida:", response);
      if (!component.isConnected || component.getAttribute("type") !== renderedType) {
        return;
      }
      component.showMessage("Operación ejecutada con éxito mediante componentes.", "success");
      component.resetForm();
    })
    .catch((error) => {
      if (error && error.name === "AbortError") {
        if (controller.signal.reason === "user-cancel" && component.isConnected) {
          component.showMessage("Solicitud cancelada.", "info", 3000);
        }
        return;
      }
      console.error("Error enviando datos:", error);
      if (component.isConnected && component.getAttribute("type") === renderedType) {
        component.showMessage("Error al enviar los datos.", "error");
      }
    })
    .finally(() => {
      if (activeController === controller) {
        activeController = null;
      }
      component.setLoading(false);
      setPreloader(false, preloader);
    });
}

function sendData(formData, endpoint, signal) {
  // Nunca registramos contraseñas: solo los nombres de los campos.
  console.info("[componentes] Campos preparados:", Array.from(formData.keys()));

  if (endpoint) {
    return fetch(endpoint, {
      method: "POST",
      body: formData,
      signal: signal
    }).then((response) => {
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      return response.json().catch(() => ({ ok: true }));
    });
  }

  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(createAbortError());
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      resolve({ ok: true, message: "Solicitud simulada completada." });
    }, 900);

    function onAbort() {
      clearTimeout(timer);
      cleanup();
      reject(createAbortError());
    }

    function cleanup() {
      signal.removeEventListener("abort", onAbort);
    }

    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function setPreloader(visible, preloader) {
  if (!preloader) {
    return;
  }
  preloader.hidden = !visible;
  preloader.classList.toggle("is-visible", visible);
  preloader.setAttribute("aria-hidden", visible ? "false" : "true");
}

function createAbortError() {
  if (typeof DOMException === "function") {
    return new DOMException("Solicitud abortada", "AbortError");
  }
  const error = new Error("Solicitud abortada");
  error.name = "AbortError";
  return error;
}
