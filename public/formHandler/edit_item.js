
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("fm");
    if (!form) return;

    const itemId = form.dataset.id;
    const nameInput = document.getElementById("n");
    const categoryInput = document.getElementById("c");
    const brandInput = document.getElementById("b");
    const priceInput = document.getElementById("pr");
    const descriptionInput = document.getElementById("ds");
    const fileInput = document.getElementById("files");
    const previewContainer = document.getElementById("pv");
    const saveButton = document.getElementById("save");
    const notification = document.getElementById("form-notification");

    const removedIds = new Set();
    let selectedFiles = [];
    let isSubmitting = false;

    const keptCount = () =>
      document.querySelectorAll("#existing .eimg:not(.removed)").length;

    // "90,000" or "90000.50" -> number, or NaN if invalid
    function parsePrice(value) {
      const cleaned = String(value).replace(/[,\s₦]/g, "");
      if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return NaN;
      return Number(cleaned);
    }

    // Resizes an image to max 1600px and converts it to JPEG
    function compressImage(file, maxSize = 1600, quality = 0.8) {
      return new Promise((resolve) => {
        const img = new Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
          URL.revokeObjectURL(url);

          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

          canvas.toBlob(
            (blob) => {
              if (!blob) return resolve(file);
              const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
              resolve(new File([blob], name, { type: "image/jpeg" }));
            },
            "image/jpeg",
            quality
          );
        };

        img.onerror = () => resolve(file);
        img.src = url;
      });
    }

    function showNotification(message, type = "error") {
      notification.className = `form-notification ${type}`;
      notification.textContent = message;
      notification.style.display = "block";
      notification.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function clearNotification() {
      notification.textContent = "";
      notification.className = "";
      notification.style.display = "none";
    }

    function clearErrors() {
      document.querySelectorAll("[data-f]").forEach(field => {
        field.classList.remove("invalid");
        const error = field.querySelector(".err");
        if (error) error.textContent = "";
      });
    }

    function showError(element, message) {
      const field = element.closest("[data-f]");
      if (!field) return;
      field.classList.add("invalid");
      const error = field.querySelector(".err");
      if (error) error.textContent = message;
    }

    // Remove / restore an existing image
    document.querySelectorAll("#existing .eimg").forEach(box => {
      const button = box.querySelector(".rm");

      button.addEventListener("click", () => {
        const id = box.dataset.publicId;

        if (removedIds.has(id)) {
          removedIds.delete(id);
          box.classList.remove("removed");
          box.style.opacity = "1";
          button.textContent = "Remove";
        } else {
          removedIds.add(id);
          box.classList.add("removed");
          box.style.opacity = "0.35";
          button.textContent = "Undo";
        }
      });
    });

    // Preview newly selected images
    fileInput.addEventListener("change", () => {
      selectedFiles = Array.from(fileInput.files);
      previewContainer.innerHTML = "";
      clearNotification();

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
          image.alt = `New image ${index + 1}`;
          image.style.cssText =
            "width:100px;height:100px;object-fit:cover;border-radius:8px;margin:0 8px 8px 0";
          previewContainer.appendChild(image);
        };

        reader.readAsDataURL(file);
      });
    });

    // Submit
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (isSubmitting) return;

      clearErrors();
      clearNotification();

      let valid = true;

      if (!nameInput.value.trim()) {
        showError(nameInput, "Enter an item name.");
        valid = false;
      }

      if (!categoryInput.value) {
        showError(categoryInput, "Please select a category.");
        valid = false;
      }

      const price = parsePrice(priceInput.value);

      if (Number.isNaN(price)) {
        showError(priceInput, "Enter a valid price, for example 90000.");
        valid = false;
      }

      if (!descriptionInput.value.trim()) {
        showError(descriptionInput, "Enter a product description.");
        valid = false;
      } else if (descriptionInput.value.trim().length > 1400) {
        showError(descriptionInput, "Description cannot exceed 1400 characters.");
        valid = false;
      }

      const totalImages = keptCount() + selectedFiles.length;

      if (totalImages < 1) {
        showError(fileInput, "An item needs at least 1 image.");
        valid = false;
      } else if (totalImages > 4) {
        showError(fileInput, `You have ${totalImages} images. Remove some, the maximum is 4.`);
        valid = false;
      }

      if (!valid) {
        showNotification("Please correct the highlighted fields before submitting.");
        return;
      }

      isSubmitting = true;
      saveButton.disabled = true;

      try {
        const formData = new FormData();
        formData.append("name", nameInput.value.trim());
        formData.append("category", categoryInput.value);
        formData.append("brand", brandInput.value.trim());
        formData.append("price", price);
        formData.append("description", descriptionInput.value.trim());

        removedIds.forEach(id => formData.append("removeImages", id));

        if (selectedFiles.length) {
          saveButton.textContent = "Preparing images...";

          for (const file of selectedFiles) {
            const compressed = await compressImage(file);
            formData.append("images", compressed);
          }
        }

        saveButton.textContent = "Saving changes...";

        const response = await fetch(`/admin/update-item/${itemId}`, {
          method: "PUT",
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
          throw new Error(result.message || "Unable to update item.");
        }

        showNotification(result.message || "Item updated successfully.", "success");
        saveButton.textContent = "Saved";

        setTimeout(() => {
          window.location.href = "/admin/products";
        }, 1200);

      } catch (error) {
        console.error("Item update error:", error);
        showNotification(error.message || "Something went wrong. Please try again.");

        isSubmitting = false;
        saveButton.disabled = false;
        saveButton.textContent = "Save changes";
      }
    });
  });
