// JavaScript Code
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    renderTasks();
    updateStats();
    
    // Set minimum date to today
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('taskDue').min = now.toISOString().slice(0, 16);
    
    // Auto-save every 30 seconds
    setInterval(saveTasks, 30000);
    
    // Check for overdue tasks every minute
    setInterval(checkOverdueTasks, 60000);
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'Enter') {
            addTask();
        }
        if (e.key === 'Escape') {
            document.getElementById('searchBox').value = '';
            searchTasks();
        }
    });
});

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function addTask() {
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const due = document.getElementById('taskDue').value;
    const priority = document.getElementById('taskPriority').value;

    if (!title) {
        showNotification('Please enter a task title!', 'error');
        return;
    }

    const task = {
        id: generateId(),
        title,
        description,
        due: due || null,
        priority,
        status: 'pending',
        createdAt: new Date().toISOString(),
        completedAt: null
    };

    tasks.unshift(task);
    saveTasks();
    renderTasks();
    updateStats();
    clearForm();
    showNotification('Task added successfully! 🎉', 'success');
}

function clearForm() {
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDescription').value = '';
    document.getElementById('taskDue').value = '';
    document.getElementById('taskPriority').value = 'medium';
}

function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(task => task.id !== id);
        saveTasks();
        renderTasks();
        updateStats();
        showNotification('Task deleted successfully! 🗑️', 'info');
    }
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        if (task.status === 'completed') {
            task.status = 'pending';
            task.completedAt = null;
            showNotification('Task marked as pending! ⏳', 'info');
        } else {
            task.status = 'completed';
            task.completedAt = new Date().toISOString();
            showNotification('Task completed! ✅', 'success');
        }
        saveTasks();
        renderTasks();
        updateStats();
    }
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        const newTitle = prompt('Edit task title:', task.title);
        if (newTitle && newTitle.trim()) {
            task.title = newTitle.trim();
            saveTasks();
            renderTasks();
            showNotification('Task updated successfully! ✏️', 'success');
        }
    }
}

function getTaskStatus(task) {
    if (task.status === 'completed') return 'completed';
    if (task.due && new Date(task.due) < new Date()) return 'overdue';
    return 'pending';
}

function formatDate(dateString) {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} day(s)`;
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    return `Due in ${diffDays} day(s)`;
}

function renderTasks() {
    const taskList = document.getElementById('taskList');
    let filteredTasks = filterTasksByType(tasks, currentFilter);
    
    // Apply search filter
    const searchTerm = document.getElementById('searchBox').value.toLowerCase();
    if (searchTerm) {
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(searchTerm) ||
            task.description.toLowerCase().includes(searchTerm)
        );
    }

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <h3>No tasks found!</h3>
                <p>${currentFilter === 'all' ? 'Add your first task above to get started.' : `No ${currentFilter} tasks to show.`}</p>
            </div>
        `;
        return;
    }

    taskList.innerHTML = filteredTasks.map(task => {
        const status = getTaskStatus(task);
        const createdDate = new Date(task.createdAt).toLocaleDateString();
        
        return `
            <div class="task-item ${status}">
                <div class="task-header">
                    <div>
                        <div class="task-title ${task.status === 'completed' ? 'completed' : ''}">${task.title}</div>
                        <div class="task-meta">
                            <span>📅 ${formatDate(task.due)}</span>
                            <span>🏷️ <span class="priority ${task.priority}">${task.priority.toUpperCase()}</span></span>
                            <span>📝 Created: ${createdDate}</span>
                        </div>
                        ${task.description ? `<p style="margin-top: 10px; color: #666;">${task.description}</p>` : ''}
                    </div>
                    <div class="task-actions">
                        <button class="btn btn-sm ${task.status === 'completed' ? 'btn-warning' : 'btn-success'}" 
                                onclick="toggleTask('${task.id}')" title="${task.status === 'completed' ? 'Mark as pending' : 'Mark as complete'}">
                            ${task.status === 'completed' ? '↶' : '✓'}
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="editTask('${task.id}')" title="Edit task">✏️</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteTask('${task.id}')" title="Delete task">🗑️</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function filterTasksByType(tasks, filter) {
    switch (filter) {
        case 'pending':
            return tasks.filter(task => task.status === 'pending' && (!task.due || new Date(task.due) >= new Date()));
        case 'completed':
            return tasks.filter(task => task.status === 'completed');
        case 'overdue':
            return tasks.filter(task => task.status === 'pending' && task.due && new Date(task.due) < new Date());
        case 'high':
            return tasks.filter(task => task.priority === 'high');
        default:
            return tasks;
    }
}

function filterTasks(filter) {
    currentFilter = filter;
    
    // Update active filter button
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    renderTasks();
}

function searchTasks() {
    renderTasks();
}

function updateStats() {
    const total = tasks.length;
    const pending = tasks.filter(task => task.status === 'pending' && (!task.due || new Date(task.due) >= new Date())).length;
    const completed = tasks.filter(task => task.status === 'completed').length;
    const overdue = tasks.filter(task => task.status === 'pending' && task.due && new Date(task.due) < new Date()).length;

    document.getElementById('totalTasks').textContent = total;
    document.getElementById('pendingTasks').textContent = pending;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('overdueTasks').textContent = overdue;
}

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function checkOverdueTasks() {
    const overdueCount = tasks.filter(task => 
        task.status === 'pending' && task.due && new Date(task.due) < new Date()
    ).length;
    
    if (overdueCount > 0) {
        updateStats();
        renderTasks();
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Additional utility functions
function exportTasks() {
    const dataStr = JSON.stringify(tasks, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `tasks_export_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

function clearAllTasks() {
    if (confirm('Are you sure you want to delete ALL tasks? This cannot be undone!')) {
        tasks = [];
        saveTasks();
        renderTasks();
        updateStats();
        showNotification('All tasks cleared! 🧹', 'info');
    }
}

// Sort functions
function sortTasksByPriority() {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    tasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
    renderTasks();
}

function sortTasksByDate() {
    tasks.sort((a, b) => {
        if (!a.due && !b.due) return 0;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return new Date(a.due) - new Date(b.due);
    });
    renderTasks();
}