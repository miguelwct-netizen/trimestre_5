# Taller de Transición: Componentes Reutilizables (Web Components)

Autor: Diego Casallas · SENA · Octubre de 2026

## Estructura

```
taller-componentes/
├── index.html                      # Root de la SPA (un solo documento)
└── assets/
    ├── css/style.css               # Variables globales, footer y preloader
    ├── img/favicon.png
    └── js/
        ├── main.js                 # Orquestador: router, eventos y peticiones
        ├── validation.js           # Patrones y validación compartida
        └── components/
            ├── HeaderComponent.js  # Cabecera + navegación (Shadow DOM)
            └── AuthForm.js         # Formulario reactivo por atributo `type`
```

## Ejecución

Los módulos ES requieren HTTP (no funcionan abriendo el HTML con `file://`). Con XAMPP activo abre:

```
http://localhost/login/taller-componentes/
```

## Arquitectura

- **Encapsulamiento:** `HeaderComponent` y `AuthForm` extienden `HTMLElement`, usan `attachShadow({ mode: "open" })` y heredan las custom properties de `:root`. Los estilos de cada componente no afectan al resto de la página.
- **Comunicación:** los componentes emiten `CustomEvent` con `bubbles: true` y `composed: true` para cruzar la frontera del Shadow DOM: `navigate`, `form-submit` y `form-cancel`.
- **Reactividad por atributo:** no se destruye el componente al cambiar de vista. El orquestador hace `authForm.setAttribute("type", view)` y `AuthForm.attributeChangedCallback` vuelve a renderizar los campos.
- **Enrutado:** hash (`#/login`, `#/register`, `#/forgot`, `#/reset`), compatible con el botón atrás del navegador. El encabezado resalta la vista activa mediante el atributo `active`.
- **API del componente:** `showMessage`, `clearMessage`, `setFieldError`, `clearFieldErrors`, `focusFirstInvalid`, `setLoading` y `resetForm`. El orquestador nunca necesita acceder al `shadowRoot`.
- **Validación:** `validation.js` es la única fuente de patrones (usuario, contraseña, token, correo y teléfono) y marca `aria-invalid` en los campos.
- **Asincronía:** cada envío crea su propio `AbortController`. **Cancelar** aborta la petición; navegar a otra vista también la aborta y descarta mensajes obsoletos.

## Backend opcional

El envío está simulado (900 ms). Para usar una API real añade el atributo `endpoint` al componente:

```html
<auth-form id="auth-form" type="login" endpoint="/api/login"></auth-form>
```

`main.js` usará `fetch(endpoint, { method: "POST", body: FormData, signal })` con el mismo flujo de cancelación. En producción, valida también en el servidor y envía credenciales solo por HTTPS.
