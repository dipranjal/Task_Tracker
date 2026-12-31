// Task Management Application
document.addEventListener("DOMContentLoaded", function () {
    // Check authentication
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
        window.location.href = 'index.html';
        return;
    }

    // Initialize variables
    let tasks = JSON.parse(localStorage.getItem(`tasks_${user.email}`)) || [];
    let currentView = "dashboard";
    let currentFilter = "all";
    let showArchived = false;
    let pendingAction = null;
    let actionTaskId = null;
    let isEditing = false; // Added this variable
    let currentEditTaskId = null; // Added to track which task is being edited

    // DOM Elements
    const appSidebar = document.getElementById("app-sidebar");
    const sidebarOverlay = document.getElementById("sidebar-overlay");
    const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
    const tasksContainer = document.getElementById("tasks-container");
    const pageTitle = document.getElementById("page-title");
    const addTaskBtn = document.getElementById("add-task-btn");
    const openAddTaskBtn = document.getElementById("open-add-task");
    const tasksAddTaskBtn = document.getElementById("tasks-add-task");
    const emptyAddTaskBtn = document.getElementById("empty-add-task");
    const filterArchivedBtn = document.getElementById("filter-archived");
    const refreshDashboardBtn = document.getElementById("refresh-dashboard");
    const taskForm = document.getElementById("task-form");
    const addTaskModal = new bootstrap.Modal(document.getElementById("addTaskModal"));
    const taskModalLabel = document.getElementById("addTaskModalLabel"); // Fixed ID - should match HTML
    const confirmationModal = new bootstrap.Modal(document.getElementById("confirmationModal"));
    const confirmActionBtn = document.getElementById("confirmAction");
    const confirmationMessage = document.getElementById("confirmationMessage");
    const userNameDisplay = document.getElementById("user-name");
    const userAvatar = document.getElementById("user-avatar");
    const logoutBtn = document.getElementById("logout-btn");

    // Charts
    let statusChart = null;
    let categoryChart = null;

    // Quotes database
    const quotes = [
        {
            text: "The secret of getting ahead is getting started.",
            author: "Mark Twain"
        },
        {
            text: "It does not matter how slowly you go as long as you do not stop.",
            author: "Confucius"
        },
        {
            text: "The future depends on what you do today.",
            author: "Mahatma Gandhi"
        },
        {
            text: "Don't watch the clock; do what it does. Keep going.",
            author: "Sam Levenson"
        },
        {
            text: "The way to get started is to quit talking and begin doing.",
            author: "Walt Disney"
        },
        {
            text: "Productivity is never an accident. It is always the result of a commitment to excellence, intelligent planning, and focused effort.",
            author: "Paul J. Meyer"
        }
    ];

    // Get CSS variable value
    function getCSSVariable(variable) {
        return getComputedStyle(document.body).getPropertyValue(variable).trim();
    }

    // Initialize user greeting
    function initializeUserGreeting() {
        if (user && user.name) {
            userNameDisplay.textContent = user.name;
            userAvatar.textContent = user.name.charAt(0).toUpperCase();
            
            // Update date and time
            updateDateTime();
            setInterval(updateDateTime, 60000); // Update every minute
        }
    }

    // Update date and time display
    function updateDateTime() {
        const now = new Date();
        const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const timeOptions = { hour: '2-digit', minute: '2-digit', hour12: true };
        
        const dateStr = now.toLocaleDateString('en-US', dateOptions);
        const timeStr = now.toLocaleTimeString('en-US', timeOptions);
        
        document.getElementById('current-date').textContent = dateStr;
        document.getElementById('current-time').textContent = timeStr;
    }

    // Display random quote
    function displayQuote() {
        const today = new Date().toDateString();
        const savedQuote = localStorage.getItem(`quote_${today}_${user.email}`);
        
        if (savedQuote) {
            const quote = JSON.parse(savedQuote);
            document.getElementById('quote-text').textContent = quote.text;
            document.getElementById('quote-author').textContent = `- ${quote.author}`;
        } else {
            const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
            document.getElementById('quote-text').textContent = randomQuote.text;
            document.getElementById('quote-author').textContent = `- ${randomQuote.author}`;
            
            localStorage.setItem(`quote_${today}_${user.email}`, JSON.stringify(randomQuote));
        }
    }

    // Theme Switcher
    const themeButtons = document.querySelectorAll(".theme-btn");
    themeButtons.forEach((btn) => {
        btn.addEventListener("click", function () {
            const theme = this.getAttribute("data-theme");
            
            // Remove all theme classes
            document.body.classList.remove("theme-dark", "theme-light", "theme-blue", "theme-green");
            
            // Add the selected theme class
            document.body.classList.add(theme);

            // Update active theme button
            themeButtons.forEach((b) => b.classList.remove("active"));
            this.classList.add("active");

            // Save theme preference
            localStorage.setItem("theme", theme);

            showToast("Theme changed to " + theme.replace("theme-", "") + " mode");

            // Update charts if they exist
            if (currentView === "dashboard") {
                setTimeout(() => {
                    updateDashboard();
                }, 100);
            }
        });
    });

    // Load saved theme
    const savedTheme = localStorage.getItem("theme") || "theme-dark";
    document.body.className = savedTheme;
    themeButtons.forEach((btn) => {
        if (btn.getAttribute("data-theme") === savedTheme) {
            btn.classList.add("active");
        }
    });

    // Mobile Menu Toggle
    mobileMenuToggle.addEventListener("click", function () {
        appSidebar.classList.toggle("active");
        sidebarOverlay.classList.toggle("active");
    });

    sidebarOverlay.addEventListener("click", function () {
        appSidebar.classList.remove("active");
        this.classList.remove("active");
    });

    // Sidebar Navigation
    const sidebarLinks = document.querySelectorAll(".sidebar-menu a");
    sidebarLinks.forEach((link) => {
        link.addEventListener("click", function (e) {
            e.preventDefault();

            // Update active link
            sidebarLinks.forEach((l) => l.classList.remove("active"));
            this.classList.add("active");

            // Update view based on data attribute
            const view = this.getAttribute("data-view");
            const filter = this.getAttribute("data-filter");

            if (view) {
                switchView(view);
            }

            if (filter) {
                currentFilter = filter;
                if (currentView === "all-tasks" || currentView.startsWith("tasks")) {
                    renderTasks();
                }
            }

            // Close mobile sidebar
            if (window.innerWidth <= 992) {
                appSidebar.classList.remove("active");
                sidebarOverlay.classList.remove("active");
            }
        });
    });

    // Switch between dashboard and tasks view
    function switchView(view) {
        currentView = view;

        if (view === "dashboard") {
            document.getElementById("dashboard-view").style.display = "block";
            document.getElementById("tasks-view").style.display = "none";
            updateDashboard();
        } else {
            document.getElementById("dashboard-view").style.display = "none";
            document.getElementById("tasks-view").style.display = "block";
            updatePageTitle(view);
            renderTasks();
        }
    }

    // Filter Archived Button
    filterArchivedBtn.addEventListener("click", function () {
        showArchived = !showArchived;
        this.innerHTML = showArchived
            ? '<i class="bi bi-archive"></i> Hide Archived'
            : '<i class="bi bi-archive"></i> Show Archived';
        renderTasks();
    });

    // Refresh Dashboard
    refreshDashboardBtn.addEventListener("click", function () {
        updateDashboard();
        showToast("Dashboard refreshed", "success");
    });

    // Add Task Button Events
    addTaskBtn.addEventListener("click", openTaskModalForAdd);
    openAddTaskBtn.addEventListener("click", openTaskModalForAdd);
    tasksAddTaskBtn.addEventListener("click", openTaskModalForAdd);
    if (emptyAddTaskBtn) {
        emptyAddTaskBtn.addEventListener("click", openTaskModalForAdd);
    }

    // Confirmation Modal Handler
    confirmActionBtn.addEventListener("click", function () {
        if (pendingAction && actionTaskId !== null) {
            if (pendingAction === "complete") {
                updateTaskStatus(actionTaskId, "completed");
            } else if (pendingAction === "archive") {
                archiveTask(actionTaskId, true);
            } else if (pendingAction === "unarchive") {
                archiveTask(actionTaskId, false);
            } else if (pendingAction === "cancel") {
                updateTaskStatus(actionTaskId, "cancelled");
            } else if (pendingAction === "delete") {
                deleteTask(actionTaskId);
            }

            // Reset action variables
            pendingAction = null;
            actionTaskId = null;

            // Close modal
            confirmationModal.hide();
        }
    });

    // Task Form Submission - UPDATED TO HANDLE BOTH ADD AND EDIT
    taskForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const title = document.getElementById("task-title").value;
        const category = document.getElementById("task-category").value;
        const description = document.getElementById("task-description").value;
        const dueDate = document.getElementById("task-due-date").value;
        const priority = document.getElementById("task-priority").value;
        const status = document.getElementById("task-status").value;

        if (isEditing && currentEditTaskId) {
            // Update existing task
            updateTask(currentEditTaskId, {
                title,
                category,
                description,
                dueDate,
                priority,
                status
            });
        } else {
            // Create new task
            const newTask = {
                id: Date.now(),
                title: title,
                category: category,
                description: description,
                dueDate: dueDate,
                priority: priority,
                status: status,
                createdAt: new Date().toISOString(),
                archived: false,
                userEmail: user.email
            };

            // Add to tasks array
            tasks.push(newTask);
            showToast("Task added successfully!", "success");
        }

        // Save to localStorage
        saveTasks();

        // Close modal and reset form
        addTaskModal.hide();
        resetTaskForm();

        // Update views
        if (currentView === "dashboard") {
            updateDashboard();
        } else {
            renderTasks();
        }
    });

    // Initialize the app
    initializeUserGreeting();
    displayQuote();
    updateStats();
    switchView("dashboard");

    // Functions
    function openTaskModalForAdd() {
        isEditing = false;
        currentEditTaskId = null;
        taskModalLabel.textContent = "Add New Task";
        resetTaskForm();
        
        // Set default due date to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById("task-due-date").valueAsDate = tomorrow;

        addTaskModal.show();
    }
    
    function openTaskModalForEdit(taskId) {
        const task = tasks.find(t => t.id == taskId);
        if (!task) return;

        isEditing = true;
        currentEditTaskId = taskId;
        taskModalLabel.textContent = "Edit Task";
        
        // Populate form with task data
        document.getElementById("task-title").value = task.title;
        document.getElementById("task-category").value = task.category;
        document.getElementById("task-description").value = task.description || '';
        document.getElementById("task-due-date").value = task.dueDate || '';
        document.getElementById("task-priority").value = task.priority;
        document.getElementById("task-status").value = task.status;

        addTaskModal.show();
    }
    
    function resetTaskForm() {
        document.getElementById("task-title").value = '';
        document.getElementById("task-category").value = 'personal';
        document.getElementById("task-description").value = '';
        document.getElementById("task-due-date").value = '';
        document.getElementById("task-priority").value = 'medium';
        document.getElementById("task-status").value = 'pending';
    }
    
    function updateTask(taskId, updates) {
        const taskIndex = tasks.findIndex((task) => task.id == taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex] = { ...tasks[taskIndex], ...updates };
            saveTasks();
            showToast("Task updated successfully!", "success");
        }
    }

    function updatePageTitle(view) {
        const titles = {
            "all-tasks": "All Tasks",
            "pending-tasks": "Pending Tasks",
            "completed-tasks": "Completed Tasks",
            "archived-tasks": "Archived Tasks",
            "cancelled-tasks": "Cancelled Tasks",
        };

        pageTitle.textContent = titles[view] || "All Tasks";
    }

    function renderTasks() {
        // Filter tasks for current user
        let filteredTasks = tasks.filter(task => task.userEmail === user.email);

        // Apply status filter
        if (currentView === "pending-tasks") {
            filteredTasks = filteredTasks.filter((task) => task.status === "pending");
        } else if (currentView === "completed-tasks") {
            filteredTasks = filteredTasks.filter((task) => task.status === "completed");
        } else if (currentView === "archived-tasks") {
            filteredTasks = filteredTasks.filter((task) => task.archived);
        } else if (currentView === "cancelled-tasks") {
            filteredTasks = filteredTasks.filter((task) => task.status === "cancelled");
        } else {
            // For all tasks view, show non-archived by default
            if (!showArchived) {
                filteredTasks = filteredTasks.filter((task) => !task.archived);
            }
        }

        // Apply category filter
        if (currentFilter !== "all") {
            filteredTasks = filteredTasks.filter(
                (task) => task.category === currentFilter
            );
        }

        // Update task counts in sidebar
        updateTaskCounts();

        // If no tasks, show empty state
        if (filteredTasks.length === 0) {
            tasksContainer.innerHTML = `
                <div class="empty-state">
                    <i class="bi bi-clipboard-check"></i>
                    <h3>No tasks found</h3>
                    <p>${
                        currentView === "all-tasks" && currentFilter === "all"
                        ? "Get started by creating your first task"
                        : "Try changing your filters to see more tasks"
                    }</p>
                    ${
                        currentView === "all-tasks" && currentFilter === "all"
                        ? '<button class="btn btn-primary mt-3" id="empty-add-task"><i class="bi bi-plus-circle"></i> Add Your First Task</button>'
                        : ""
                    }
                </div>
            `;

            // Reattach event listener for empty state button
            const emptyBtn = document.getElementById("empty-add-task");
            if (emptyBtn) {
                emptyBtn.addEventListener("click", openTaskModalForAdd);
            }

            return;
        }

        // Sort tasks by due date (soonest first) and priority
        filteredTasks.sort((a, b) => {
            // First, sort by priority (high > medium > low)
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];

            if (priorityDiff !== 0) return priorityDiff;

            // Then sort by due date (soonest first)
            if (a.dueDate && b.dueDate) {
                return new Date(a.dueDate) - new Date(b.dueDate);
            }

            // Tasks without due date go last
            if (!a.dueDate && b.dueDate) return 1;
            if (a.dueDate && !b.dueDate) return -1;

            return 0;
        });

        // Render tasks
        tasksContainer.innerHTML = filteredTasks
            .map(
                (task) => `
                    <div class="task-card" data-task-id="${task.id}">
                        <div class="task-header">
                            <div class="task-title-wrapper">
                                <h3 class="task-title ${task.status === "completed" ? "completed" : ""}">${task.title}</h3>
                                <span class="task-category category-${task.category}">${task.category.charAt(0).toUpperCase() + task.category.slice(1)}</span>
                            </div>
                            <span class="status-badge status-${task.status}">${task.status.charAt(0).toUpperCase() + task.status.slice(1)}</span>
                        </div>
                        
                        ${task.description ? `<p class="task-description">${task.description}</p>` : ""}
                        
                        <div class="task-footer">
                            <div class="task-meta">
                                <div class="task-date">
                                    <i class="bi bi-calendar-event"></i>
                                    ${task.dueDate ? `Due: ${formatDate(task.dueDate)}` : "No due date"}
                                </div>
                                <div class="task-priority">
                                    <i class="bi bi-flag${task.priority === "high" ? "-fill" : ""}"></i>
                                    ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                                </div>
                            </div>
                            
                            <div class="task-actions">
                            <button class="btn-action edit-task" title="Edit Task">
                                            <i class="bi bi-pencil"></i>
                                        </button>
                                ${task.status !== "completed" ? `<button class="btn-action complete-task" title="Mark as Complete"><i class="bi bi-check-circle"></i></button>` : ""}
                                ${!task.archived ? `<button class="btn-action archive-task" title="Archive Task"><i class="bi bi-archive"></i></button>` : `<button class="btn-action unarchive-task" title="Unarchive Task"><i class="bi bi-archive"></i></button>`}
                                ${task.status !== "cancelled" ? `<button class="btn-action cancel-task" title="Cancel Task"><i class="bi bi-x-circle"></i></button>` : ""}
                                <button class="btn-action delete-task" title="Delete Task"><i class="bi bi-trash"></i></button>
                            </div>
                        </div>
                    </div>
                `
            )
            .join("");

        // Attach event listeners to action buttons
        attachTaskEventListeners();
    }

    function attachTaskEventListeners() {
        // Edit task buttons
        document.querySelectorAll(".edit-task").forEach((btn) => {
            btn.addEventListener("click", function () {
                const taskId = parseInt(this.closest(".task-card").getAttribute("data-task-id"));
                openTaskModalForEdit(taskId);
            });
        });

        // Complete task buttons
        document.querySelectorAll(".complete-task").forEach((btn) => {
            btn.addEventListener("click", function () {
                const taskId = parseInt(this.closest(".task-card").getAttribute("data-task-id"));
                showConfirmation("complete", taskId, "Are you sure you want to mark this task as completed?");
            });
        });

        // Archive task buttons
        document.querySelectorAll(".archive-task").forEach((btn) => {
            btn.addEventListener("click", function () {
                const taskId = parseInt(this.closest(".task-card").getAttribute("data-task-id"));
                showConfirmation("archive", taskId, "Are you sure you want to archive this task?");
            });
        });

        // Unarchive task buttons
        document.querySelectorAll(".unarchive-task").forEach((btn) => {
            btn.addEventListener("click", function () {
                const taskId = parseInt(this.closest(".task-card").getAttribute("data-task-id"));
                showConfirmation("unarchive", taskId, "Are you sure you want to unarchive this task?");
            });
        });

        // Cancel task buttons
        document.querySelectorAll(".cancel-task").forEach((btn) => {
            btn.addEventListener("click", function () {
                const taskId = parseInt(this.closest(".task-card").getAttribute("data-task-id"));
                showConfirmation("cancel", taskId, "Are you sure you want to cancel this task?");
            });
        });

        // Delete task buttons
        document.querySelectorAll(".delete-task").forEach((btn) => {
            btn.addEventListener("click", function () {
                const taskId = parseInt(this.closest(".task-card").getAttribute("data-task-id"));
                showConfirmation("delete", taskId, "Are you sure you want to delete this task? This action cannot be undone.");
            });
        });
    }

    function showConfirmation(action, taskId, message) {
        pendingAction = action;
        actionTaskId = taskId;
        confirmationMessage.textContent = message;
        
        // Set confirm button color based on action
        const confirmBtn = document.getElementById("confirmAction");
        if (action === "delete") {
            confirmBtn.className = "btn btn-danger";
        } else {
            confirmBtn.className = "btn btn-primary";
        }
        
        confirmationModal.show();
    }

    function updateTaskStatus(taskId, status) {
        const taskIndex = tasks.findIndex((task) => task.id === taskId);

        if (taskIndex !== -1) {
            tasks[taskIndex].status = status;
            saveTasks();

            if (currentView === "dashboard") {
                updateDashboard();
            } else {
                renderTasks();
            }

            const statusText = status.charAt(0).toUpperCase() + status.slice(1);
            showToast(`Task marked as ${statusText}`, "success");
        }
    }

    function archiveTask(taskId, archive) {
        const taskIndex = tasks.findIndex((task) => task.id === taskId);

        if (taskIndex !== -1) {
            tasks[taskIndex].archived = archive;
            saveTasks();

            if (currentView === "dashboard") {
                updateDashboard();
            } else {
                renderTasks();
            }

            showToast(`Task ${archive ? "archived" : "unarchived"}`, "info");
        }
    }

    function deleteTask(taskId) {
        tasks = tasks.filter((task) => task.id !== taskId);
        saveTasks();

        if (currentView === "dashboard") {
            updateDashboard();
        } else {
            renderTasks();
        }

        showToast("Task deleted successfully", "warning");
    }

    function saveTasks() {
        localStorage.setItem(`tasks_${user.email}`, JSON.stringify(tasks));
        updateStats();
    }

    function updateTaskCounts() {
        const userTasks = tasks.filter(task => task.userEmail === user.email);
        const allCount = userTasks.filter((task) => !task.archived).length;
        const pendingCount = userTasks.filter((task) => task.status === "pending" && !task.archived).length;
        const completedCount = userTasks.filter((task) => task.status === "completed" && !task.archived).length;
        const archivedCount = userTasks.filter((task) => task.archived).length;
        const cancelledCount = userTasks.filter((task) => task.status === "cancelled" && !task.archived).length;

        document.getElementById("all-count").textContent = allCount;
        document.getElementById("pending-count").textContent = pendingCount;
        document.getElementById("completed-count").textContent = completedCount;
        document.getElementById("archived-count").textContent = archivedCount;
        document.getElementById("cancelled-count").textContent = cancelledCount;
    }

    function updateStats() {
        const userTasks = tasks.filter(task => task.userEmail === user.email);
        document.getElementById("total-tasks").textContent = userTasks.length;

        const completedTasks = userTasks.filter((task) => task.status === "completed").length;
        const completionPercentage = userTasks.length > 0 ? Math.round((completedTasks / userTasks.length) * 100) : 0;
        document.getElementById("completed-percentage").textContent = `${completionPercentage}%`;

        updateTaskCounts();
    }

    function updateDashboard() {
        const userTasks = tasks.filter(task => task.userEmail === user.email);
        
        // Update dashboard stats
        const totalTasks = userTasks.length;
        const completedTasks = userTasks.filter((task) => task.status === "completed").length;
        const pendingTasks = userTasks.filter((task) => task.status === "pending" && !task.archived).length;
        const overdueTasks = userTasks.filter((task) => {
            if (!task.dueDate || task.status === "completed" || task.archived) return false;
            return new Date(task.dueDate) < new Date();
        }).length;

        const activeTasks = userTasks.filter((task) => !task.archived).length;
        const activePercent = totalTasks > 0 ? Math.round((activeTasks / totalTasks) * 100) : 0;
        const completedRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        const pendingRate = totalTasks > 0 ? Math.round((pendingTasks / totalTasks) * 100) : 0;
        const overdueRate = totalTasks > 0 ? Math.round((overdueTasks / totalTasks) * 100) : 0;

        // Update numbers
        document.getElementById("dashboard-total").textContent = totalTasks;
        document.getElementById("dashboard-completed").textContent = completedTasks;
        document.getElementById("dashboard-pending").textContent = pendingTasks;
        document.getElementById("dashboard-overdue").textContent = overdueTasks;

        // Update percentages
        document.getElementById("active-percent").textContent = `${activePercent}%`;
        document.getElementById("completed-rate").textContent = `${completedRate}%`;
        document.getElementById("pending-rate").textContent = `${pendingRate}%`;
        document.getElementById("overdue-rate").textContent = `${overdueRate}%`;

        // Update progress bars
        document.getElementById("active-progress").style.width = `${activePercent}%`;
        document.getElementById("completed-progress").style.width = `${completedRate}%`;
        document.getElementById("pending-progress").style.width = `${pendingRate}%`;
        document.getElementById("overdue-progress").style.width = `${overdueRate}%`;

        // Update charts
        updateCharts();

        // Update priority and upcoming tasks
        updatePriorityTasks();
        updateUpcomingTasks();
    }

    function updateCharts() {
        const userTasks = tasks.filter(task => task.userEmail === user.email);
        
        // Get current primary color
        const primaryColor = getCSSVariable('--primary-color') || '#6366f1';
        
        // Status Distribution Chart
        const statusData = {
            pending: userTasks.filter((task) => task.status === "pending" && !task.archived).length,
            completed: userTasks.filter((task) => task.status === "completed" && !task.archived).length,
            cancelled: userTasks.filter((task) => task.status === "cancelled" && !task.archived).length,
            archived: userTasks.filter((task) => task.archived).length,
        };

        if (statusChart) {
            statusChart.destroy();
        }

        const statusOptions = {
            chart: {
                type: "donut",
                height: "100%",
                background: "transparent",
                foreColor: getCSSVariable('--text-color'),
            },
            series: [statusData.pending, statusData.completed, statusData.cancelled, statusData.archived],
            labels: ["Pending", "Completed", "Cancelled", "Archived"],
            colors: ["#f59e0b", "#10b981", "#ef4444", "#6b7280"],
            legend: {
                position: "bottom",
                labels: {
                    colors: getCSSVariable('--text-color'),
                },
            },
            responsive: [{
                breakpoint: 480,
                options: {
                    chart: { width: 300 },
                    legend: { position: "bottom" },
                },
            }],
        };

        statusChart = new ApexCharts(document.querySelector("#status-chart"), statusOptions);
        statusChart.render();

        // Category Distribution Chart
        const categoryData = {
            work: userTasks.filter((task) => task.category === "work").length,
            personal: userTasks.filter((task) => task.category === "personal").length,
            health: userTasks.filter((task) => task.category === "health").length,
        };

        if (categoryChart) {
            categoryChart.destroy();
        }

        const categoryOptions = {
            chart: {
                type: "pie",
                height: "100%",
                background: "transparent",
                foreColor: getCSSVariable('--text-color'),
            },
            series: [categoryData.work, categoryData.personal, categoryData.health],
            labels: ["Work", "Personal", "Health"],
            colors: [primaryColor, "#8b5cf6", "#10b981"],
            legend: {
                position: "bottom",
                labels: {
                    colors: getCSSVariable('--text-color'),
                },
            },
            responsive: [{
                breakpoint: 480,
                options: {
                    chart: { width: 300 },
                    legend: { position: "bottom" },
                },
            }],
        };

        categoryChart = new ApexCharts(document.querySelector("#category-chart"), categoryOptions);
        categoryChart.render();
    }

    function updatePriorityTasks() {
        const userTasks = tasks.filter(task => task.userEmail === user.email);
        const priorityTasks = userTasks
            .filter((task) => task.priority === "high" && task.status === "pending" && !task.archived)
            .slice(0, 5);

        const container = document.getElementById("priority-tasks");

        if (priorityTasks.length === 0) {
            container.innerHTML = '<div class="text-center py-4" style="color: var(--text-color); opacity: 0.7;">No high priority tasks</div>';
            return;
        }

        container.innerHTML = priorityTasks
            .map(
                (task) => `
                    <div class="insight-item">
                        <div>
                            <div style="font-weight: 600; color: var(--text-color);">${task.title}</div>
                            <small style="color: var(--text-color); opacity: 0.7;">${task.category.charAt(0).toUpperCase() + task.category.slice(1)}</small>
                        </div>
                        <div>
                            <span class="priority-high">High</span>
                        </div>
                    </div>
                `
            )
            .join("");
    }

    function updateUpcomingTasks() {
        const userTasks = tasks.filter(task => task.userEmail === user.email);
        const upcomingTasks = userTasks
            .filter((task) => {
                if (!task.dueDate || task.status === "completed" || task.archived) return false;
                const dueDate = new Date(task.dueDate);
                const today = new Date();
                const nextWeek = new Date(today);
                nextWeek.setDate(today.getDate() + 7);
                return dueDate >= today && dueDate <= nextWeek;
            })
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 5);

        const container = document.getElementById("upcoming-tasks");

        if (upcomingTasks.length === 0) {
            container.innerHTML = '<div class="text-center py-4" style="color: var(--text-color); opacity: 0.7;">No upcoming deadlines</div>';
            return;
        }

        container.innerHTML = upcomingTasks
            .map(
                (task) => `
                    <div class="insight-item">
                        <div>
                            <div style="font-weight: 600; color: var(--text-color);">${task.title}</div>
                            <small style="color: var(--text-color); opacity: 0.7;">${formatDate(task.dueDate)}</small>
                        </div>
                        <div>
                            <span class="${task.priority === "high" ? "priority-high" : task.priority === "medium" ? "priority-medium" : "priority-low"}">
                                ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                            </span>
                        </div>
                    </div>
                `
            )
            .join("");
    }

    function formatDate(dateString) {
        if (!dateString) return "No date";
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    }

    function showToast(message, type = "info") {
        const backgroundColor =
            type === "success"
                ? "#10b981"
                : type === "warning"
                ? "#f59e0b"
                : type === "error"
                ? "#ef4444"
                : "#3b82f6";

        Toastify({
            text: message,
            duration: 3000,
            gravity: "top",
            position: "right",
            backgroundColor: backgroundColor,
            stopOnFocus: true,
            className: "toastify-custom",
        }).showToast();
    }

    // Logout functionality
    logoutBtn.addEventListener('click', function() {
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    });

    // Initialize with some sample tasks if empty
    const userTasks = tasks.filter(task => task.userEmail === user.email);
    if (userTasks.length === 0) {
        const sampleTasks = [
            {
                id: 1,
                title: "Complete project proposal",
                category: "work",
                description: "Finish the proposal document for the upcoming client meeting",
                dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
                priority: "high",
                status: "pending",
                createdAt: new Date().toISOString(),
                archived: false,
                userEmail: user.email
            },
            {
                id: 2,
                title: "Morning workout",
                category: "health",
                description: "30 minutes of cardio and strength training",
                dueDate: new Date().toISOString().split("T")[0],
                priority: "medium",
                status: "completed",
                createdAt: new Date().toISOString(),
                archived: false,
                userEmail: user.email
            },
            {
                id: 3,
                title: "Grocery shopping",
                category: "personal",
                description: "Buy vegetables, fruits, and household supplies",
                dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
                priority: "medium",
                status: "pending",
                createdAt: new Date().toISOString(),
                archived: false,
                userEmail: user.email
            },
            {
                id: 4,
                title: "Plan weekend trip",
                category: "personal",
                description: "Research destinations and book accommodations",
                dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
                priority: "low",
                status: "pending",
                createdAt: new Date().toISOString(),
                archived: false,
                userEmail: user.email
            },
        ];

        tasks = [...tasks, ...sampleTasks];
        saveTasks();
        updateDashboard();
    }
});