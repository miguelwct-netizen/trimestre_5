/*
 * Author: Diego Casallas
 * Date: 2026-10-02
 * Description: Validación centralizada de formularios de autenticación y control
 * de peticiones asíncronas mediante AbortController. El envío es simulado por
 * defecto; si el formulario define data-endpoint se utiliza fetch con signal.
 */
(function () {
  "use strict";

  var ABORT_SUPPORTED = typeof window.AbortController === "function";
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var PHONE_PATTERN = /^\+?[0-9\s\-()]{7,20}$/;
  var PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$/;

  var activeController = null;
  var messageTimer = null;

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    if (!ABORT_SUPPORTED) {
      console.warn("AbortController no está disponible en este navegador.");
    }

    setPreloader(false);
    initNavigation();

    document.querySelectorAll("form[data-auth-form]").forEach(function (form) {
      form.addEventListener("submit", onFormSubmit);

      var cancelButton = form.querySelector("[data-cancel-submit]");
      if (cancelButton) {
        cancelButton.hidden = true;
        cancelButton.addEventListener("click", function () {
          if (activeController) {
            activeController.abort("user-cancel");
          }
        });
      }

      form.addEventListener("input", function (event) {
        var field = event.target;
        if (field && field.classList && field.classList.contains("is-invalid")) {
          field.classList.remove("is-invalid");
          field.setAttribute("aria-invalid", "false");
        }
      });
    });
  }

  function onFormSubmit(event) {
    event.preventDefault();

    var form = event.currentTarget;
    var submitButton = form.querySelector('button[type="submit"]');

    // Cancela cualquier petición anterior antes de iniciar un nuevo ciclo.
    if (activeController) {
      activeController.abort("replaced");
      activeController = null;
    }

    if (!formValidation(form)) {
      setPreloader(false);
      return;
    }

    if (!ABORT_SUPPORTED) {
      messageValidation(
        "Tu navegador no admite AbortController. Actualízalo para continuar.",
        "error",
        4000,
        "fade"
      );
      return;
    }

    var controller = new window.AbortController();
    activeController = controller;

    setLoading(form, true);
    setPreloader(true);

    sendData(form, controller.signal)
      .then(function (response) {
        console.info("Respuesta recibida:", response);
        messageValidation(
          "Formulario enviado correctamente (simulación).",
          "success",
          4000,
          "fade"
        );
        form.reset();
        form.querySelectorAll(".is-invalid").forEach(function (field) {
          field.classList.remove("is-invalid");
          field.setAttribute("aria-invalid", "false");
        });
      })
      .catch(function (error) {
        if (isAbortError(error)) {
          //Una cancelación por validación no debe mostrar un mensaje duplicado.
          if (controller.signal.reason !== "validation") {
            messageValidation("Solicitud cancelada.", "info", 3000, "fade");
          }
        } else {
          console.error("Error enviando datos:", error);
          messageValidation("Error al enviar los datos.", "error", 4000, "fade");
        }
      })
      .finally(function () {
        if (activeController === controller) {
          activeController = null;
        }
        setLoading(form, false);
        setPreloader(false);
      });
  }

  function formValidation(form) {
    var inputs = Array.prototype.slice.call(
      form.querySelectorAll("input, textarea, select")
    );
    var firstInvalid = null;
    var firstMessage = "";

    inputs.forEach(function (input) {
      var error = "";

      if (input.type === "checkbox" && input.required && !input.checked) {
        error = "Debes aceptar esta opción para continuar.";
      } else if (input.validity && input.validity.valueMissing) {
        error = "Este campo es obligatorio.";
      } else if (input.validity && (input.validity.patternMismatch || input.validity.tooShort)) {
        if (input.name === "username") {
          error = "El usuario debe tener de 4 a 20 caracteres: letras, números y guion bajo.";
        } else if (input.name === "token") {
          error = "El código debe tener de 6 a 64 caracteres: letras, números, guion o guion bajo.";
        } else {
          error = "La contraseña debe tener 8 caracteres, una mayúscula, una minúscula y un número.";
        }
      } else if (!input.checkValidity()) {
        error = input.validationMessage || "El valor no es válido.";
      }

      if (input.type === "email" && input.value.trim() && !EMAIL_PATTERN.test(input.value.trim())) {
        error = "Escribe un correo electrónico válido.";
      }

      if (input.type === "tel" && input.value.trim() && !PHONE_PATTERN.test(input.value.trim())) {
        error = "Escribe un número de teléfono válido.";
      }

      if (input.name === "password" && input.value && !PASSWORD_PATTERN.test(input.value)) {
        error = "La contraseña debe tener 8 caracteres, mayúscula, minúscula y número.";
      }

      if (input.name === "confirmPassword") {
        var passwordField = form.elements.password;
        var password = passwordField ? passwordField.value : "";
        if (!input.value) {
          error = "Confirma tu contraseña.";
        } else if (input.value !== password) {
          error = "Las contraseñas no coinciden.";
        }
      }

      input.classList.toggle("is-invalid", Boolean(error));
      input.setAttribute("aria-invalid", error ? "true" : "false");

      if (error && !firstInvalid) {
        firstInvalid = input;
        firstMessage = error;
      }
    });

    if (firstInvalid) {
      messageValidation(firstMessage, "error", 4000, "fade");
      firstInvalid.focus();
      return false;
    }

    return true;
  }

  function sendData(form, signal) {
    var formData = new FormData(form);
    var payload = Object.fromEntries(formData.entries());

    // No registramos contraseñas en consola: solo los nombres de los campos.
    console.info("[auth-demo] Campos preparados:", Object.keys(payload));

    var endpoint = form.getAttribute("data-endpoint");
    if (endpoint) {
      return fetch(endpoint, {
        method: "POST",
        body: formData,
        signal: signal
      }).then(function (response) {
        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }
        return response.json().catch(function () {
          return { ok: true };
        });
      });
    }

    // Operación asíncrona simulada y cancelable.
    return new Promise(function (resolve, reject) {
      if (signal.aborted) {
        reject(createAbortError());
        return;
      }

      var timer = window.setTimeout(function () {
        cleanup();
        resolve({ ok: true, message: "Solicitud simulada completada." });
      }, 900);

      function onAbort() {
        window.clearTimeout(timer);
        cleanup();
        reject(createAbortError());
      }

      function cleanup() {
        signal.removeEventListener("abort", onAbort);
      }

      signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  function setLoading(form, loading) {
    var submitButton = form.querySelector('button[type="submit"]');
    var cancelButton = form.querySelector("[data-cancel-submit]");

    if (submitButton) {
      if (!submitButton.dataset.originalLabel) {
        submitButton.dataset.originalLabel = submitButton.textContent;
      }
      submitButton.disabled = loading;
      submitButton.textContent = loading
        ? "Enviando..."
        : submitButton.dataset.originalLabel;
    }

    if (cancelButton) {
      cancelButton.hidden = !loading;
    }

    if (loading) {
      form.setAttribute("aria-busy", "true");
    } else {
      form.removeAttribute("aria-busy");
    }
  }

  function messageValidation(message, type, time, animation) {
    var box = document.getElementById("validation-message");
    if (!box) {
      return;
    }

    if (messageTimer) {
      window.clearTimeout(messageTimer);
    }

    box.textContent = message;
    box.className =
      "validation-message is-visible " +
      (type || "info") +
      (animation ? " " + animation : "");

    messageTimer = window.setTimeout(function () {
      box.className = "validation-message";
      box.textContent = "";
    }, time || 4000);
  }

  function setPreloader(visible) {
    var preloader = document.getElementById("preloader");
    if (!preloader) {
      return;
    }

    preloader.hidden = !visible;
    preloader.classList.toggle("is-visible", visible);
    preloader.setAttribute("aria-hidden", visible ? "false" : "true");
  }

  function initNavigation() {
    var toggleButton = document.getElementById("toggle-button");
    var nav = document.getElementById("main-nav");
    if (!toggleButton || !nav) {
      return;
    }

    function closeMenu() {
      nav.classList.remove("open");
      toggleButton.setAttribute("aria-expanded", "false");
      toggleButton.setAttribute("aria-label", "Abrir menú");
    }

    toggleButton.addEventListener("click", function () {
      var willOpen = toggleButton.getAttribute("aria-expanded") !== "true";
      nav.classList.toggle("open", willOpen);
      toggleButton.setAttribute("aria-expanded", String(willOpen));
      toggleButton.setAttribute(
        "aria-label",
        willOpen ? "Cerrar menú" : "Abrir menú"
      );
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeMenu();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 600) {
        closeMenu();
      }
    });
  }

  function isAbortError(error) {
    return Boolean(error && error.name === "AbortError");
  }

  function createAbortError() {
    if (typeof window.DOMException === "function") {
      return new window.DOMException("Solicitud abortada", "AbortError");
    }
    var error = new Error("Solicitud abortada");
    error.name = "AbortError";
    return error;
  }
})();
