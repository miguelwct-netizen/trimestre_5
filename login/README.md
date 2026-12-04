# Taller de Desarrollo Front-End — Autenticación y Validación Asíncrona

Autor: Diego Casallas · SENA · Octubre de 2026

## Estructura

```
login/
├── index.html              # Inicio de sesión
├── register.html           # Registro de usuarios
├── forgot-password.html    # Solicitud de recuperación
├── reset-password.html     # Cambio de contraseña
├── assets/
│   ├── css/style.css       # Variables, componentes y media queries
│   ├── js/main.js          # Validación, preloader y AbortController
│   └── img/favicon.png     # Identidad visual
└── README.md
```

## Ejecución

Con XAMPP activo, abre `http://localhost/login/` (o cualquier otra vista del directorio). No se requiere instalación de dependencias: todo es HTML, CSS y JavaScript nativo.

## Comportamiento

- **Validación combinada:** atributos HTML5 (`required`, `type`, `minlength`, `pattern`) + comprobaciones en JavaScript (`checkValidity`, expresiones regulares y coincidencia de contraseñas). Los formularios usan `novalidate` para que los mensajes los gestione de forma uniforme `main.js`.
- **Reglas:** usuario de 4 a 20 caracteres (`[A-Za-z0-9_]`); contraseña de 8+ caracteres con mayúscula, minúscula y número; correo con formato válido; teléfono opcional; código de recuperación de 6 a 64 caracteres.
- **Asincronía cancelable:** cada envío crea su propio `AbortController`. El botón **Cancelar** aborta la petición en curso y se muestra el estado «Solicitud cancelada». No se reutiliza un controlador entre envíos.
- **Estados de carga:** el preloader se muestra y oculta de inmediato (sin retardos artificiales) y el botón de envío se deshabilita mientras la operación está en curso.
- **Accesibilidad y responsivo:** mensajes con `aria-live`, `aria-invalid` en campos inválidos, menú móvil con `aria-expanded` y cierre con `Escape`, soporte para `prefers-reduced-motion`.

## Envío simulado y conexión a un backend

Por defecto `sendData()` simula una petición de 900 ms y muestra el resultado en pantalla; no envía contraseñas a la consola. Para conectarlo a una API real, añade el atributo `data-endpoint` al formulario:

```html
<form action="/login" method="POST" data-auth-form data-endpoint="/api/login" novalidate>
```

Entonces `main.js` usará `fetch(endpoint, { method: "POST", body: FormData, signal })` y el mismo `AbortController` cancelará la petición si el usuario pulsa **Cancelar**. En producción, envía las credenciales únicamente por HTTPS y valida también en el servidor.
