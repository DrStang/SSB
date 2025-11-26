// Global variables
let bookingsData = [];
let scheduleData = {};
let servicesData = [];
let selectedDate = null;
let currentTab = 'schedule';
let unsavedChanges = false;

// Get the correct API base URL (same protocol as current page)
const API_BASE_URL = window.location.origin + '/api';

// Initialize admin panel
async function init() {
    console.log('Admin panel initializing...');
    console.log('API Base URL:', API_BASE_URL);
    
    const token = localStorage.getItem('adminToken');
    if (!token) {
        showLogin();
        return;
    }
    
    try {
        await loadBookingsFromServer();
        await loadScheduleFromServer();
        await loadServicesFromServer();
        showMainPanel();
        
        // Set today as default selected date
        const today = new Date();
        selectDate(today);
        generateMiniCalendar();
        updateStats();
    } catch (error) {
        console.error('Initialization error:', error);
        localStorage.removeItem('adminToken');
        showLogin();
    }
}

// Show login form
function showLogin() {
    document.getElementById('adminPanel').innerHTML = `
        <div class="login-container">
            <h2>Admin Login</h2>
            <div class="login-form">
                <input type="text" id="username" placeholder="Username" class="form-input" value="admin">
                <input type="password" id="password" placeholder="Password" class="form-input" value="admin123">
                <button id="loginBtn" class="btn btn-primary">Login</button>
            </div>
            <p style="margin-top: 20px; color: #666; font-size: 14px;">
                Default: admin / admin123
            </p>
            <div id="loginStatus" style="margin-top: 10px;"></div>
        </div>
    `;
    
    document.getElementById('loginBtn').addEventListener('click', login);
    document.getElementById('password').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            login();
        }
    });
}

// Login function
async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const loginStatus = document.getElementById('loginStatus');
    
    if (!username || !password) {
        loginStatus.innerHTML = '<div style="color: red;">Please enter username and password</div>';
        return;
    }
    
    loginStatus.innerHTML = '<div style="color: blue;">Logging in...</div>';
    
    try {
        const response = await fetch(API_BASE_URL + '/admin/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('adminToken', data.token);
            loginStatus.innerHTML = '<div style="color: green;">Login successful! Loading...</div>';
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            loginStatus.innerHTML = '<div style="color: red;">Invalid credentials</div>';
        }
    } catch (error) {
        console.error('Login error:', error);
        loginStatus.innerHTML = '<div style="color: red;">Connection failed. Please check server.</div>';
    }
}

// Show main admin panel
function showMainPanel() {
    document.getElementById('adminPanel').innerHTML = `
        <div class="panel-nav">
            <button class="nav-tab active" onclick="switchTab('schedule')">Schedule Management</button>
            <button class="nav-tab" onclick="switchTab('bookings')">Bookings</button>
            <button class="nav-tab" onclick="switchTab('services')">Services</button>
            <button class="nav-tab" onclick="switchTab('settings')">Settings</button>
        </div>

        <!-- Unsaved changes warning -->
        <div id="unsavedWarning" class="unsaved-warning" style="display: none;">
            ⚠️ You have unsaved changes. Click "💾 Save Changes" to save them.
        </div>

        <!-- Schedule Management Tab -->
        <div class="tab-content active" id="schedule-tab">
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-number" id="todayBookings">0</div>
                    <div class="stat-label">Today's Bookings</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" id="weekBookings">0</div>
                    <div class="stat-label">This Week</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" id="totalRevenue">$0</div>
                    <div class="stat-label">Week Revenue</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" id="availableSlots">0</div>
                    <div class="stat-label">Available Slots</div>
                </div>
            </div>

            <div class="schedule-grid">
                <div class="date-selector">
                    <h3>Calendar</h3>
                    <div class="calendar-mini" id="miniCalendar"></div>
                    
                    <div style="margin-top: 20px;">
                        <h4>Quick Templates</h4>
                        <div style="display: grid; gap: 10px; margin-top: 10px;">
                            <button class="btn btn-sm btn-success" onclick="applyTemplate('weekday_business')">Weekday Hours</button>
                            <button class="btn btn-sm btn-primary" onclick="applyTemplate('weekend_only')">Weekend Only</button>
                            <button class="btn btn-sm btn-warning" onclick="applyTemplate('full_week')">Full Week</button>
                        </div>
                    </div>
                </div>
                
                <div class="time-management">
                    <div class="day-header">
                        <h3 id="selectedDateDisplay">Select a Date</h3>
                        <div class="availability-toggle">
                            <label>Available:</label>
                            <div class="toggle-switch" id="dayToggle" onclick="toggleDayAvailability()"></div>
                        </div>
                    </div>
                    
                    <div class="time-slots-container" id="timeSlots">
                        <div style="text-align: center; padding: 40px; color: #666;">
                            Select a date to manage time slots
                        </div>
                    </div>
                    
                    <div class="add-time-slot">
                        <input type="time" class="time-input" id="newTimeSlot" value="09:00">
                        <button class="btn btn-primary" onclick="addTimeSlot()">Add Time Slot</button>
                        <button class="btn btn-secondary" onclick="copyPreviousDay()">Copy Previous Day</button>
                        <button class="btn btn-success save-btn" id="saveBtn" onclick="saveDaySchedule()">💾 Save Changes</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Bookings Tab -->
        <div class="tab-content" id="bookings-tab">
            <div class="quick-actions">
                <button class="btn btn-primary" onclick="refreshBookings()">Refresh</button>
                <select class="form-input" style="width: auto;" id="statusFilter" onchange="filterBookings()">
                    <option value="all">All Bookings</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>
            <div class="bookings-list" id="bookingsList">
                <!-- Bookings will be loaded here -->
            </div>
        </div>

        <!-- Services Tab -->
        <div class="tab-content" id="services-tab">
            <div class="quick-actions">
                <button class="btn btn-primary">Add Service (Coming Soon)</button>
            </div>
            <div class="services-list" id="servicesList">
                <!-- Services will be loaded here -->
            </div>
        </div>

        <!-- Settings Tab -->
        <div class="tab-content" id="settings-tab">
            <div style="background: white; border-radius: 15px; padding: 30px; box-shadow: 0 5px 15px rgba(0,0,0,0.1);">
                <h3>System Settings</h3>
                <div style="margin: 20px 0;">
                    <p><strong>API Base URL:</strong> ${API_BASE_URL}</p>
                </div>
                <button class="btn btn-danger" onclick="logout()">Logout</button>
            </div>
        </div>
    `;
    
    // Add CSS for unsaved warning and save button
    addCustomStyles();
    
    // Load initial data
    loadBookings();
}

// Add custom styles for the admin panel
function addCustomStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .unsaved-warning {
            background: #fff3cd;
            color: #856404;
            border: 1px solid #ffeaa7;
            border-radius: 10px;
            padding: 15px;
            margin-bottom: 20px;
            text-align: center;
            font-weight: 600;
            animation: pulse 2s infinite;
        }
        
        @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.7; }
            100% { opacity: 1; }
        }
        
        .save-btn {
            font-size: 16px !important;
            padding: 12px 20px !important;
            box-shadow: 0 3px 10px rgba(40, 167, 69, 0.3) !important;
        }
        
        .save-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(40, 167, 69, 0.4) !important;
        }
    `;
    document.head.appendChild(style);
}

// Tab switching
function switchTab(tab) {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    
    document.querySelector(`[onclick="switchTab('${tab}')"]`).classList.add('active');
    document.getElementById(`${tab}-tab`).classList.add('active');
    
    currentTab = tab;
    
    if (tab === 'bookings') {
        loadBookings();
    }
}

// Generate compact mini calendar with proper month display and alignment
function generateMiniCalendar() {
    const calendar = document.getElementById("miniCalendar");
    calendar.innerHTML = "";
    
    // Set calendar container to grid layout
    calendar.style.cssText = `
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
        max-width: 280px;
        margin: 0 auto;
    `;
    
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // Add month/year header that spans all columns
    const monthHeader = document.createElement("div");
    monthHeader.style.cssText = `
        grid-column: 1 / -1;
        text-align: center;
        font-weight: bold;
        font-size: 14px;
        color: #2c3e50;
        margin-bottom: 8px;
        padding: 8px;
        background: #f8f9fa;
        border-radius: 6px;
        border: 1px solid #e9ecef;
    `;
    monthHeader.textContent = today.toLocaleDateString("en-US", { 
        month: "long", 
        year: "numeric" 
    });
    calendar.appendChild(monthHeader);
    
    // Add day headers
    const days = ["S", "M", "T", "W", "T", "F", "S"];
    days.forEach(day => {
        const dayElement = document.createElement("div");
        dayElement.textContent = day;
        dayElement.style.cssText = `
            font-weight: bold; 
            text-align: center; 
            padding: 4px; 
            font-size: 10px; 
            color: #666;
            background: #f1f3f4;
            border-radius: 3px;
        `;
        calendar.appendChild(dayElement);
    });

    // Get first day of the month and total days
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();
    const startingDayOfWeek = firstDayOfMonth.getDay();
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
        const emptyDay = document.createElement("div");
        emptyDay.style.cssText = `
            width: 32px;
            height: 32px;
        `;
        calendar.appendChild(emptyDay);
    }
    
    // Add actual days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(currentYear, currentMonth, day);
        const dayElement = document.createElement("div");
        dayElement.classList.add("mini-day");
        dayElement.textContent = day;
        
        dayElement.style.cssText = `
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
            cursor: pointer;
            transition: all 0.2s ease;
            font-size: 11px;
            font-weight: 500;
            background: white;
            border: 1px solid #e9ecef;
        `;
        
        // Check if this date has schedule data
        const dateStr = formatDate(date);
        if (scheduleData[dateStr] && scheduleData[dateStr].available && scheduleData[dateStr].timeSlots.length > 0) {
            dayElement.classList.add("available");
            dayElement.style.cssText += `
                background: #d4edda;
                color: #155724;
                border-color: #28a745;
            `;
        } else if (scheduleData[dateStr] && scheduleData[dateStr].timeSlots.length === 0) {
            dayElement.classList.add("unavailable");
            dayElement.style.cssText += `
                background: #f8d7da;
                color: #721c24;
                border-color: #dc3545;
            `;
        }
        
        // Highlight today
        if (date.toDateString() === today.toDateString()) {
            dayElement.style.cssText += `
                background: #3498db !important;
                color: white !important;
                border-color: #2980b9 !important;
                font-weight: bold;
            `;
        }
        
        dayElement.addEventListener("click", () => selectDate(date));
        calendar.appendChild(dayElement);
    }
}

// Select date
function selectDate(date) {
    selectedDate = date;
    const dateStr = formatDate(date);
    
    // Update visual selection
    document.querySelectorAll('.mini-day').forEach(day => day.classList.remove('selected'));
    
    // Find and select the correct day element
    const dayElements = document.querySelectorAll('.mini-day');
    const targetDay = date.getDate();
    const today = new Date();
    const dayDiff = Math.floor((date - today) / (1000 * 60 * 60 * 24));
    
    if (dayDiff >= 0 && dayDiff < 30) {
        const elementIndex = dayDiff + 7; // Account for header row
        if (dayElements[elementIndex]) {
            dayElements[elementIndex].classList.add('selected');
        }
    }
    
    // Update display
    document.getElementById('selectedDateDisplay').textContent = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    // Load day data
    loadDaySchedule(dateStr);
}

// Load day schedule
function loadDaySchedule(dateStr) {
    const dayData = scheduleData[dateStr] || { 
        available: true, 
        timeSlots: [] 
    };
    
    // Update availability toggle
    const toggle = document.getElementById('dayToggle');
    if (toggle) {
        toggle.classList.toggle('active', dayData.available);
    }
    
    // Load time slots
    const slotsContainer = document.getElementById('timeSlots');
    if (!slotsContainer) return;
    
    slotsContainer.innerHTML = '';
    
    if (dayData.timeSlots.length === 0) {
        slotsContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #666;">
                <p>No time slots set for this day</p>
                <p style="font-size: 14px; margin-top: 10px;">Add time slots below or use quick templates</p>
            </div>`;
        return;
    }
    
    dayData.timeSlots.forEach(slot => {
        const slotElement = document.createElement('div');
        slotElement.style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px;
            margin: 10px 0;
            border-radius: 10px;
            border: 2px solid;
        `;
        
        if (slot.booked) {
            slotElement.style.cssText += `
                background: #f8d7da;
                border-color: #dc3545;
                color: #721c24;
            `;
            slotElement.innerHTML = `
                <div style="font-weight: 600;">${formatTime(slot.time)}</div>
                <div style="font-size: 12px; font-weight: bold;">BOOKED</div>
            `;
        } else {
            slotElement.style.cssText += `
                background: #d4edda;
                border-color: #28a745;
                color: #155724;
            `;
            slotElement.innerHTML = `
                <div style="font-weight: 600;">${formatTime(slot.time)}</div>
                <div>
                    <button class="btn btn-sm btn-danger" onclick="removeTimeSlot('${slot.time}')" style="padding: 5px 10px; font-size: 12px;">Remove</button>
                </div>
            `;
        }
        
        slotsContainer.appendChild(slotElement);
    });
}

// Track changes and show unsaved warning
function markUnsaved() {
    unsavedChanges = true;
    const warning = document.getElementById('unsavedWarning');
    if (warning) {
        warning.style.display = 'block';
    }
    
    const saveBtn = document.getElementById('saveBtn');
    if (saveBtn) {
        saveBtn.style.cssText += `
            animation: pulse 2s infinite;
            background: #ffc107 !important;
            color: #000 !important;
        `;
    }
}

// Mark changes as saved
function markSaved() {
    unsavedChanges = false;
    const warning = document.getElementById('unsavedWarning');
    if (warning) {
        warning.style.display = 'none';
    }
    
    const saveBtn = document.getElementById('saveBtn');
    if (saveBtn) {
        saveBtn.style.cssText = saveBtn.style.cssText.replace(/animation: pulse[^;]*;/g, '');
        saveBtn.style.cssText = saveBtn.style.cssText.replace(/background: #ffc107[^;]*;/g, '');
        saveBtn.style.cssText = saveBtn.style.cssText.replace(/color: #000[^;]*;/g, '');
    }
}

// Time slot management functions
function addTimeSlot() {
    if (!selectedDate) {
        showMessage('Please select a date first', 'error');
        return;
    }
    
    const timeInput = document.getElementById('newTimeSlot');
    const time = timeInput.value;
    if (!time) {
        showMessage('Please select a time', 'error');
        return;
    }
    
    const dateStr = formatDate(selectedDate);
    if (!scheduleData[dateStr]) {
        scheduleData[dateStr] = { available: true, timeSlots: [] };
    }
    
    // Check if time slot already exists
    if (scheduleData[dateStr].timeSlots.find(slot => slot.time === time)) {
        showMessage('Time slot already exists!', 'error');
        return;
    }
    
    scheduleData[dateStr].timeSlots.push({ time: time, booked: false });
    scheduleData[dateStr].timeSlots.sort((a, b) => a.time.localeCompare(b.time));
    
    loadDaySchedule(dateStr);
    generateMiniCalendar();
    updateStats();
    markUnsaved();
    
    timeInput.value = '09:00';
    showMessage('Time slot added! Click "💾 Save Changes" to save.', 'warning');
}

function removeTimeSlot(time) {
    if (!selectedDate || !scheduleData[formatDate(selectedDate)]) return;
    
    const dateStr = formatDate(selectedDate);
    scheduleData[dateStr].timeSlots = scheduleData[dateStr].timeSlots.filter(s => s.time !== time);
    
    loadDaySchedule(dateStr);
    generateMiniCalendar();
    updateStats();
    markUnsaved();
    
    showMessage('Time slot removed! Click "💾 Save Changes" to save.', 'warning');
}

function toggleDayAvailability() {
    if (!selectedDate) return;
    
    const dateStr = formatDate(selectedDate);
    if (!scheduleData[dateStr]) {
        scheduleData[dateStr] = { available: true, timeSlots: [] };
    }
    
    scheduleData[dateStr].available = !scheduleData[dateStr].available;
    
    // Update display
    document.getElementById('dayToggle').classList.toggle('active', scheduleData[dateStr].available);
    generateMiniCalendar();
    updateStats();
    markUnsaved();
    
    showMessage(`Day ${scheduleData[dateStr].available ? 'enabled' : 'disabled'}! Click "💾 Save Changes" to save.`, 'warning');
}

// THE KEY FUNCTION - Save schedule to server
async function saveDaySchedule() {
    if (!unsavedChanges) {
        showMessage('No changes to save', 'info');
        return;
    }
    
    try {
        const saveButton = document.getElementById('saveBtn');
        const originalText = saveButton.textContent;
        saveButton.textContent = '💾 Saving...';
        saveButton.disabled = true;
        
        await syncScheduleWithServer();
        
        saveButton.textContent = '✅ Saved!';
        markSaved();
        showMessage('Schedule saved successfully!', 'success');
        
        // Reset button after 2 seconds
        setTimeout(() => {
            saveButton.textContent = originalText;
            saveButton.disabled = false;
        }, 2000);
        
    } catch (error) {
        showMessage('Failed to save schedule changes', 'error');
        const saveButton = document.getElementById('saveBtn');
        saveButton.textContent = '💾 Save Changes';
        saveButton.disabled = false;
    }
}

function copyPreviousDay() {
    if (!selectedDate) {
        showMessage('Please select a date first', 'error');
        return;
    }
    
    const prevDate = new Date(selectedDate);
    prevDate.setDate(prevDate.getDate() - 1);
    const prevDateStr = formatDate(prevDate);
    const currentDateStr = formatDate(selectedDate);
    
    if (scheduleData[prevDateStr] && scheduleData[prevDateStr].timeSlots.length > 0) {
        if (!scheduleData[currentDateStr]) {
            scheduleData[currentDateStr] = { available: true, timeSlots: [] };
        }
        
        scheduleData[currentDateStr].timeSlots = [...scheduleData[prevDateStr].timeSlots.map(slot => ({
            time: slot.time,
            booked: false
        }))];
        
        loadDaySchedule(currentDateStr);
        generateMiniCalendar();
        updateStats();
        markUnsaved();
        
        showMessage('Previous day schedule copied! Click "💾 Save Changes" to save.', 'warning');
    } else {
        showMessage('No schedule found for previous day!', 'error');
    }
}

// Template functions
async function applyTemplate(templateName) {
    const templates = {
        'weekday_business': {
            description: 'Weekday business hours (Mon-Fri, 9AM-5PM)',
            days: [1, 2, 3, 4, 5],
            times: ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00']
        },
        'weekend_only': {
            description: 'Weekend availability (Sat-Sun, 10AM-4PM)',
            days: [6, 0],
            times: ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00']
        },
        'full_week': {
            description: 'Full week availability (8AM-6PM)',
            days: [0, 1, 2, 3, 4, 5, 6],
            times: ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']
        }
    };
    
    const template = templates[templateName];
    if (!template) {
        showMessage('Template not found', 'error');
        return;
    }
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 1);
    
    let appliedDays = 0;
    
    // Apply template for next 4 weeks
    for (let week = 0; week < 4; week++) {
        for (let day = 0; day < 7; day++) {
            const currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + (week * 7) + day);
            
            const dayOfWeek = currentDate.getDay();
            if (template.days.includes(dayOfWeek)) {
                const dateStr = formatDate(currentDate);
                scheduleData[dateStr] = {
                    available: true,
                    timeSlots: template.times.map(time => ({ time, booked: false }))
                };
                appliedDays++;
            }
        }
    }
    
    generateMiniCalendar();
    if (selectedDate) {
        loadDaySchedule(formatDate(selectedDate));
    }
    updateStats();
    markUnsaved();
    
    showMessage(`${template.description} applied to ${appliedDays} days! Click "💾 Save Changes" to save.`, 'warning');
}

// Data loading functions
async function loadBookingsFromServer() {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(API_BASE_URL + '/admin/bookings', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            bookingsData = await response.json();
        } else if (response.status === 401) {
            throw new Error('Unauthorized');
        }
    } catch (error) {
        console.error('Error loading bookings:', error);
        if (error.message === 'Unauthorized') throw error;
        bookingsData = [];
    }
}

async function loadScheduleFromServer() {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(API_BASE_URL + '/admin/schedule', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            scheduleData = await response.json();
        } else if (response.status === 401) {
            throw new Error('Unauthorized');
        }
    } catch (error) {
        console.error('Error loading schedule:', error);
        if (error.message === 'Unauthorized') throw error;
        scheduleData = {};
    }
}

async function loadServicesFromServer() {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(API_BASE_URL + '/admin/services', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            servicesData = await response.json();
        }
    } catch (error) {
        console.error('Error loading services:', error);
        servicesData = [];
    }
}

// THE MOST IMPORTANT FUNCTION - Sync schedule with server
async function syncScheduleWithServer() {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(API_BASE_URL + '/admin/schedule', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(scheduleData)
        });
        
        if (!response.ok) {
            throw new Error('Sync failed');
        }
        
        console.log('Schedule successfully synced to server');
    } catch (error) {
        console.error('Sync error:', error);
        throw error;
    }
}

// Bookings management
function loadBookings() {
    const bookingsList = document.getElementById('bookingsList');
    if (!bookingsList) return;
    
    bookingsList.innerHTML = '';
    
    if (bookingsData.length === 0) {
        bookingsList.innerHTML = '<div style="text-align: center; padding: 40px; color: #666;">No bookings found</div>';
        return;
    }
    
    bookingsData.forEach(booking => {
        const bookingCard = document.createElement('div');
        bookingCard.style.cssText = `
            background: white;
            border-radius: 10px;
            padding: 20px;
            margin-bottom: 15px;
            box-shadow: 0 3px 10px rgba(0,0,0,0.1);
        `;
        bookingCard.innerHTML = `
            <h4>${booking.service} - ${booking.client_name}</h4>
            <p><strong>Date:</strong> ${booking.date} at ${formatTime(booking.time)}</p>
            <p><strong>Contact:</strong> ${booking.client_email} | ${booking.client_phone}</p>
            <p><strong>Price:</strong> $${booking.price}</p>
            ${booking.notes ? `<p><strong>Notes:</strong> ${booking.notes}</p>` : ''}
            <span style="display: inline-block; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: uppercase; background: ${booking.status === 'confirmed' ? '#d4edda' : booking.status === 'pending' ? '#fff3cd' : '#f8d7da'}; color: ${booking.status === 'confirmed' ? '#155724' : booking.status === 'pending' ? '#856404' : '#721c24'};">${booking.status}</span>
            <div style="margin-top: 15px;">
                <button class="btn btn-success" onclick="updateBookingStatus(${booking.id}, 'confirmed')" style="margin-right: 10px; padding: 8px 16px; font-size: 14px;">Confirm</button>
                <button class="btn btn-danger" onclick="updateBookingStatus(${booking.id}, 'cancelled')" style="padding: 8px 16px; font-size: 14px;">Cancel</button>
            </div>
        `;
        bookingsList.appendChild(bookingCard);
    });
}

async function updateBookingStatus(bookingId, status) {
    try {
        const token = localStorage.getItem('adminToken');
        const response = await fetch(API_BASE_URL + `/admin/bookings/${bookingId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            const booking = bookingsData.find(b => b.id == bookingId);
            if (booking) {
                booking.status = status;
            }
            loadBookings();
            updateStats();
            showMessage(`Booking ${status}!`, 'success');
        } else {
            throw new Error('Update failed');
        }
    } catch (error) {
        showMessage('Failed to update booking status', 'error');
    }
}

function filterBookings() {
    loadBookings();
}

async function refreshBookings() {
    await loadBookingsFromServer();
    loadBookings();
    updateStats();
    showMessage('Bookings refreshed!', 'success');
}

// Utility functions
function updateStats() {
    const today = new Date().toISOString().split('T')[0];
    const thisWeek = getWeekDates();
    
    let todayBookings = 0;
    let weekBookings = 0;
    let totalRevenue = 0;
    let availableSlots = 0;
    
    bookingsData.forEach(booking => {
        if (booking.date === today && booking.status === 'confirmed') {
            todayBookings++;
        }
        if (thisWeek.includes(booking.date) && booking.status === 'confirmed') {
            weekBookings++;
            totalRevenue += booking.price;
        }
    });
    
    // Count available slots for next 7 days
    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        const dateStr = formatDate(date);
        if (scheduleData[dateStr] && scheduleData[dateStr].available) {
            availableSlots += scheduleData[dateStr].timeSlots.filter(slot => !slot.booked).length;
        }
    }
    
    const todayEl = document.getElementById('todayBookings');
    const weekEl = document.getElementById('weekBookings');
    const revenueEl = document.getElementById('totalRevenue');
    const slotsEl = document.getElementById('availableSlots');
    
    if (todayEl) todayEl.textContent = todayBookings;
    if (weekEl) weekEl.textContent = weekBookings;
    if (revenueEl) revenueEl.textContent = `${totalRevenue}`;
    if (slotsEl) slotsEl.textContent = availableSlots;
}

function getWeekDates() {
    const today = new Date();
    const week = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        week.push(formatDate(date));
    }
    return week;
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

function formatTime(time) {
    const [hour, minute] = time.split(':');
    const hourInt = parseInt(hour);
    const ampm = hourInt >= 12 ? 'PM' : 'AM';
    const displayHour = hourInt > 12 ? hourInt - 12 : (hourInt === 0 ? 12 : hourInt);
    return `${displayHour}:${minute} ${ampm}`;
}

function showMessage(message, type) {
    const existingMessage = document.querySelector('.message');
    if (existingMessage) existingMessage.remove();
    
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 10px;
        color: white;
        font-weight: 600;
        z-index: 1000;
        max-width: 300px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        background: ${type === 'success' ? '#28a745' : type === 'warning' ? '#ffc107' : type === 'info' ? '#17a2b8' : '#dc3545'};
        ${type === 'warning' || type === 'info' ? 'color: #000;' : ''}
    `;
    
    messageDiv.textContent = message;
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
        messageDiv.remove();
    }, type === 'warning' ? 6000 : 4000);
}

function logout() {
    localStorage.removeItem('adminToken');
    location.reload();
}

// Initialize on page load
window.addEventListener('load', init);
