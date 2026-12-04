/**
 * Validación compartida por los componentes de autenticación.
 * Expone patrones únicos y una función que trabaja sobre el <form> interno
 * del Shadow DOM, sin depender de su marcado externo.
 */

export const PATTERNS = {
  username: "^[A-Za-z0-9_]{4,20}$",
  password: "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$",
  token: "^[A-Za-z0-9_-]{6,64}$",
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?[0-9\s\-()]{7,20}$/
};

const MESSAGES = {
  username: "El usuario debe tener de 4 a 20 caracteres: letras, números y guion bajo.",
  password: "La contraseña debe tener 8 caracteres, una mayúscula, una minúscula y un número.",
  token: "El código debe tener de 6 a 64 caracteres: letras, números, guion o guion bajo.",
  phone: "Escribe un número de teléfono válido."
};

export function validateForm(form) {
  const fields = Array.from(form.querySelectorAll("input, textarea, select"));
  const errors = [];
  let firstInvalid = null;
  let firstMessage = "";

  fields.forEach((input) => {
    let error = "";

    if (input.type === "checkbox" && input.required && !input.checked) {
      error = "Debes aceptar esta opción para continuar.";
    } else if (input.validity.valueMissing) {
      error = input.type === "email" ? "Escribe tu correo electrónico." : "Este campo es obligatorio.";
    } else if (input.validity.patternMismatch || input.validity.tooShort) {
      error = MESSAGES[input.name] || input.title || "El valor no es válido.";
    } else if (!input.checkValidity()) {
      error = input.validationMessage || "El valor no es válido.";
    }

    if (input.type === "email" && input.value.trim() && !PATTERNS.email.test(input.value.trim())) {
      error = "Escribe un correo electrónico válido.";
    }

    if (input.type === "tel" && input.value.trim() && !PATTERNS.phone.test(input.value.trim())) {
      error = MESSAGES.phone;
    }

    if (input.name === "password" && input.value) {
      const expression = new RegExp(PATTERNS.password);
      if (!expression.test(input.value)) {
        error = MESSAGES.password;
      }
    }

    if (input.name === "confirm_password") {
      const passwordField = form.elements.password;
      const password = passwordField ? passwordField.value : "";
      if (!input.value) {
        error = "Confirma tu contraseña.";
      } else if (input.value !== password) {
        error = "Las contraseñas no coinciden.";
      }
    }

    input.classList.toggle("is-invalid", Boolean(error));
    input.setAttribute("aria-invalid", error ? "true" : "false");

    if (error) {
      errors.push({ name: input.name, message: error });
      if (!firstInvalid) {
        firstInvalid = input;
        firstMessage = error;
      }
    }
  });

  return {
    valid: !firstInvalid,
    firstInvalid: firstInvalid ? firstInvalid.name : null,
    message: firstMessage,
    errors
  };
}
