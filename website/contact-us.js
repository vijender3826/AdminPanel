(() => {
  const ready = (fn) => {
    if (document.readyState !== "loading") {
      fn();
    } else {
      document.addEventListener("DOMContentLoaded", fn);
    }
  };
  // h

  const setError = (input, message) => {
    const errorEl = document.getElementById(`${input.id}Error`);
    if (errorEl) {
      errorEl.textContent = message;
    }
    input.classList.toggle("error-field", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
  };

  const validateInput = (input) => {
    const value = input.value || "";
    const trimmed = value.trim();
    const required = input.dataset.required === "true";

    if (required && trimmed === "") {
      return "This field is required.";
    }

    if (!trimmed && !required) {
      return "";
    }

    const minLength = Number(input.dataset.minLength || 0);
    if (minLength && trimmed.length < minLength) {
      return `Please enter at least ${minLength} characters.`;
    }

    switch (input.dataset.type) {
      case "email": {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(trimmed)) {
          return "Please enter a valid email address.";
        }
        break;
      }
      case "phone": {
        const digits = trimmed.replace(/\D/g, "");
        if (digits.length < 10 || digits.length > 15) {
          return "Contact number should be 10 to 15 digits.";
        }
        break;
      }
      default:
        break;
    }

    return "";
  };

  const validateForm = (form) => {
    let isValid = true;
    const inputs = form.querySelectorAll("input, textarea");
    inputs.forEach((input) => {
      const message = validateInput(input);
      setError(input, message);
      if (message) {
        isValid = false;
      }
    });
    return isValid;
  };

  const bindValidation = (form, statusId) => {
    const status = document.getElementById(statusId);

    form.addEventListener("input", (event) => {
      const target = event.target;
      if (target && (target.matches("input") || target.matches("textarea"))) {
        const message = validateInput(target);
        setError(target, message);
        if (status) status.textContent = "";
      }
    });

    form.addEventListener(
      "blur",
      (event) => {
        const target = event.target;
        if (target && (target.matches("input") || target.matches("textarea"))) {
          const message = validateInput(target);
          setError(target, message);
        }
      },
      true,
    );

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const ok = validateForm(form);
      if (status) {
        status.textContent = ok
          ? "Thanks! Your message has been sent."
          : "Please fix the highlighted fields.";
      }
      if (ok) {
        form.reset();
        form
          .querySelectorAll("input, textarea")
          .forEach((input) => setError(input, ""));
      }
    });
  };

  ready(() => {
    const form = document.getElementById("contactForm");
    if (form) {
      bindValidation(form, "contactStatus");
    }
  });
})();
