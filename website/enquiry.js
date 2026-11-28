(() => {
  const DEFAULT_ENDPOINT = "";
  const FORM_ENDPOINTS = {
    userForm: "",
    brandForm: "",
    influencerForm: "",
    videographerForm: "",
  };

  const getStatusEl = (form) =>
    form?.dataset?.statusId ? document.getElementById(form.dataset.statusId) : null;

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
      case "select": {
        if (trimmed === "") {
          return "Please select an option.";
        }
        break;
      }
      case "number": {
        const numeric = Number(trimmed.replace(/,/g, ""));
        if (Number.isNaN(numeric) || numeric <= 0) {
          return "Please enter a valid number.";
        }
        break;
      }
      case "url": {
        try {
          // eslint-disable-next-line no-new
          new URL(trimmed);
        } catch (error) {
          return "Please enter a valid URL.";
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
    const inputs = form.querySelectorAll("input, select, textarea");
    inputs.forEach((input) => {
      const message = validateInput(input);
      setError(input, message);
      if (message) {
        isValid = false;
      }
    });
    return isValid;
  };

  const setLoading = (form, isLoading) => {
    const button = form.querySelector("button[type=\"submit\"]");
    if (!button) return;
    if (isLoading) {
      button.dataset.label = button.textContent;
      button.textContent = "Sending...";
    } else if (button.dataset.label) {
      button.textContent = button.dataset.label;
      delete button.dataset.label;
    }
    button.disabled = isLoading;
    button.classList.toggle("opacity-70", isLoading);
    button.classList.toggle("cursor-not-allowed", isLoading);
  };

  const getEndpoint = (form) =>
    form.dataset.endpoint || FORM_ENDPOINTS[form.id] || DEFAULT_ENDPOINT;

  const submitForm = async (form) => {
    const endpoint = getEndpoint(form);
    if (!endpoint) {
      return { ok: true };
    }
    const payload = Object.fromEntries(new FormData(form).entries());
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { ok: response.ok };
  };

  const activateTab = (tabName) => {
    const buttons = Array.from(document.querySelectorAll("[data-tab]"));
    const panels = Array.from(document.querySelectorAll("[data-tab-panel]"));

    buttons.forEach((button) => {
      const isActive = button.dataset.tab === tabName;
      button.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    panels.forEach((panel) => {
      const isActive = panel.dataset.tabPanel === tabName;
      panel.classList.toggle("hidden", !isActive);
    });
  };

  document.addEventListener("click", (event) => {
    const tabButton = event.target.closest("[data-tab]");
    if (!tabButton) return;
    event.preventDefault();
    activateTab(tabButton.dataset.tab);
  });

  document.addEventListener(
    "input",
    (event) => {
      const target = event.target;
      if (!target || !target.closest(".js-validate")) return;
      if (!(target.matches("input") || target.matches("select") || target.matches("textarea"))) return;
      const message = validateInput(target);
      setError(target, message);
      const status = getStatusEl(target.closest("form"));
      if (status) status.textContent = "";
    },
    true
  );

  document.addEventListener(
    "blur",
    (event) => {
      const target = event.target;
      if (!target || !target.closest(".js-validate")) return;
      if (!(target.matches("input") || target.matches("select") || target.matches("textarea"))) return;
      const message = validateInput(target);
      setError(target, message);
    },
    true
  );

  document.addEventListener("submit", async (event) => {
    const form = event.target.closest(".js-validate");
    if (!form) return;
    event.preventDefault();

    const status = getStatusEl(form);
    const ok = validateForm(form);

    if (!ok) {
      if (status) status.textContent = "Please fix the highlighted fields.";
      return;
    }

    try {
      setLoading(form, true);
      if (status) status.textContent = "Sending...";
      const result = await submitForm(form);
      if (result.ok) {
        if (status) status.textContent = "Thanks! Your enquiry has been submitted.";
        form.reset();
        form.querySelectorAll("input, select, textarea").forEach((input) => setError(input, ""));
      } else if (status) {
        status.textContent = "Something went wrong. Please try again.";
      }
    } catch (error) {
      if (status) status.textContent = "Something went wrong. Please try again.";
    } finally {
      setLoading(form, false);
    }
  });

  const initialTab = document.querySelector("[data-tab][aria-selected=\"true\"]");
  activateTab(initialTab ? initialTab.dataset.tab : "user");
})();
