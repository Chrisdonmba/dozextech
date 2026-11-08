document.addEventListener("DOMContentLoaded", () => {
    const UPDATE_CATEGORY_URL = "/admin/update-category";

    function showMessage(element, message, type) {
        if (!element) return;
        element.textContent = message;
        element.className = `category-message ${type}`;
        element.hidden = false;
    }

    function clearMessage(element) {
        if (!element) return;
        element.textContent = "";
        element.hidden = true;
        element.className = "category-message";
    }

    async function getResponseData(response) {
        try {
            return await response.json();
        } catch {
            throw new Error("Invalid server response. Please try again.");
        }
    }

    // =====================================
    // EDIT CATEGORY FORM
    // =====================================
    const editForm = document.getElementById("editCategoryForm");
    if (!editForm) return;

    const editId = document.getElementById("editCategoryId");
    const editName = document.getElementById("editCn");
    const editType = document.getElementById("editCt");
    // const editDescription = document.getElementById("editCd");
    const messageBox = document.getElementById("editCategoryMessage");
    const updateButton = document.getElementById("updateCategoryBtn");

    editForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearMessage(messageBox);

        const id = editId.value.trim();
        const name = editName.value.trim();
        const field = editName.closest(".field");

        field.classList.remove("has-error");

        if (!id) {
            showMessage(messageBox, "Category ID is missing.", "error");
            return;
        }

        if (!name) {
            field.classList.add("has-error");
            editName.focus();
            showMessage(messageBox, "Please enter a category name.", "error");
            return;
        }

        if (name.length < 2) {
            field.classList.add("has-error");
            editName.focus();
            showMessage(
                messageBox,
                "Category name must be at least 2 characters.",
                "error"
            );
            return;
        }

        if (name.length > 30) {
            field.classList.add("has-error");
            editName.focus();
            showMessage(
                messageBox,
                "Category name cannot exceed 30 characters.",
                "error"
            );
            return;
        }

        const categoryData = {
            name,
            type: editType.value,
            // description: editDescription.value.trim()
        };

        updateButton.disabled = true;
        updateButton.textContent = "Updating...";

        try {
            const response = await fetch(
                `${UPDATE_CATEGORY_URL}/${encodeURIComponent(id)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    credentials: "same-origin",
                    body: JSON.stringify(categoryData)
                }
            );

            const data = await getResponseData(response);

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to update category.");
            }

            showMessage(
                messageBox,
                data.message || "Category updated successfully!",
                "success"
            );

            document.dispatchEvent(
                new CustomEvent("categories:changed", {
                    detail: {
                        category: data.category,
                        action: "updated"
                    }
                })
            );

            // Return to the categories list after a successful update.
            setTimeout(() => {
                window.location.href = "/admin/category";
            }, 1500);

        } catch (error) {
            showMessage(
                messageBox,
                error.message || "Something went wrong.",
                "error"
            );

            updateButton.disabled = false;
            updateButton.textContent = "Update category";
        }
    });

    editName.addEventListener("input", () => {
        editName.closest(".field").classList.remove("has-error");
    });
});