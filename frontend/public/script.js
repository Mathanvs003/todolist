// Global variables
let currentUser = null;
let todos = [];
let filteredTodos = [];
let currentEditId = null;

// Initialize app
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (token) {
    loadUserData();
  }
});

// Password visibility toggle function
function togglePassword(inputId) {
  const passwordInput = document.getElementById(inputId);
  const eyeIcon = passwordInput.parentElement.querySelector(".eye-icon");

  if (passwordInput.type === "password") {
    passwordInput.type = "text";
    eyeIcon.innerHTML = `
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        `;
  } else {
    passwordInput.type = "password";
    eyeIcon.innerHTML = `
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        `;
  }
}

// Tab switching
function showTab(tabName) {
  document
    .querySelectorAll(".tab-btn")
    .forEach((btn) => btn.classList.remove("active"));
  document
    .querySelectorAll(".auth-form")
    .forEach((form) => form.classList.remove("active"));

  event.target.classList.add("active");
  document.getElementById(tabName + "-form").classList.add("active");
}

// Handle login
async function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  const submitBtn = event.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  submitBtn.textContent = "Logging in...";
  submitBtn.disabled = true;

  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (response.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      currentUser = data.user;
      showTodoApp();
      loadTodos();
    } else {
      alert(`Login failed: ${data.error}`);
    }
  } catch (error) {
    alert(
      `Login failed: ${error.message}. Please check if the server is running.`
    );
  } finally {
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }
}

// Handle signup
async function handleSignup(event) {
  event.preventDefault();

  const name = document.getElementById("signup-name").value;
  const email = document.getElementById("signup-email").value;
  const password = document.getElementById("signup-password").value;

  const submitBtn = event.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  submitBtn.textContent = "Creating account...";
  submitBtn.disabled = true;

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();

    if (response.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      currentUser = data.user;
      showTodoApp();
      loadTodos();
    } else {
      alert(`Signup failed: ${data.error}`);
    }
  } catch (error) {
    alert(
      `Signup failed: ${error.message}. Please check if the server is running.`
    );
  } finally {
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }
}

// Load user data
async function loadUserData() {
  const token = localStorage.getItem("token");
  const userData = localStorage.getItem("user");

  if (!token) return;

  try {
    if (userData) {
      currentUser = JSON.parse(userData);
    }

    showTodoApp();
    loadTodos();
  } catch (error) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    showAuthContainer();
  }
}

// Show todo app
function showTodoApp() {
  document.getElementById("auth-container").classList.add("hidden");
  document.getElementById("todo-container").classList.remove("hidden");

  const userNameElement = document.getElementById("user-name");
  if (currentUser && currentUser.name) {
    userNameElement.textContent = `Welcome, ${currentUser.name}!`;
  } else {
    userNameElement.textContent = "Welcome!";
  }
}

// Show auth container
function showAuthContainer() {
  document.getElementById("auth-container").classList.remove("hidden");
  document.getElementById("todo-container").classList.add("hidden");
}

// Load todos
async function loadTodos() {
  const token = localStorage.getItem("token");
  if (!token) return;

  try {
    const response = await fetch("/api/todos", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.ok) {
      todos = await response.json();
      filteredTodos = [...todos];
      renderTodos();
      updateStats();
    }
  } catch (error) {
    console.error("Failed to load todos:", error);
  }
}

// Add new todo
async function addTodo(event) {
  event.preventDefault();

  const text = document.getElementById("todo-input").value.trim();
  const dueDate = document.getElementById("todo-date").value;

  if (!text) return;

  const token = localStorage.getItem("token");
  if (!token) return;

  try {
    const response = await fetch("/api/todos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text, dueDate }),
    });

    if (response.ok) {
      const newTodo = await response.json();
      todos.push(newTodo);
      filteredTodos = [...todos];
      renderTodos();
      updateStats();
      document.getElementById("todo-input").value = "";
      document.getElementById("todo-date").value = "";
    }
  } catch (error) {
    alert("Failed to add todo");
  }
}

// Toggle todo completion
async function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  const token = localStorage.getItem("token");
  if (!token) return;

  try {
    const response = await fetch(`/api/todos/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        text: todo.text,
        completed: !todo.completed,
        dueDate: todo.dueDate,
      }),
    });

    if (response.ok) {
      todo.completed = !todo.completed;
      filteredTodos = [...todos];
      renderTodos();
      updateStats();
    }
  } catch (error) {
    alert("Failed to update todo");
  }
}

// Edit todo
function editTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  currentEditId = id;
  document.getElementById("edit-todo-text").value = todo.text;
  document.getElementById("edit-todo-date").value = todo.dueDate || "";
  document.getElementById("edit-todo-completed").checked = todo.completed;

  document.getElementById("edit-modal").classList.remove("hidden");
}

// Save edited todo
async function saveEditTodo(event) {
  event.preventDefault();

  const text = document.getElementById("edit-todo-text").value.trim();
  const dueDate = document.getElementById("edit-todo-date").value;
  const completed = document.getElementById("edit-todo-completed").checked;

  if (!text) return;

  const token = localStorage.getItem("token");
  if (!token) return;

  try {
    const response = await fetch(`/api/todos/${currentEditId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text, dueDate, completed }),
    });

    if (response.ok) {
      const updatedTodo = await response.json();
      const index = todos.findIndex((t) => t.id === currentEditId);
      if (index !== -1) {
        todos[index] = updatedTodo;
        filteredTodos = [...todos];
        renderTodos();
        updateStats();
      }
      closeEditModal();
    }
  } catch (error) {
    alert("Failed to update todo");
  }
}

// Close edit modal
function closeEditModal() {
  document.getElementById("edit-modal").classList.add("hidden");
  currentEditId = null;
}

// Delete todo
async function deleteTodo(id) {
  if (!confirm("Are you sure you want to delete this todo?")) return;

  const token = localStorage.getItem("token");
  if (!token) return;

  try {
    const response = await fetch(`/api/todos/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.ok) {
      todos = todos.filter((t) => t.id !== id);
      filteredTodos = [...todos];
      renderTodos();
      updateStats();
    }
  } catch (error) {
    alert("Failed to delete todo");
  }
}

// Filter todos
function filterTodos() {
  const searchTerm = document
    .getElementById("search-input")
    .value.toLowerCase();
  const statusFilter = document.getElementById("status-filter").value;
  const dateFilter = document.getElementById("date-filter").value;

  filteredTodos = todos.filter((todo) => {
    // Search filter
    const matchesSearch = todo.text.toLowerCase().includes(searchTerm);

    // Status filter
    let matchesStatus = true;
    if (statusFilter === "completed") {
      matchesStatus = todo.completed;
    } else if (statusFilter === "pending") {
      matchesStatus = !todo.completed;
    } else if (statusFilter === "overdue") {
      matchesStatus = !todo.completed && isOverdue(todo.dueDate);
    }

    // Date filter
    let matchesDate = true;
    if (dateFilter !== "all" && todo.dueDate) {
      const todoDate = new Date(todo.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      switch (dateFilter) {
        case "today":
          matchesDate = isSameDay(todoDate, today);
          break;
        case "tomorrow":
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          matchesDate = isSameDay(todoDate, tomorrow);
          break;
        case "this-week":
          const weekStart = new Date(today);
          weekStart.setDate(today.getDate() - today.getDay());
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6);
          matchesDate = todoDate >= weekStart && todoDate <= weekEnd;
          break;
        case "next-week":
          const nextWeekStart = new Date(today);
          nextWeekStart.setDate(today.getDate() - today.getDay() + 7);
          const nextWeekEnd = new Date(nextWeekStart);
          nextWeekEnd.setDate(nextWeekStart.getDate() + 6);
          matchesDate = todoDate >= nextWeekStart && todoDate <= nextWeekEnd;
          break;
      }
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  renderTodos();
}

// Clear filters
function clearFilters() {
  document.getElementById("search-input").value = "";
  document.getElementById("status-filter").value = "all";
  document.getElementById("date-filter").value = "all";
  filteredTodos = [...todos];
  renderTodos();
}

// Helper functions
function isOverdue(dueDate) {
  if (!dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  return due < today;
}

function isSameDay(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString();
}

// Render todos
function renderTodos() {
  const todoList = document.getElementById("todo-list");

  if (filteredTodos.length === 0) {
    todoList.innerHTML =
      '<div class="empty-state">No todos found. Try adjusting your filters or add a new todo!</div>';
    return;
  }

  todoList.innerHTML = filteredTodos
    .map((todo) => {
      const isOverdueTodo = !todo.completed && isOverdue(todo.dueDate);
      const todoClasses = [
        "todo-item",
        todo.completed ? "completed" : "",
        isOverdueTodo ? "overdue" : "",
      ]
        .filter(Boolean)
        .join(" ");

      return `
            <div class="${todoClasses}">
                <input type="checkbox" class="todo-checkbox" ${
                  todo.completed ? "checked" : ""
                } 
                       onchange="toggleTodo('${todo.id}')">
                <div class="todo-content">
                    <span class="todo-text">${escapeHtml(todo.text)}</span>
                    ${
                      todo.dueDate
                        ? `<span class="todo-date ${
                            isOverdueTodo ? "overdue" : ""
                          }">Due: ${formatDate(todo.dueDate)}</span>`
                        : ""
                    }
                </div>
                <div class="todo-actions">
                    <button class="btn-edit" onclick="editTodo('${
                      todo.id
                    }')">Edit</button>
                    <button class="btn-delete" onclick="deleteTodo('${
                      todo.id
                    }')">Delete</button>
                </div>
            </div>
        `;
    })
    .join("");
}

// Update statistics
function updateStats() {
  const totalTodos = todos.length;
  const completedTodos = todos.filter((t) => t.completed).length;
  const overdueTodos = todos.filter(
    (t) => !t.completed && isOverdue(t.dueDate)
  ).length;

  document.getElementById("todo-count").textContent = `${totalTodos} todos`;
  document.getElementById(
    "completed-count"
  ).textContent = `${completedTodos} completed`;
  document.getElementById(
    "overdue-count"
  ).textContent = `${overdueTodos} overdue`;
}

// Download todos with improved error handling
async function downloadTodos() {
  const token = localStorage.getItem("token");
  if (!token) {
    alert("You need to be logged in to download todos.");
    return;
  }

  // Show loading state
  const downloadBtn = document.querySelector(".btn-download");
  const originalText = downloadBtn.textContent;
  downloadBtn.textContent = "Downloading...";
  downloadBtn.disabled = true;

  try {
    console.log("Starting download...");

    const response = await fetch("/api/todos/download", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log("Download response status:", response.status);

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Download failed");
    }

    const data = await response.json();
    console.log("Download data received:", data);

    // Create and download the file
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);

    // Create download link
    const a = document.createElement("a");
    a.href = url;
    a.download = `todos-${data.user.name.replace(/\s+/g, "_")}-${
      new Date().toISOString().split("T")[0]
    }.json`;

    // Trigger download
    document.body.appendChild(a);
    a.click();

    // Cleanup
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    console.log("Download completed successfully");
    alert(`Download completed! File saved as: ${a.download}`);
  } catch (error) {
    console.error("Download error:", error);
    alert(
      `Download failed: ${error.message}\n\nPlease check:\n1. Are you logged in?\n2. Is the server running?\n3. Do you have any todos to download?`
    );
  } finally {
    // Reset button state
    downloadBtn.textContent = originalText;
    downloadBtn.disabled = false;
  }
}

// Logout
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  currentUser = null;
  todos = [];
  filteredTodos = [];
  showAuthContainer();
}

// Utility function to escape HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
