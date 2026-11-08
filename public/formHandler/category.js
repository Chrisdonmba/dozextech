
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // API ENDPOINTS
    // =====================================

    const ADD_CATEGORY_URL = "/admin/add-category";
    const UPDATE_CATEGORY_URL = "/admin/update-category";
    const DELETE_CATEGORY_URL = "/admin/delete-category";


    // =====================================
    // SHARED MESSAGE FUNCTION
    // =====================================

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


    // Safely read server responses
    async function getResponseData(response) {

        try {
            return await response.json();

        } catch {
            throw new Error("Invalid server response. Please try again.");
        }
    }


    // =====================================
    // 1. ADD CATEGORY
    // =====================================

    const addForm = document.getElementById("addCategoryForm");

    if (addForm) {

        const nameInput = document.getElementById("cn");
        const typeInput = document.getElementById("ct");
        // const descriptionInput = document.getElementById("cd");

        const messageBox = document.getElementById("addCategoryMessage");
        const submitButton = document.getElementById("addCategoryBtn");


        addForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            clearMessage(messageBox);

            const name = nameInput.value.trim();
            const field = nameInput.closest(".field");

            field.classList.remove("has-error");


            // Validate category name
            if (!name) {

                field.classList.add("has-error");
                nameInput.focus();

                showMessage(
                    messageBox,
                    "Please enter a category name.",
                    "error"
                );

                return;
            }


            // Validate category name length
            if (name.length > 30) {

                field.classList.add("has-error");
                nameInput.focus();

                showMessage(
                    messageBox,
                    "Category name cannot exceed 30 characters.",
                    "error"
                );

                return;
            }


            // Category data
            const categoryData = {

                name,
                type: typeInput.value,
                // description: descriptionInput.value.trim()

            };


            submitButton.disabled = true;
            submitButton.textContent = "Adding...";



            try {

                const response = await fetch(ADD_CATEGORY_URL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    credentials: "same-origin",
                    body: JSON.stringify(categoryData)
                });

                const data = await getResponseData(response);

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to add category."
                    );
                }

                showMessage(
                    messageBox,
                    data.message || "Category added successfully!",
                    "success"
                );

                document.dispatchEvent(
                    new CustomEvent("categories:changed", {
                        detail: {
                            category: data.category,
                            action: "added"
                        }
                    })
                );

            } catch (error) {

                showMessage(
                    messageBox,
                    error.message || "Something went wrong.",
                    "error"
                );

            } finally {

                submitButton.disabled = false;
                submitButton.textContent = "Add category";

                // Reload page after 2 seconds
                setTimeout(() => {
                    window.location.reload();
                }, 2000);

            }


        });


        // Remove validation error while typing
        nameInput.addEventListener("input", () => {

            nameInput.closest(".field").classList.remove("has-error");

        });

    }



    // =====================================
    // 2. EDIT CATEGORY
    // =====================================

    const editForm = document.getElementById("editCategoryForm");

    if (editForm) {

        const editId = document.getElementById("editCategoryId");

        const editName = document.getElementById("editCn");

        const editType = document.getElementById("editCt");

        const editDescription = document.getElementById("editCd");

        const messageBox = document.getElementById("editCategoryMessage");

        const updateButton = document.getElementById("updateCategoryBtn");

        const cancelButton = document.getElementById("cancelEditCategory");


        // =====================================
        // OPEN EDIT FORM
        // =====================================

        window.editCategory = function (category) {

            if (!category || !category._id) {

                showMessage(
                    messageBox,
                    "Invalid category information.",
                    "error"
                );

                editForm.hidden = false;

                return;
            }


            clearMessage(messageBox);


            // Populate form fields
            editId.value = category._id;

            editName.value = category.name || "";

            editType.value = category.type || "Product";

            editDescription.value = category.description || "";


            // Show edit form
            editForm.hidden = false;


            editForm.scrollIntoView({

                behavior: "smooth",
                block: "center"

            });

        };



        // =====================================
        // CANCEL EDITING
        // =====================================

        cancelButton.addEventListener("click", () => {

            editForm.reset();

            editForm.hidden = true;

            clearMessage(messageBox);


            editForm.querySelectorAll(".field").forEach(field => {

                field.classList.remove("has-error");

            });

        });



        // =====================================
        // SUBMIT CATEGORY UPDATE
        // =====================================

        editForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            clearMessage(messageBox);


            const id = editId.value;

            const name = editName.value.trim();

            const field = editName.closest(".field");

            field.classList.remove("has-error");


            // Validate ID
            if (!id) {

                showMessage(
                    messageBox,
                    "Category ID is missing.",
                    "error"
                );

                return;
            }


            // Validate name
            if (!name) {

                field.classList.add("has-error");

                editName.focus();

                showMessage(
                    messageBox,
                    "Please enter a category name.",
                    "error"
                );

                return;
            }


            // Validate name length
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


            // Updated category data
            const categoryData = {

                name,

                type: editType.value,

                description: editDescription.value.trim()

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

                    throw new Error(
                        data.message || "Unable to update category."
                    );

                }


                // Success message
                showMessage(
                    messageBox,
                    data.message || "Category updated successfully!",
                    "success"
                );


                // Notify other page scripts
                document.dispatchEvent(

                    new CustomEvent("categories:changed", {

                        detail: {

                            category: data.category,

                            action: "updated"

                        }

                    })

                );


                // Hide edit form after a short delay
                setTimeout(() => {

                    editForm.reset();

                    editForm.hidden = true;

                    clearMessage(messageBox);

                }, 1500);


            } catch (error) {

                showMessage(
                    messageBox,
                    error.message || "Something went wrong.",
                    "error"
                );


            } finally {

                updateButton.disabled = false;

                updateButton.textContent = "Update category";

            }

        });



        // Remove validation error while typing
        editName.addEventListener("input", () => {

            editName.closest(".field").classList.remove("has-error");

        });

    }



    // =====================================
    // 3. DELETE CATEGORY
    // =====================================

    window.deleteCategory = async function (id) {

        if (!id) {
            return;
        }


        // Confirmation before deletion
        if (!window.confirm("Are you sure you want to delete this category?")) {

            return;

        }


        const pageMessage = document.getElementById("categoryPageMessage");


        try {

            const response = await fetch(

                `${DELETE_CATEGORY_URL}/${encodeURIComponent(id)}`,

                {

                    method: "DELETE",

                    headers: {

                        "Accept": "application/json"

                    },

                    credentials: "same-origin"

                }

            );


            const data = await getResponseData(response);


            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Unable to delete category."
                );

            }


            // Display success message
            if (pageMessage) {

                showMessage(
                    pageMessage,
                    data.message || "Category deleted successfully!",
                    "success"
                );

            }


            // Notify other page scripts
            document.dispatchEvent(

                new CustomEvent("categories:changed", {

                    detail: {

                        categoryId: id,

                        action: "deleted"

                    }

                })

            );


        } catch (error) {

            // Display error message
            if (pageMessage) {

                showMessage(
                    pageMessage,
                    error.message || "Unable to delete category.",
                    "error"
                );

            } else {

                console.error("Delete category error:", error);

            }

        }

    };

});
