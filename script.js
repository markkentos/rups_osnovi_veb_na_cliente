const modal = document.querySelector(".modal");
const registrationButton = document.querySelector(".header__register");
const closeButton = document.querySelector(".modal__close");
const form = document.querySelector(".modal__form");
const passwordInput = document.querySelector("#registration-password");
const togglePasswordButton = document.querySelector(".modal__toggle-password");
const inputs = Array.from(form.querySelectorAll("input"));

function getErrorMessage(input) {
  const validity = input.validity;
  if (validity.valueMissing) {
    return "Поле обязательно к заполнению";
  }
  if (validity.typeMismatch) {
    return "Введите корректный адрес электронной почты";
  }
  if (validity.tooShort) {
    return `Введите не меньше ${input.minLength} символов`;
  }
  return "";
}

function setFieldState(input, message) {
  const errorElement = document.getElementById(`${input.id}-error`);
  if (message) {
    input.setAttribute("aria-invalid", "true");
    errorElement.textContent = message;
    errorElement.hidden = false;
    return;
  }
  input.removeAttribute("aria-invalid");
  errorElement.textContent = "";
  errorElement.hidden = true;
}

function validateField(input) {
  setFieldState(input, getErrorMessage(input));
}

inputs.forEach((input) => {
  input.addEventListener("blur", () => validateField(input));
  input.addEventListener("input", () => {
    if (input.getAttribute("aria-invalid") === "true") {
      validateField(input);
    }
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  inputs.forEach(validateField);
  const firstInvalid = inputs.find((input) => !input.validity.valid);
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  const formData = new FormData(form);
  console.log(Object.fromEntries(formData));
  form.reset();
  modal.close();
});

registrationButton.addEventListener("click", () => modal.showModal());

closeButton.addEventListener("click", () => modal.close());

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    modal.close();
  }
});

togglePasswordButton.addEventListener("pointerdown", () => {
  passwordInput.type = "text";
});

togglePasswordButton.addEventListener("pointerup", () => {
  passwordInput.type = "password";
});
