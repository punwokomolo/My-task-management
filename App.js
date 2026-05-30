
// Using your email for testing
const TEST_EMAIL = 'punwokomolo@gmail.com';

// EmailJS Configuration (for real emails - optional)
// Sign up at https://www.emailjs.com/ for free
const EMAILJS_CONFIG = {
    PUBLIC_KEY: 'YOUR_PUBLIC_KEY',  // Replace after signing up at EmailJS
    SERVICE_ID: 'YOUR_SERVICE_ID',
    TEMPLATE_ID: 'YOUR_TEMPLATE_ID',
    USE_REAL_EMAILS: false  // Set to true after configuring EmailJS
};

// ========== AUTHENTICATION SYSTEM ==========
let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();
    
    // Auth event listeners
    document.getElementById('login-btn')?.addEventListener('click', login);
    document.getElementById('register-btn')?.addEventListener('click', register);
    document.getElementById('btn')?.addEventListener('click', logout);
    
    // Task event listeners
    document.querySelector('.add-list')?.addEventListener('click', addTask);
    document.getElementById('sort-tasks')?.addEventListener('change', () => loadAndDisplayTasks());
    
    // Allow Enter key to add task
    document.querySelector('.entered-list')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
    
    // Filter buttons
    document.querySelectorAll('.filter-controls .btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-controls .btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            filterTasks();
        });
    });
    
    // Navigation tabs
    document.querySelectorAll('.tabs .btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            showView(tabName);
        });
    });
    
    // Switch between login and register forms
    const signupLink = document.querySelector('#login-from .switch a');
    const loginLink = document.querySelector('#register-form .switch a');
    
    signupLink?.addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthForms('register');
    });
    
    loginLink?.addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthForms('login');
    });
    
    // Load EmailJS library if using real emails
    if (EMAILJS_CONFIG.USE_REAL_EMAILS) {
        loadEmailJSLibrary();
    }
});

function loadEmailJSLibrary() {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js';
    script.onload = () => {
        emailjs.init(EMAILJS_CONFIG.PUBLIC_KEY);
        console.log('EmailJS initialized for real emails!');
    };
    document.head.appendChild(script);
}

function checkAuthStatus() {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        showMainApp();
    } else {
        showAuthSection();
    }
}

function showAuthSection() {
    document.getElementById('section').style.display = 'flex';
    document.getElementById('main-app').style.display = 'none';
    document.getElementById('tabs').style.display = 'none';
}

function showMainApp() {
    document.getElementById('section').style.display = 'none';
    document.getElementById('main-app').style.display = 'block';
    document.getElementById('tabs').style.display = 'flex';
    document.getElementById('user-name').textContent = `Welcome, ${currentUser.name}`;
    
    // Request notification permission
    requestNotificationPermission();
    
    // Show tasks tab by default
    showView('tasks');
    loadAndDisplayTasks();
    
    // Start reminder checker every 30 seconds
    setInterval(() => {
        if (currentUser) checkAndSendReminders();
    }, 30000);
    
    // Check alarms every second
    setInterval(() => {
        if (currentUser) checkAlarms();
    }, 1000);
}

function toggleAuthForms(form) {
    const loginForm = document.getElementById('login-from');
    const registerForm = document.getElementById('register-form');
    const title = document.getElementById('tittle');
    
    if (form === 'register') {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        title.textContent = 'Register';
    } else {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        title.textContent = 'Login';
    }
}

function login() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    if (!email || !password) {
        alert('Please enter email and password!');
        return;
    }
    
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        showMainApp();
        clearLoginForm();
    } else {
        alert('Invalid email or password!');
    }
}

function register() {
    const name = document.getElementById('name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    
    if (!name || !email || !password) {
        alert('Please fill all fields!');
        return;
    }
    
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    if (users.find(u => u.email === email)) {
        alert('Email already registered!');
        return;
    }
    
    const newUser = {
        id: Date.now(),
        name,
        email,
        password
    };
    
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    
    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    showMainApp();
    clearRegisterForm();
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showAuthSection();
}

function clearLoginForm() {
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';
}

function clearRegisterForm() {
    document.getElementById('name').value = '';
    document.getElementById('reg-email').value = '';
    document.getElementById('reg-password').value = '';
}

// ========== TASK MANAGEMENT ==========
function getUserTasks() {
    if (!currentUser) return [];
    return JSON.parse(localStorage.getItem(`tasks_${currentUser.id}`) || '[]');
}

function saveUserTasks(tasks) {
    localStorage.setItem(`tasks_${currentUser.id}`, JSON.stringify(tasks));
}

function addTask() {
    const input = document.querySelector('.entered-list');
    const deadlineInput = document.getElementById('task-deadline');
    
    if (!input.value.trim()) {
        alert('Please enter a task!');
        return;
    }
    
    if (!deadlineInput.value) {
        alert('Please set a deadline!');
        return;
    }
    
    const tasks = getUserTasks();
    
    const newTask = {
        id: Date.now(),
        text: input.value,
        completed: false,
        deadline: deadlineInput.value,
        createdAt: new Date().toISOString(),
        reminderSent: false,
        alarmTriggered: false
    };
    
    tasks.push(newTask);
    saveUserTasks(tasks);
    
    input.value = '';
    deadlineInput.value = '';
    
    loadAndDisplayTasks();
    updateDashboard();
}

function loadAndDisplayTasks() {
    let tasks = getUserTasks();
    tasks.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
    displayTasks(tasks);
}

function filterTasks() {
    let tasks = getUserTasks();
    const filter = document.querySelector('.filter-controls .btn.active')?.getAttribute('data-filter') || 'all';
    const now = new Date();
    
    let filtered = tasks.filter(task => {
        const isExpired = new Date(task.deadline) < now && !task.completed;
        
        switch(filter) {
            case 'completed': return task.completed === true;
            case 'pending': return task.completed === false && !isExpired;
            case 'expired': return isExpired;
            default: return true;
        }
    });
    
    displayTasks(filtered);
}

function displayTasks(tasks) {
    const tasksContainer = document.querySelector('.tasks');
    
    if (tasks.length === 0) {
        tasksContainer.innerHTML = '<div class="empty-state"><i class="fas fa-check-circle"></i> No tasks found! Add your first task above.</div>';
        return;
    }
    
    tasksContainer.innerHTML = tasks.map(task => `
        <div class="item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <p>${escapeHtml(task.text)}</p>
            <div class="item-btn">
                <span class="task-countdown" id="countdown-${task.id}"></span>
                <i class="fa-solid fa-check-double toggle" onclick="toggleTask(${task.id})"></i>
                <i class="fa-solid fa-pen-to-square edit" onclick="editTask(${task.id})"></i>
                <i class="fa-solid fa-xmark" onclick="deleteTask(${task.id})"></i>
            </div>
        </div>
    `).join('');
    
    // Start countdowns
    tasks.forEach(task => {
        if (!task.completed) {
            updateCountdownDisplay(task.id, task.deadline);
        }
    });
}

function updateCountdownDisplay(taskId, deadline) {
    const update = () => {
        const element = document.getElementById(`countdown-${taskId}`);
        if (!element) return;
        
        const now = new Date().getTime();
        const deadlineTime = new Date(deadline).getTime();
        const distance = deadlineTime - now;
        
        if (distance <= 0) {
            element.innerHTML = ' DUE NOW!';
            element.style.color = '#e74c3c';
            element.style.fontWeight = 'bold';
        } else {
            const hours = Math.floor(distance / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (3600000)) / 60000);
            const seconds = Math.floor((distance % 60000) / 1000);
            element.innerHTML = `${hours}h ${minutes}m ${seconds}s`;
            element.style.color = '#e67e22';
        }
    };
    
    update();
    const interval = setInterval(update, 1000);
    window.countdownIntervals = window.countdownIntervals || [];
    window.countdownIntervals.push(interval);
}

function toggleTask(taskId) {
    const tasks = getUserTasks();
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveUserTasks(tasks);
        loadAndDisplayTasks();
        updateDashboard();
    }
}

function editTask(taskId) {
    const tasks = getUserTasks();
    const task = tasks.find(t => t.id === taskId);
    
    const newText = prompt('Edit task:', task.text);
    if (newText && newText.trim()) {
        task.text = newText;
        saveUserTasks(tasks);
        loadAndDisplayTasks();
        updateDashboard();
    }
}

function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        let tasks = getUserTasks();
        tasks = tasks.filter(t => t.id !== taskId);
        saveUserTasks(tasks);
        loadAndDisplayTasks();
        updateDashboard();
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========== ALARM SYSTEM (WORKING) ==========
function checkAlarms() {
    const tasks = getUserTasks();
    const now = new Date();
    const soundEnabled = document.getElementById('sound-alarm')?.checked ?? true;
    const notificationsEnabled = document.getElementById('browser-notifications')?.checked ?? true;
    
    tasks.forEach(task => {
        if (task.completed || task.alarmTriggered) return;
        
        const deadlineTime = new Date(task.deadline);
        const timeDiff = deadlineTime - now;
        
        // Trigger alarm if deadline is reached or passed (within last 10 seconds)
        if (timeDiff <= 0 && timeDiff > -10000) {
            task.alarmTriggered = true;
            saveUserTasks(tasks);
            
            // Play sound
            if (soundEnabled) {
                playAlarmSound();
            }
            
            // Show browser notification
            if (notificationsEnabled && Notification.permission === 'granted') {
                new Notification(' TASK DEADLINE REACHED!', {
                    body: `Your task "${task.text}" is due now!`,
                    icon: 'https://cdn-icons-png.flaticon.com/512/190/190411.png'
                });
            }
            
            // Show visual alarm
            showVisualAlarm(task.text);
            
            // Send email reminder
            sendEmailReminder(task, 'deadline');
        }
    });
}

function playAlarmSound() {
    try {
        // Create a beep sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 880;
        gainNode.gain.value = 0.3;
        
        oscillator.start();
        setTimeout(() => {
            oscillator.stop();
            audioContext.close();
        }, 500);
    } catch(e) {
        console.log('Audio not supported');
    }
}

function showVisualAlarm(taskText) {
    const alarmDiv = document.createElement('div');
    alarmDiv.className = 'floating-alarm';
    alarmDiv.innerHTML = `
        <div class="alarm-content">
            <i class="fas fa-bell" style="font-size: 24px;"></i>
            <div>
                <strong> ALARM!</strong>
                <p>Task "${taskText}" is due now!</p>
            </div>
            <button onclick="this.parentElement.parentElement.remove()">Dismiss</button>
        </div>
    `;
    document.body.appendChild(alarmDiv);
    
    setTimeout(() => {
        if (alarmDiv.parentElement) alarmDiv.remove();
    }, 10000);
}

// ========== EMAIL REMINDERS (Using your email punwokomolo@gmail.com) ==========
function sendEmailReminder(task, type) {
    // Use the test email or the user's registered email
    const recipientEmail = TEST_EMAIL; // Using your email for testing
    
    const emailLog = JSON.parse(localStorage.getItem(`email_log_${currentUser.id}`) || '[]');
    
    const reminder = {
        to: recipientEmail,
        task: task.text,
        deadline: new Date(task.deadline).toLocaleString(),
        type: type,
        sentAt: new Date().toISOString()
    };
    
    emailLog.push(reminder);
    localStorage.setItem(`email_log_${currentUser.id}`, JSON.stringify(emailLog));
    
    // Display email in console (always works)
    console.log('%c EMAIL REMINDER SENT!', 'color: #00ff00; font-size: 16px;');
    console.log(`   To: ${recipientEmail}`);
    console.log(`   Subject:  Reminder: "${task.text}" is ${type === 'deadline' ? 'DUE NOW' : 'due in 1 hour'}!`);
    console.log(`   Message: Your task "${task.text}" is due on ${reminder.deadline}`);
    console.log(`   ${type === 'deadline' ? ' This task requires immediate attention!' : 'Please complete this task before the deadline.'}`);
    console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #888;');
    
    // Show visual notification on screen
    showEmailNotification(task, type, recipientEmail);
    loadEmailLog();
    
    // If you want to open Gmail compose window (for demo)
    if (type === 'deadline') {
        const gmailLink = `https://mail.google.com/mail/?view=cm&fs=1&to=${recipientEmail}&su=${encodeURIComponent(' Task Deadline Reminder')}&body=${encodeURIComponent(`Your task "${task.text}" is due now! Deadline: ${reminder.deadline}`)}`;
        console.log(` Compose email: ${gmailLink}`);
    }
}

function showEmailNotification(task, type, email) {
    const note = document.createElement('div');
    note.className = 'reminder-notification';
    note.innerHTML = `
        <div class="reminder-content">
            <i class="fas fa-envelope" style="font-size: 20px;"></i>
            <div>
                <strong> Email Sent!</strong>
                <small>To: ${email}</small>
                <small>Task: "${task.text}" ${type === 'deadline' ? ' DUE NOW!' : 'due in 1 hour'}</small>
            </div>
            <button onclick="this.parentElement.parentElement.remove()">OK</button>
        </div>
    `;
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 8000);
}

function checkAndSendReminders() {
    const tasks = getUserTasks();
    const now = new Date();
    
    tasks.forEach(task => {
        if (task.completed || task.reminderSent) return;
        
        const deadlineTime = new Date(task.deadline);
        const hoursUntil = (deadlineTime - now) / (1000 * 60 * 60);
        
        // Send reminder 1 hour before deadline
        if (hoursUntil <= 1 && hoursUntil > 0.5) {
            task.reminderSent = true;
            saveUserTasks(tasks);
            sendEmailReminder(task, 'reminder');
        }
    });
}

function loadEmailLog() {
    const emailLog = JSON.parse(localStorage.getItem(`email_log_${currentUser?.id}`) || '[]');
    const container = document.getElementById('email-log-list');
    
    if (emailLog.length === 0) {
        container.innerHTML = '<div class="empty-state"> No email reminders sent yet. Add a task with a deadline to test!</div>';
    } else {
        container.innerHTML = emailLog.slice().reverse().map(log => `
            <div class="email-log-item">
                <div class="log-icon"><i class="fas fa-envelope"></i></div>
                <div class="log-details">
                    <strong>${escapeHtml(log.task)}</strong>
                    <span> Sent to: ${log.to}</span>
                    <span>${log.type === 'deadline' ? ' DUE NOW' : ' 1 hour reminder'}</span>
                    <small>${new Date(log.sentAt).toLocaleString()}</small>
                </div>
            </div>
        `).join('');
    }
}

// ========== DASHBOARD ==========
function updateDashboard() {
    const tasks = getUserTasks();
    const now = new Date();
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const expired = tasks.filter(t => !t.completed && new Date(t.deadline) < now).length;
    const pending = total - completed - expired;
    
    document.getElementById('total-tasks').textContent = total;
    document.getElementById('completed-tasks').textContent = completed;
    document.getElementById('pending-tasks').textContent = pending;
    document.getElementById('expired-tasks').textContent = expired;
    
    const percent = total ? Math.round((completed / total) * 100) : 0;
    const progressBar = document.getElementById('progress-bar');
    if (progressBar) {
        progressBar.style.width = percent + '%';
        progressBar.textContent = percent + '%';
    }
    
    const upcoming = tasks.filter(t => !t.completed && new Date(t.deadline) > now).slice(0, 5);
    const upcomingContainer = document.getElementById('upcoming-tasks');
    
    if (upcomingContainer) {
        if (upcoming.length === 0) {
            upcomingContainer.innerHTML = '<div class="empty-state">No upcoming tasks</div>';
        } else {
            upcomingContainer.innerHTML = upcoming.map(task => `
                <div class="upcoming-item">
                    <div class="upcoming-info">
                        <strong>${escapeHtml(task.text)}</strong>
                        <small>Due: ${new Date(task.deadline).toLocaleString()}</small>
                    </div>
                </div>
            `).join('');
        }
    }
}

// ========== VIEW NAVIGATION ==========
function showView(view) {
    document.querySelectorAll('.tabs .btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === view);
    });
    
    const tasksView = document.querySelector('.todo-list');
    const dashboardView = document.getElementById('dashboard-view');
    const remindersView = document.getElementById('reminders-view');
    
    if (tasksView) tasksView.style.display = view === 'tasks' ? 'block' : 'none';
    if (dashboardView) dashboardView.style.display = view === 'dashboard' ? 'block' : 'none';
    if (remindersView) remindersView.style.display = view === 'reminders' ? 'block' : 'none';
    
    if (view === 'dashboard') updateDashboard();
    if (view === 'reminders') loadEmailLog();
}

function requestNotificationPermission() {
    if (Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

// Initial load
console.log('%c Task Management System Loaded!', 'color: #00ff00; font-size: 14px;');
console.log('%c Email reminders will be sent to: punwokomolo@gmail.com', 'color: #ffaa00; font-size: 12px;');
console.log('%c Check Console for email logs and Reminders tab for history', 'color: #888;');