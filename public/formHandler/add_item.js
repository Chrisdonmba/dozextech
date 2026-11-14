
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("fm");


  // "90,000" or "90000.50" -> number, or NaN if invalid
function parsePrice(value) {
  const cleaned = String(value).replace(/[,\s₦]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

  if (!form) return;

  const nameInput = document.getElementById("n");
  const categoryInput = document.getElementById("c");
  const brandInput = document.getElementById("b");
  const priceInput = document.getElementById("pr");
  const descriptionInput = document.getElementById("ds");
  const fileInput = document.getElementById("files");
  const previewContainer = document.getElementById("pv");
  const saveButton = document.getElementById("save");

  let selectedFiles = [];
  let isSubmitting = false;

  // Create notification container
  const notification = document.createElement("div");

  notification.id = "form-notification";
  notification.setAttribute("role", "status");
  notification.setAttribute("aria-live", "polite");

  form.prepend(notification);

  // Display notification
  function showNotification(message, type = "error") {
    notification.className = `form-notification ${type}`;
    notification.textContent = message;
    notification.style.display = "block";

    notification.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  }

  function clearNotification() {
    notification.textContent = "";
    notification.className = "";
    notification.style.display = "none";
  }

  

  // Clear validation errors
  function clearErrors() {
    document.querySelectorAll("[data-f]").forEach(field => {
      field.classList.remove("invalid");

      const error = field.querySelector(".err");

      if (error) {
        error.textContent = "";
      }
    });
  }

  // Show individual field error
  function showError(element, message) {
    const field = element.closest("[data-f]");

    if (!field) return;

    field.classList.add("invalid");

    const error = field.querySelector(".err");

    if (error) {
      error.textContent = message;
    }
  }

  // Image preview
  fileInput.addEventListener("change", () => {
    selectedFiles = Array.from(fileInput.files);

    previewContainer.innerHTML = "";
    clearNotification();

    if (selectedFiles.length > 4) {
      selectedFiles = [];
      fileInput.value = "";

      showError(fileInput, "Maximum of 4 images allowed.");
      showNotification("You can upload a maximum of 4 images.");

      return;
    }

    const invalidFile = selectedFiles.find(file =>
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    if (invalidFile) {
      selectedFiles = [];
      fileInput.value = "";

      showError(fileInput, "Only JPG, PNG and WEBP images are allowed.");
      showNotification("Please select valid JPG, PNG or WEBP images.");

      return;
    }

    selectedFiles.forEach((file, index) => {
      const reader = new FileReader();

      reader.onload = event => {
        const image = document.createElement("img");

        image.src = event.target.result;
        image.alt = `Item image ${index + 1}`;

        image.style.width = "100px";
        image.style.height = "100px";
        image.style.objectFit = "cover";
        image.style.borderRadius = "8px";

        previewContainer.appendChild(image);
      };

      reader.readAsDataURL(file);
    });
  });

  // Form submission
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSubmitting) return;

    clearErrors();
    clearNotification();

    let valid = true;

    // Validate name
    if (!nameInput.value.trim()) {
      showError(nameInput, "Enter an item name.");
      valid = false;
    }

    // Validate category
    if (!categoryInput.value) {
      showError(categoryInput, "Please select a category.");
      valid = false;
    }

   // Validate price (optional: only checked when something is typed)
const priceText = priceInput.value.trim();
let price = null;

if (priceText !== "") {
  price = parsePrice(priceText);

  if (Number.isNaN(price)) {
    showError(priceInput, "Enter a valid price, for example 90000.");
    valid = false;
  }
}

    // Validate description
    if (!descriptionInput.value.trim()) {
      showError(descriptionInput, "Enter a product description.");
      valid = false;
    } else if (descriptionInput.value.trim().length > 1400) {
      showError(descriptionInput, "Description cannot exceed 1400 characters.");
      valid = false;
    }

    // Validate images
    if (selectedFiles.length < 1 || selectedFiles.length > 4) {
      showError(fileInput, "Please upload 1 or 4 images.");
      valid = false;
    }

    if (!valid) {
      showNotification("Please correct the highlighted fields before submitting.");
      return;
    }

    // Prepare FormData
    const formData = new FormData();

    formData.append("name", nameInput.value.trim());
    formData.append("category", categoryInput.value);
    formData.append("brand", brandInput.value.trim());
    formData.append("price", price === null ? "" : price);
    formData.append("description", descriptionInput.value.trim());

    selectedFiles.forEach(file => {
      formData.append("images", file);
    });

    // Loading state
    isSubmitting = true;
    saveButton.disabled = true;
    saveButton.textContent = "Saving item...";

    try {
      const response = await fetch("/admin/add-items", {
        method: "POST",
        body: formData
      });

      const contentType = response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error(
          response.redirected
            ? "Your session may have expired. Please sign in again."
            : "Unexpected server response. Please try again."
        );
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save item.");
      }

      showNotification(
        result.message || "Item added successfully.",
        "success"
      );

      saveButton.textContent = "Item added successfully";

      // Redirect after successful submission
      setTimeout(() => {
        window.location.href = "/admin/products";
      }, 1200);

    } catch (error) {
      console.error("Item submission error:", error);

      showNotification(
        error.message || "Something went wrong. Please try again."
      );

      isSubmitting = false;
      saveButton.disabled = false;
      saveButton.textContent = "Add item";
    }
  });
});
