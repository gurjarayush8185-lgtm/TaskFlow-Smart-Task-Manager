/* =========================================
   TASKFLOW - SMART TASK MANAGER
========================================= */

// DOM ELEMENTS
const taskList = document.getElementById("taskList");
const addTaskBtn = document.getElementById("addTaskBtn");
const searchInput = document.getElementById("searchInput");

const totalTasksEl = document.getElementById("totalTasks");
const completedTasksEl = document.getElementById("completedTasks");
const pendingTasksEl = document.getElementById("pendingTasks");

const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");
const progressMessage = document.getElementById("progressMessage");

const navLinks = document.querySelectorAll(".nav-link");
const filterBtns = document.querySelectorAll(".filter-btn");

// STATE
let tasks = [];
let currentFilter = "all";
let searchText = "";

// =========================================
// LOAD TASKS FROM LOCAL STORAGE
// =========================================

try {
    const savedTasks = localStorage.getItem("taskflow_tasks");
    tasks = savedTasks ? JSON.parse(savedTasks) : [];

    if (!Array.isArray(tasks)) {
        tasks = [];
    }
} catch (error) {
    console.error("Task loading error:", error);
    tasks = [];
}

// =========================================
// SAVE TASKS
// =========================================

function saveTasks() {
    try {
        localStorage.setItem("taskflow_tasks", JSON.stringify(tasks));
    } catch (error) {
        console.error("Task saving error:", error);
        alert("Unable to save tasks in this browser.");
    }
}

// =========================================
// ESCAPE HTML
// =========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// =========================================
// UPDATE STATS & PROGRESS
// =========================================

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;

    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    progressPercent.textContent = `${percentage}%`;
    progressFill.style.width = `${percentage}%`;

    if (total === 0) {
        progressMessage.textContent =
            "Start completing tasks to track your progress 🚀";
    } else if (percentage === 100) {
        progressMessage.textContent =
            "Amazing! All tasks completed. You're a legend! 🏆";
    } else if (percentage >= 75) {
        progressMessage.textContent =
            "Almost there! Keep pushing, you're doing great! 🔥";
    } else if (percentage >= 50) {
        progressMessage.textContent =
            "Halfway there! Keep up the momentum! 💪";
    } else if (percentage > 0) {
        progressMessage.textContent =
            "Great start! Keep completing your tasks! 🚀";
    } else {
        progressMessage.textContent =
            "Let's get started! Complete your first task today ✨";
    }
}

// =========================================
// RENDER TASKS
// =========================================

function renderTasks() {
    const filteredTasks = tasks.filter(task => {
        const matchesSearch = String(task.title || "")
            .toLowerCase()
            .includes(searchText.toLowerCase());

        const matchesFilter =
            currentFilter === "all" ||
            (currentFilter === "pending" && !task.completed) ||
            (currentFilter === "completed" && task.completed) ||
            (currentFilter === "important" && task.important);

        return matchesSearch && matchesFilter;
    });

    // EMPTY STATE
    if (filteredTasks.length === 0) {
        let message = "Add your first task to get started.";

        if (searchText) {
            message = "No tasks match your search.";
        } else if (currentFilter === "completed") {
            message = "No completed tasks yet.";
        } else if (currentFilter === "pending") {
            message = "No pending tasks. You're all caught up!";
        } else if (currentFilter === "important") {
            message = "You haven't marked any important tasks yet.";
        }

        taskList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <h3>No tasks found!</h3>
                <p>${escapeHTML(message)}</p>
            </div>
        `;
        return;
    }

    // TASK CARDS
    taskList.innerHTML = filteredTasks.map(task => {
        const priority = task.priority || "medium";
        const priorityClass = `priority-${priority}`;
        const priorityLabel =
            priority.charAt(0).toUpperCase() + priority.slice(1);

        const dateHTML = task.dueDate
            ? `<span class="date-badge">📅 ${escapeHTML(task.dueDate)}</span>`
            : "";

        return `
            <div class="task-card ${task.completed ? "completed" : ""}"
                 data-id="${escapeHTML(task.id)}">

                <input
                    type="checkbox"
                    class="task-check"
                    data-action="complete"
                    ${task.completed ? "checked" : ""}
                    aria-label="Complete task"
                >

                <div class="task-content">
                    <div class="task-title">
                        ${escapeHTML(task.title)}
                    </div>

                    <div class="task-meta">
                        <span class="priority-badge ${escapeHTML(priorityClass)}">
                            ${escapeHTML(priorityLabel)} Priority
                        </span>
                        ${dateHTML}
                    </div>
                </div>

                <div class="task-actions">
                    <button
                        class="task-action-btn important ${task.important ? "active" : ""}"
                        data-action="important"
                        title="Toggle important"
                    >${task.important ? "★" : "☆"}</button>

                    <button
                        class="task-action-btn delete"
                        data-action="delete"
                        title="Delete task"
                    >🗑</button>
                </div>

            </div>
        `;
    }).join("");
}

// =========================================
// CREATE TASK MODAL
// =========================================

const modalHTML = `
    <div class="tf-modal-overlay" id="taskModal" style="display:none;">
        <div class="tf-modal-box">

            <div class="tf-modal-header">
                <h2>Create New Task</h2>

                <button
                    class="tf-modal-close"
                    id="closeModal"
                    type="button"
                >×</button>
            </div>

            <form id="taskForm">

                <div class="tf-form-group">
                    <label for="taskTitle">Task Name</label>

                    <input
                        type="text"
                        id="taskTitle"
                        placeholder="What do you need to do?"
                        maxlength="120"
                        required
                    >
                </div>

                <div class="tf-form-group">
                    <label for="taskPriority">Priority</label>

                    <select id="taskPriority">
                        <option value="low">Low</option>
                        <option value="medium" selected>Medium</option>
                        <option value="high">High</option>
                    </select>
                </div>

                <div class="tf-form-group">
                    <label for="taskDate">Due Date (Optional)</label>
                    <input type="date" id="taskDate">
                </div>

                <div class="tf-modal-actions">
                    <button
                        type="button"
                        class="tf-cancel-btn"
                        id="cancelModal"
                    >Cancel</button>

                    <button type="submit" class="tf-save-btn">
                        Create Task
                    </button>
                </div>

            </form>
        </div>
    </div>
`;

document.body.insertAdjacentHTML("beforeend", modalHTML);

// MODAL ELEMENTS
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskPriorityInput = document.getElementById("taskPriority");
const taskDateInput = document.getElementById("taskDate");

const closeModalBtn = document.getElementById("closeModal");
const cancelModalBtn = document.getElementById("cancelModal");

// =========================================
// OPEN & CLOSE MODAL
// =========================================

function openTaskModal() {
    taskModal.style.display = "flex";
    taskTitleInput.focus();
}

function closeTaskModal() {
    taskModal.style.display = "none";
    taskForm.reset();
}

// =========================================
// ADD TASK
// =========================================

function addTask(title, priority, dueDate) {
    const newTask = {
        id: Date.now().toString(),
        title: title,
        completed: false,
        important: false,
        priority: priority,
        dueDate: dueDate,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);

    saveTasks();
    renderTasks();
    updateStats();
}

// MODAL BUTTON EVENTS
addTaskBtn.addEventListener("click", openTaskModal);
closeModalBtn.addEventListener("click", closeTaskModal);
cancelModalBtn.addEventListener("click", closeTaskModal);

// CLOSE WHEN CLICKING OUTSIDE
taskModal.addEventListener("click", event => {
    if (event.target === taskModal) {
        closeTaskModal();
    }
});

// CLOSE WITH ESCAPE
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && taskModal.style.display === "flex") {
        closeTaskModal();
    }
});

// FORM SUBMIT
taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const title = taskTitleInput.value.trim();
    const priority = taskPriorityInput.value;
    const dueDate = taskDateInput.value;

    if (!title) return;

    addTask(title, priority, dueDate);
    closeTaskModal();
});

// =========================================
// TASK ACTIONS (IMPORTANT / DELETE)
// =========================================

taskList.addEventListener("click", event => {
    const actionButton = event.target.closest("[data-action]");

    if (!actionButton || actionButton.type === "checkbox") {
        return;
    }

    const taskCard = actionButton.closest(".task-card");
    if (!taskCard) return;

    const taskId = taskCard.dataset.id;
    const action = actionButton.dataset.action;

    const task = tasks.find(item => String(item.id) === taskId);
    if (!task) return;

    if (action === "important") {
        task.important = !task.important;
    }

    if (action === "delete") {
        tasks = tasks.filter(item => String(item.id) !== taskId);
    }

    saveTasks();
    renderTasks();
    updateStats();
});

// =========================================
// COMPLETE / UNCOMPLETE TASK
// =========================================

taskList.addEventListener("change", event => {
    if (event.target.dataset.action !== "complete") return;

    const taskCard = event.target.closest(".task-card");
    if (!taskCard) return;

    const taskId = taskCard.dataset.id;
    const task = tasks.find(item => String(item.id) === taskId);
    if (!task) return;

    task.completed = event.target.checked;

    saveTasks();
    renderTasks();
    updateStats();
});

// =========================================
// SEARCH TASKS
// =========================================

searchInput.addEventListener("input", () => {
    searchText = searchInput.value.trim();
    renderTasks();
});

// =========================================
// FILTER BUTTONS
// =========================================

filterBtns.forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        filterBtns.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        renderTasks();
    });
});

// =========================================
// SIDEBAR NAVIGATION
// =========================================

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const page = link.dataset.page;

        // Active sidebar link
        navLinks.forEach(nav => nav.classList.remove("active"));
        link.classList.add("active");

        // Select filter
        if (page === "important") {
            currentFilter = "important";
        } else {
            currentFilter = "all";
        }

        // Reset search
        searchText = "";
        searchInput.value = "";

        // Update filter buttons
        filterBtns.forEach(btn => {
            btn.classList.toggle(
                "active",
                btn.dataset.filter === currentFilter
            );
        });

        // Update headings
        const heading = document.getElementById("taskHeading");
        const subheading = document.getElementById("taskSubheading");

        if (page === "important") {
            heading.textContent = "Important Tasks";
            subheading.textContent = "Your starred tasks";
        } else {
            heading.textContent = "My Tasks";
            subheading.textContent = "Manage your daily activities";
        }

        renderTasks();

        // SCROLL TO TASK SECTION
        if (page === "tasks" || page === "important") {
            const taskSection =
                document.querySelector(".task-section") ||
                taskList.closest("section") ||
                taskList;

            taskSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

        // DASHBOARD - SCROLL TO TOP
        if (page === "dashboard") {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }
    });
});

// =========================================
// INITIALIZE APP
// =========================================

renderTasks();
updateStats();