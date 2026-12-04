/**
 * Componente reutilizable de cabecera y navegación.
 * Encapsula marcado y estilos en Shadow DOM y se comunica con la app mediante
 * el evento personalizado `navigate` (bubbles + composed).
 */

const NAV_ITEMS = [
  { view: "login", label: "Login" },
  { view: "register", label: "Registro" },
  { view: "forgot", label: "Recuperar" },
  { view: "reset", label: "Cambiar clave" }
];

export class HeaderComponent extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  static get observedAttributes() {
    return ["title", "active"];
  }

  connectedCallback() {
    if (!this.shadowRoot.firstChild) {
      this.render();
    }
    this.updateActive();
    document.addEventListener("keydown", this._onKeyDown);
  }

  disconnectedCallback() {
    document.removeEventListener("keydown", this._onKeyDown);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this.shadowRoot.firstChild) {
      return;
    }
    if (name === "title") {
      const heading = this.shadowRoot.getElementById("heading");
      if (heading) {
        heading.textContent = newValue || "Sistema Web";
      }
    } else if (name === "active") {
      this.updateActive();
    }
  }

  render() {
    const links = NAV_ITEMS.map(
      (item) =>
        `<li><a href="#/${item.view}" data-view="${item.view}">${item.label}</a></li>`
    ).join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        header {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background-color: var(--primary-color, #4CAF50);
          color: #ffffff;
        }
        h1 { margin: 0; font-size: 1.5rem; }
        nav { margin-left: auto; }
        ul {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem 1rem;
          list-style: none;
          padding: 0;
          margin: 0;
        }
        a {
          display: inline-block;
          padding: 0.25rem 0;
          color: #ffffff;
          text-decoration: none;
        }
        a:hover, a:focus-visible { text-decoration: underline; }
        a.active { font-weight: bold; text-decoration: underline; }
        .toggle-button {
          display: none;
          padding: 0.5rem 0.75rem;
          background: transparent;
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.7);
          border-radius: var(--border-radius, 5px);
          cursor: pointer;
          font-size: 1.25rem;
          line-height: 1;
        }
        @media (max-width: 600px) {
          h1 { font-size: 1.25rem; }
          .toggle-button { display: inline-flex; }
          nav { display: none; width: 100%; margin-left: 0; }
          nav.open { display: block; }
          ul {
            flex-direction: column;
            gap: 0;
            padding: 0.5rem;
            background-color: var(--secondary-color, #f44336);
            border-radius: var(--border-radius, 5px);
          }
          li {
            padding: 0.5rem 0.25rem;
            border-top: 1px solid rgba(255, 255, 255, 0.3);
          }
          li:first-child { border-top: none; }
        }
      </style>
      <header>
        <h1 id="heading"></h1>
        <button class="toggle-button" id="menu-toggle" type="button"
          aria-label="Abrir menú" aria-expanded="false" aria-controls="main-nav">☰</button>
        <nav id="main-nav" aria-label="Navegación principal">
          <ul>${links}</ul>
        </nav>
      </header>
    `;

    this.shadowRoot.getElementById("heading").textContent =
      this.getAttribute("title") || "Sistema Web";

    this.shadowRoot.querySelectorAll("a[data-view]").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        this.closeMenu();
        this.dispatchEvent(
          new CustomEvent("navigate", {
            detail: { view: link.dataset.view },
            bubbles: true,
            composed: true
          })
        );
      });
    });

    this.shadowRoot.getElementById("menu-toggle").addEventListener("click", () => {
      const willOpen = !this.shadowRoot.getElementById("main-nav").classList.contains("open");
      this.shadowRoot.getElementById("main-nav").classList.toggle("open", willOpen);
      const button = this.shadowRoot.getElementById("menu-toggle");
      button.setAttribute("aria-expanded", String(willOpen));
      button.setAttribute("aria-label", willOpen ? "Cerrar menú" : "Abrir menú");
    });
  }

  updateActive() {
    if (!this.shadowRoot.firstChild) {
      return;
    }
    const active = this.getAttribute("active") || "login";
    this.shadowRoot.querySelectorAll("a[data-view]").forEach((link) => {
      const isActive = link.dataset.view === active;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  closeMenu() {
    if (!this.shadowRoot.firstChild) {
      return;
    }
    this.shadowRoot.getElementById("main-nav").classList.remove("open");
    const button = this.shadowRoot.getElementById("menu-toggle");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Abrir menú");
  }

  _onKeyDown(event) {
    if (event.key === "Escape") {
      this.closeMenu();
    }
  }
}

if (!customElements.get("header-component")) {
  customElements.define("header-component", HeaderComponent);
}
