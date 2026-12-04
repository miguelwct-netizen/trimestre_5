/**
 * Componente de formulario reactivo: el atributo `type` define por completo
 * los campos, el título y los enlaces de la vista de autenticación.
 * Expone una API pública (showMessage, setFieldError, setLoading, etc.) para
 * que el orquestador maneje validación y peticiones sin acceder al Shadow DOM.
 */

import { PATTERNS } from "../validation.js";

const VIEWS = {
  login: {
    title: "Iniciar Sesión",
    button: "Ingresar",
    fields: [
      {
        name: "username", label: "Usuario", type: "text", placeholder: "Username",
        autocomplete: "username", pattern: PATTERNS.username, required: true,
        title: "Debe tener 4-20 caracteres",
        hint: "De 4 a 20 caracteres; letras, números y guion bajo."
      },
      {
        name: "password", label: "Contraseña", type: "password", placeholder: "Password",
        autocomplete: "current-password", minlength: 8, pattern: PATTERNS.password,
        required: true, title: "Mínimo 8 caracteres, mayúscula, minúscula y número",
        hint: "Mínimo 8 caracteres, una mayúscula, una minúscula y un número."
      }
    ],
    links: [
      { view: "forgot", label: "¿Olvidaste tu contraseña?" },
      { view: "register", label: "¿No tienes cuenta? Regístrate" }
    ]
  },
  register: {
    title: "Registro de Usuario",
    button: "Registrarse",
    fields: [
      {
        name: "username", label: "Usuario", type: "text", placeholder: "Username",
        autocomplete: "username", pattern: PATTERNS.username, required: true,
        title: "Debe tener 4-20 caracteres"
      },
      {
        name: "email", label: "Correo electrónico", type: "email",
        placeholder: "correo@ejemplo.com", autocomplete: "email", required: true
      },
      {
        name: "phone", label: "Teléfono (opcional)", type: "tel",
        placeholder: "+57 3001234567", autocomplete: "tel"
      },
      {
        name: "password", label: "Contraseña", type: "password",
        placeholder: "Password", autocomplete: "new-password", minlength: 8,
        pattern: PATTERNS.password, required: true,
        title: "Mínimo 8 caracteres, mayúscula, minúscula y número",
        hint: "Mínimo 8 caracteres, una mayúscula, una minúscula y un número."
      },
      {
        name: "confirm_password", label: "Confirmar contraseña", type: "password",
        placeholder: "Repite tu contraseña", autocomplete: "new-password", required: true
      },
      {
        name: "terms", label: "Acepto los términos y condiciones", type: "checkbox",
        required: true, checkbox: true
      }
    ],
    links: [{ view: "login", label: "¿Ya tienes cuenta? Inicia sesión" }]
  },
  forgot: {
    title: "Recuperar Contraseña",
    button: "Enviar enlace",
    fields: [
      {
        name: "email", label: "Correo electrónico", type: "email",
        placeholder: "correo@ejemplo.com", autocomplete: "email", required: true,
        hint: "Usa el correo con el que creaste tu cuenta."
      }
    ],
    links: [
      { view: "login", label: "Volver al login" },
      { view: "reset", label: "Ya tengo un código" }
    ]
  },
  reset: {
    title: "Nueva Contraseña",
    button: "Actualizar contraseña",
    fields: [
      {
        name: "token", label: "Código de recuperación", type: "text",
        placeholder: "Código recibido por correo", autocomplete: "one-time-code",
        pattern: PATTERNS.token, required: true,
        title: "El código debe tener entre 6 y 64 caracteres",
        hint: "En esta demo, escribe cualquier código de 6 a 64 caracteres."
      },
      {
        name: "password", label: "Nueva contraseña", type: "password",
        placeholder: "Nueva contraseña", autocomplete: "new-password", minlength: 8,
        pattern: PATTERNS.password, required: true,
        title: "Mínimo 8 caracteres, mayúscula, minúscula y número"
      },
      {
        name: "confirm_password", label: "Confirmar contraseña", type: "password",
        placeholder: "Repite la contraseña", autocomplete: "new-password", required: true
      }
    ],
    links: [{ view: "login", label: "Ir al login" }]
  }
};

function normalizeType(type) {
  return Object.prototype.hasOwnProperty.call(VIEWS, type) ? type : "login";
}

function renderField(field) {
  if (field.checkbox) {
    return `
      <label class="checkbox-field" for="${field.name}">
        <input type="checkbox" id="${field.name}" name="${field.name}" ${field.required ? "required" : ""}>
        <span>${field.label}</span>
      </label>`;
  }

  const attributes = [
    `type="${field.type}"`,
    `id="${field.name}"`,
    `name="${field.name}"`,
    field.placeholder ? `placeholder="${field.placeholder}"` : "",
    field.autocomplete ? `autocomplete="${field.autocomplete}"` : "",
    field.pattern ? `pattern="${field.pattern}"` : "",
    field.minlength ? `minlength="${field.minlength}"` : "",
    field.title ? `title="${field.title}"` : "",
    field.required ? "required" : ""
  ].filter(Boolean).join(" ");

  return `
    <label for="${field.name}">${field.label}:</label>
    <input ${attributes}>
    ${field.hint ? `<span class="field-hint">${field.hint}</span>` : ""}`;
}

export class AuthForm extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._messageTimer = null;
    this._renderedType = null;
  }

  static get observedAttributes() {
    return ["type"];
  }

  connectedCallback() {
    if (!this.shadowRoot.firstChild) {
      this.render();
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "type" && oldValue !== newValue) {
      this.render();
    }
  }

  disconnectedCallback() {
    if (this._messageTimer) {
      clearTimeout(this._messageTimer);
      this._messageTimer = null;
    }
  }

  render() {
    const type = normalizeType(this.getAttribute("type") || "login");
    if (this._renderedType === type && this.shadowRoot.firstChild) {
      return;
    }
    this._renderedType = type;

    const config = VIEWS[type];
    const fieldsHtml = config.fields.map(renderField).join("");
    const linksHtml = config.links
      .map(
        (link) =>
          `<a href="#/${link.view}" data-view="${link.view}">${link.label}</a>`
      )
      .join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        [hidden] { display: none !important; }
        .form-container {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 60vh;
          padding: 2rem 1rem;
        }
        form {
          width: 100%;
          max-width: 400px;
          padding: 2rem;
          background-color: var(--surface-color, #ffffff);
          border-radius: var(--border-radius, 5px);
          box-shadow: var(--box-shadow, 0 2px 4px rgba(0,0,0,0.1));
        }
        h2 {
          margin: 0 0 1.25rem;
          color: var(--primary-color, #4CAF50);
          text-align: center;
        }
        label {
          display: block;
          margin-bottom: 0.35rem;
          font-weight: bold;
          font-size: 0.9rem;
        }
        input {
          width: 100%;
          padding: 0.7rem;
          margin-bottom: 1rem;
          border: 1px solid #cccccc;
          border-radius: var(--border-radius, 5px);
          font: inherit;
          transition: border-color var(--transition-duration, 0.3s);
        }
        input:focus-visible {
          outline: none;
          border-color: var(--primary-color, #4CAF50);
          box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.25);
        }
        input.is-invalid {
          border-color: var(--secondary-color, #f44336);
          box-shadow: 0 0 0 3px rgba(244, 67, 54, 0.15);
        }
        .field-hint {
          display: block;
          margin: -0.65rem 0 1rem;
          color: var(--muted-color, #666666);
          font-size: 0.78rem;
          line-height: 1.4;
        }
        .checkbox-field {
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
          font-weight: normal;
        }
        .checkbox-field input { width: auto; margin: 0.15rem 0 0; }
        .form-actions { display: flex; gap: 0.75rem; align-items: center; }
        button {
          padding: 0.75rem 1rem;
          background-color: var(--primary-color, #4CAF50);
          color: #ffffff;
          border: none;
          border-radius: var(--border-radius, 5px);
          cursor: pointer;
          font-weight: bold;
          font: inherit;
          transition: background-color var(--transition-duration, 0.3s);
        }
        button[type="submit"] { flex: 1; }
        button:hover:not(:disabled) { background-color: var(--primary-dark, #45a049); }
        button:disabled { opacity: 0.6; cursor: not-allowed; }
        .button-secondary {
          flex: 0 0 auto;
          background-color: transparent;
          color: var(--primary-color, #4CAF50);
          border: 1px solid var(--primary-color, #4CAF50);
        }
        .form-links {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          margin-top: 1rem;
          font-size: 0.85rem;
        }
        a { color: var(--primary-color, #4CAF50); text-decoration: none; }
        a:hover, a:focus-visible { text-decoration: underline; }
        .validation-message {
          display: none;
          margin-bottom: 1rem;
          padding: 0.6rem;
          border-radius: var(--border-radius, 5px);
          font-size: 0.9rem;
          text-align: center;
        }
        .validation-message.is-visible { display: block; }
        .validation-message.error { background-color: var(--secondary-color, #f44336); color: white; }
        .validation-message.success { background-color: var(--primary-color, #4CAF50); color: white; }
        .validation-message.info { background-color: #e3f2fd; color: #0d47a1; }
        .validation-message.fade { animation: fade-in var(--transition-duration, 0.3s) ease-in; }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 600px) {
          .form-container { padding: 1.5rem 1rem; }
          form { padding: 1rem; }
        }
        @media (max-width: 400px) {
          .form-actions { flex-direction: column-reverse; align-items: stretch; }
        }
      </style>
      <div class="form-container">
        <form id="internal-form" novalidate>
          <h2>${config.title}</h2>
          <div class="validation-message" id="validation-message" role="alert" aria-live="polite"></div>
          ${fieldsHtml}
          <div class="form-actions">
            <button type="submit">${config.button}</button>
            <button class="button-secondary" id="cancel-button" type="button" hidden>Cancelar</button>
          </div>
          <div class="form-links">${linksHtml}</div>
        </form>
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    const form = this.shadowRoot.getElementById("internal-form");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.dispatchEvent(
        new CustomEvent("form-submit", {
          detail: {
            type: this._renderedType,
            formData: new FormData(form),
            formElement: form
          },
          bubbles: true,
          composed: true
        })
      );
    });

    form.addEventListener("input", (event) => {
      const input = event.target;
      if (input.classList && input.classList.contains("is-invalid")) {
        input.classList.remove("is-invalid");
        input.setAttribute("aria-invalid", "false");
      }
    });

    this.shadowRoot.getElementById("cancel-button").addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("form-cancel", {
          detail: { type: this._renderedType },
          bubbles: true,
          composed: true
        })
      );
    });

    this.shadowRoot.querySelectorAll(".form-links a").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        this.dispatchEvent(
          new CustomEvent("navigate", {
            detail: { view: link.dataset.view },
            bubbles: true,
            composed: true
          })
        );
      });
    });
  }

  /* ---------- API pública para el orquestador ---------- */

  showMessage(message, type = "info", duration = 4000) {
    const box = this.shadowRoot.getElementById("validation-message");
    if (!box) {
      return;
    }
    if (this._messageTimer) {
      clearTimeout(this._messageTimer);
    }
    box.textContent = message;
    box.className = `validation-message is-visible ${type} fade`;
    this._messageTimer = setTimeout(() => this.clearMessage(), duration);
  }

  clearMessage() {
    const box = this.shadowRoot.getElementById("validation-message");
    if (!box) {
      return;
    }
    if (this._messageTimer) {
      clearTimeout(this._messageTimer);
      this._messageTimer = null;
    }
    box.className = "validation-message";
    box.textContent = "";
  }

  setFieldError(name, message) {
    const input = this.shadowRoot.querySelector(`[name="${name}"]`);
    if (!input) {
      return false;
    }
    input.classList.toggle("is-invalid", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
    return true;
  }

  clearFieldErrors() {
    this.shadowRoot.querySelectorAll(".is-invalid").forEach((input) => {
      input.classList.remove("is-invalid");
      input.setAttribute("aria-invalid", "false");
    });
  }

  focusFirstInvalid() {
    const input = this.shadowRoot.querySelector(".is-invalid");
    if (input) {
      input.focus();
    }
  }

  setLoading(loading) {
    const form = this.shadowRoot.getElementById("internal-form");
    const submit = form.querySelector('button[type="submit"]');
    const cancel = this.shadowRoot.getElementById("cancel-button");

    if (!submit.dataset.originalLabel) {
      submit.dataset.originalLabel = submit.textContent;
    }
    submit.disabled = loading;
    submit.textContent = loading ? "Enviando..." : submit.dataset.originalLabel;
    cancel.hidden = !loading;
    if (loading) {
      form.setAttribute("aria-busy", "true");
    } else {
      form.removeAttribute("aria-busy");
    }
  }

  resetForm() {
    const form = this.shadowRoot.getElementById("internal-form");
    if (!form) {
      return;
    }
    form.reset();
    this.clearFieldErrors();
  }
}

if (!customElements.get("auth-form")) {
  customElements.define("auth-form", AuthForm);
}
