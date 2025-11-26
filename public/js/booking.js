// Get the correct API base URL
function getApiBaseUrl() {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
        return `http://${hostname}:${window.location.port || '3000'}/api`;
    }
    return window.location.origin + '/api';
}

const API_BASE_URL = getApiBaseUrl();

// Global variables
let currentStep = 1;
let selectedService = null;
let selectedDate = null;
let selectedTime = null;
let selectedPayment = null;
let availableServices = [];
let calendarDate = new Date(); // Track current calendar month

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    console.log('Booking system initialized');
    console.log('API Base URL:', API_BASE_URL);
    
    loadServices();
    initCalendar();
    setupEventListeners();
    showStep(1);
});

// Load available services from the server
async function loadServices() {
    const loadingDiv = document.getElementById('servicesLoading');
    const servicesGrid = document.getElementById('servicesGrid');
    
    try {
        loadingDiv.style.display = 'block';
        
        const response = await fetch(API_BASE_URL + '/services');
        
        if (response.ok) {
            const services = await response.json();
            availableServices = services.filter(service => service.active);
            renderServices();
        } else {
            console.log('Using fallback services');
            availableServices = getDefaultServices();
            renderServices();
        }
    } catch (error) {
        console.error('Error loading services:', error);
        availableServices = getDefaultServices();
        renderServices();
    } finally {
        loadingDiv.style.display = 'none';
    }
}

// Default services fallback
function getDefaultServices() {
    return [
        {
            id: 1,
            name: 'car-detailing',
            display_name: 'Car Detailing',
            base_price: 25,
            duration: 60,
            description: 'Professional car detailing service',
            icon: '🚗'
        },
        {
            id: 2,
            name: 'lawn-mowing',
            display_name: 'Lawn Mowing',
            base_price: 27,
            duration: 45,
            description: 'Professional lawn mowing service',
            icon: '🌿'
        },
        {
            id: 3,
            name: 'boat-washing',
            display_name: 'Boat Washing',
            base_price: 45,
            duration: 90,
            description: 'Professional boat cleaning service',
            icon: '⛵'
        },
        {
            id: 4,
            name: 'dog-walking',
            display_name: 'Dog Walking',
            base_price: 15,
            duration: 15,
            description: '15-minute dog walking service',
            icon: '🐕'
        }
    ];
}

// Render services in the UI
function renderServices() {
    const servicesGrid = document.getElementById('servicesGrid');
    servicesGrid.innerHTML = '';
    
    availableServices.forEach(service => {
        const serviceCard = document.createElement('div');
        serviceCard.classList.add('service-card');
        serviceCard.dataset.service = service.name;
        serviceCard.dataset.price = service.base_price;
        serviceCard.dataset.duration = service.duration;
        
        serviceCard.innerHTML = `
            <div class="service-icon">${service.icon || '🛠️'}</div>
            <div class="service-name">${service.display_name}</div>
            <div class="service-price">$${service.base_price}</div>
            <div class="service-duration">${service.duration} minutes</div>
        `;
        
        serviceCard.addEventListener('click', () => selectService(service, serviceCard));
        servicesGrid.appendChild(serviceCard);
    });
}

// Select a service
function selectService(service, cardElement) {
    document.querySelectorAll('.service-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    cardElement.classList.add('selected');
    selectedService = {
        name: service.name,
        displayName: service.display_name,
        price: service.base_price,
        duration: service.duration
    };
    
    console.log('Selected service:', selectedService);
}

// Initialize calendar with month display and navigation
function initCalendar() {
    const calendar = document.getElementById('calendar');
    
    // Clear existing calendar
    calendar.innerHTML = '';
    
    // Create calendar header with month/year and navigation
    const calendarHeader = document.createElement('div');
    calendarHeader.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
        padding: 15px;
        background: white;
        border-radius: 10px;
        border: 2px solid #e9ecef;
        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    `;
    
    const prevButton = document.createElement('button');
    prevButton.innerHTML = '◀';
    prevButton.style.cssText = `
        border: none;
        background: #3498db;
        color: white;
        border-radius: 5px;
        padding: 10px 15px;
        cursor: pointer;
        font-weight: bold;
        font-size: 16px;
        transition: background 0.3s ease;
    `;
    prevButton.onmouseover = () => prevButton.style.background = '#2980b9';
    prevButton.onmouseout = () => prevButton.style.background = '#3498db';
    prevButton.onclick = () => changeMonth(-1);
    
    const monthYear = document.createElement('div');
    monthYear.style.cssText = `
        font-weight: 700;
        font-size: 1.3rem;
        color: #2c3e50;
        text-align: center;
        min-width: 180px;
    `;
    monthYear.textContent = calendarDate.toLocaleDateString('en-US', { 
        month: 'long', 
        year: 'numeric' 
    });
    
    const nextButton = document.createElement('button');
    nextButton.innerHTML = '▶';
    nextButton.style.cssText = `
        border: none;
        background: #3498db;
        color: white;
        border-radius: 5px;
        padding: 10px 15px;
        cursor: pointer;
        font-weight: bold;
        font-size: 16px;
        transition: background 0.3s ease;
    `;
    nextButton.onmouseover = () => nextButton.style.background = '#2980b9';
    nextButton.onmouseout = () => nextButton.style.background = '#3498db';
    nextButton.onclick = () => changeMonth(1);
    
    calendarHeader.appendChild(prevButton);
    calendarHeader.appendChild(monthYear);
    calendarHeader.appendChild(nextButton);
    calendar.appendChild(calendarHeader);
    
    // Create calendar grid container
    const calendarGrid = document.createElement('div');
    calendarGrid.classList.add('calendar-grid');
    calendar.appendChild(calendarGrid);
    
    // Add day headers
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    days.forEach(day => {
        const dayElement = document.createElement('div');
        dayElement.textContent = day;
        dayElement.style.cssText = `
            font-weight: bold;
            text-align: center;
            padding: 12px;
            color: #666;
            background: #f8f9fa;
            border-radius: 5px;
            margin-bottom: 5px;
            font-size: 14px;
        `;
        calendarGrid.appendChild(dayElement);
    });

    // Generate calendar days for current month
    generateCalendarDays(calendarGrid);
}

// Generate calendar days
function generateCalendarDays(calendarGrid) {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const today = new Date();
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Clear existing day elements (keep headers)
    const existingDays = calendarGrid.querySelectorAll('.calendar-day');
    existingDays.forEach(day => day.remove());
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.classList.add('calendar-day', 'empty');
        emptyDay.style.visibility = 'hidden';
        calendarGrid.appendChild(emptyDay);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dayElement = document.createElement('div');
        dayElement.classList.add('calendar-day');
        dayElement.textContent = day;
        
        // Style the day element
        dayElement.style.cssText = `
            aspect-ratio: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 8px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s ease;
            margin: 2px;
            font-size: 14px;
        `;
        
        // Disable past dates
        if (date < today.setHours(0,0,0,0)) {
            dayElement.classList.add('disabled');
            dayElement.style.cssText += `
                color: #ccc;
                cursor: not-allowed;
                background: #f8f9fa;
            `;
        } else {
            // Check availability from server
            checkDateAvailability(date, dayElement);
        }
        
        calendarGrid.appendChild(dayElement);
    }
}

// Check if a date has available time slots
async function checkDateAvailability(date, dayElement) {
    try {
        const dateStr = formatDate(date);
        const response = await fetch(`${API_BASE_URL}/availability/${dateStr}`);
        
        if (response.ok) {
            const timeSlots = await response.json();
            if (timeSlots.length === 0) {
                // No availability
                dayElement.classList.add('unavailable');
                dayElement.style.cssText += `
                    background: #f8d7da;
                    color: #721c24;
                    cursor: not-allowed;
                `;
            } else {
                // Has availability
                dayElement.classList.add('available');
                dayElement.style.cssText += `
                    background: #d4edda;
                    color: #155724;
                    cursor: pointer;
                `;
                dayElement.addEventListener('click', () => selectDate(date, dayElement));
            }
        } else {
            // Default to unavailable if can't check
            dayElement.classList.add('unavailable');
            dayElement.style.cssText += `
                background: #f8d7da;
                color: #721c24;
                cursor: not-allowed;
            `;
        }
    } catch (error) {
        console.error('Error checking availability for', date, error);
        // Default to unavailable on error
        dayElement.classList.add('unavailable');
        dayElement.style.cssText += `
            background: #f8d7da;
            color: #721c24;
            cursor: not-allowed;
        `;
    }
}

// Change calendar month
function changeMonth(direction) {
    calendarDate.setMonth(calendarDate.getMonth() + direction);
    initCalendar();
}

// Select a date
function selectDate(date, dayElement) {
    // Remove previous selection
    document.querySelectorAll('.calendar-day').forEach(day => {
        day.classList.remove('selected');
        // Reset styles for available days
        if (day.classList.contains('available')) {
            day.style.cssText = day.style.cssText.replace(/background: [^;]+;/, 'background: #d4edda;');
            day.style.cssText = day.style.cssText.replace(/color: [^;]+;/, 'color: #155724;');
        }
    });
    
    // Select new date
    dayElement.classList.add('selected');
    dayElement.style.cssText = dayElement.style.cssText.replace(/background: [^;]+;/, 'background: #3498db !important;');
    dayElement.style.cssText = dayElement.style.cssText.replace(/color: [^;]+;/, 'color: white !important;');
    dayElement.style.fontWeight = 'bold';
    
    selectedDate = date;
    
    // Load available time slots
    loadTimeSlots(formatDate(date));
}

// Load available time slots for selected date
async function loadTimeSlots(dateStr) {
    const timeSlotsContainer = document.getElementById('timeSlots');
    
    try {
        timeSlotsContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; color: #666;">
                <div class="spinner" style="border: 3px solid #f3f3f3; border-top: 3px solid #3498db; border-radius: 50%; width: 30px; height: 30px; animation: spin 1s linear infinite; margin: 0 auto 10px;"></div>
                Loading available times...
            </div>
        `;
        
        const response = await fetch(`${API_BASE_URL}/availability/${dateStr}`);
        
        if (response.ok) {
            const timeSlots = await response.json();
            renderTimeSlots(timeSlots);
        } else {
            throw new Error('Failed to load time slots');
        }
    } catch (error) {
        console.error('Error loading time slots:', error);
        timeSlotsContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; color: #dc3545;">
                ⚠️ Failed to load time slots. Please try again.
            </div>
        `;
    }
}

// Render time slots
function renderTimeSlots(timeSlots) {
    const timeSlotsContainer = document.getElementById('timeSlots');
    timeSlotsContainer.innerHTML = '';
    
    if (timeSlots.length === 0) {
        timeSlotsContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; color: #666;">
                <div style="font-size: 24px; margin-bottom: 10px;">📅</div>
                <p>No available times for this date</p>
                <p style="font-size: 14px; color: #999; margin-top: 5px;">Please select another date</p>
            </div>
        `;
        return;
    }
    
    timeSlots.forEach(time => {
        const timeElement = document.createElement('div');
        timeElement.classList.add('time-slot');
        timeElement.textContent = formatTime(time);
        timeElement.dataset.time = time;
        
        timeElement.addEventListener('click', () => selectTime(time, timeElement));
        timeSlotsContainer.appendChild(timeElement);
    });
}

// Select a time slot
function selectTime(time, timeElement) {
    document.querySelectorAll('.time-slot').forEach(slot => {
        slot.classList.remove('selected');
    });
    
    timeElement.classList.add('selected');
    selectedTime = time;
    
    console.log('Selected time:', selectedTime);
}

// Setup event listeners
function setupEventListeners() {
    // Payment option selection
    document.querySelectorAll('.payment-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.payment-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            
            this.classList.add('selected');
            selectedPayment = this.dataset.payment;
            
            const cardDetails = document.getElementById('cardDetails');
            if (selectedPayment === 'online') {
                cardDetails.classList.remove('hidden');
            } else {
                cardDetails.classList.add('hidden');
            }
        });
    });
}

// Navigation functions
function nextStep() {
    if (validateCurrentStep()) {
        if (currentStep < 4) {
            currentStep++;
            showStep(currentStep);
        } else {
            completeBooking();
        }
    }
}

function previousStep() {
    if (currentStep > 1) {
        currentStep--;
        showStep(currentStep);
    }
}

function showStep(step) {
    document.querySelectorAll('.form-section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.getElementById(`section${step}`).classList.add('active');
    
    for (let i = 1; i <= 4; i++) {
        const stepEl = document.getElementById(`step${i}`);
        stepEl.classList.remove('active', 'completed');
        
        if (i < step) {
            stepEl.classList.add('completed');
        } else if (i === step) {
            stepEl.classList.add('active');
        }
    }
    
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    prevBtn.style.display = step === 1 ? 'none' : 'inline-flex';
    nextBtn.textContent = step === 4 ? 'Complete Booking' : 'Next →';
    
    if (step === 4) {
        updateBookingSummary();
    }
    
    currentStep = step;
}

// Validate current step
function validateCurrentStep() {
    switch (currentStep) {
        case 1:
            if (!selectedService) {
                showMessage('Please select a service', 'error');
                return false;
            }
            break;
            
        case 2:
            if (!selectedDate) {
                showMessage('Please select a date', 'error');
                return false;
            }
            if (!selectedTime) {
                showMessage('Please select a time slot', 'error');
                return false;
            }
            break;
            
        case 3:
            const firstName = document.getElementById('firstName').value.trim();
            const lastName = document.getElementById('lastName').value.trim();
            const email = document.getElementById('email').value.trim();
            const phone = document.getElementById('phone').value.trim();
            
            if (!firstName || !lastName || !email || !phone) {
                showMessage('Please fill in all required fields', 'error');
                return false;
            }
            
            if (!validateEmail(email)) {
                showMessage('Please enter a valid email address', 'error');
                return false;
            }
            break;
            
        case 4:
            if (!selectedPayment) {
                showMessage('Please select a payment option', 'error');
                return false;
            }
            break;
    }
    return true;
}

// Update booking summary
function updateBookingSummary() {
    const summary = document.getElementById('bookingSummary');
    
    if (!selectedService || !selectedDate || !selectedTime) {
        summary.innerHTML = '<p style="text-align: center; color: #666;">Please complete previous steps</p>';
        return;
    }
    
    const dateStr = selectedDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    const timeStr = formatTime(selectedTime);
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    
    summary.innerHTML = `
        <h4 style="margin-bottom: 20px; color: #2c3e50;">Booking Summary</h4>
        <div class="summary-row">
            <span><strong>Service:</strong></span>
            <span>${selectedService.displayName}</span>
        </div>
        <div class="summary-row">
            <span><strong>Client:</strong></span>
            <span>${firstName} ${lastName}</span>
        </div>
        <div class="summary-row">
            <span><strong>Date:</strong></span>
            <span>${dateStr}</span>
        </div>
        <div class="summary-row">
            <span><strong>Time:</strong></span>
            <span>${timeStr}</span>
        </div>
        <div class="summary-row">
            <span><strong>Duration:</strong></span>
            <span>${selectedService.duration} minutes</span>
        </div>
        <div class="summary-row">
            <span><strong>Total Amount:</strong></span>
            <span><strong>$${selectedService.price}</strong></span>
        </div>
    `;
}

// Complete booking
async function completeBooking() {
    const nextBtn = document.getElementById('nextBtn');
    const originalText = nextBtn.textContent;
    
    try {
        nextBtn.textContent = 'Processing...';
        nextBtn.disabled = true;
        
        const bookingData = {
            service: selectedService.displayName,
            price: selectedService.price,
            duration: selectedService.duration,
            date: formatDate(selectedDate),
            time: selectedTime,
            clientName: `${document.getElementById('firstName').value.trim()} ${document.getElementById('lastName').value.trim()}`,
            clientEmail: document.getElementById('email').value.trim(),
            clientPhone: document.getElementById('phone').value.trim(),
            notes: document.getElementById('notes').value.trim(),
            paymentMethod: selectedPayment
        };
        
        console.log('Submitting booking:', bookingData);
        
        const response = await fetch(`${API_BASE_URL}/bookings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(bookingData)
        });
        
        if (response.ok) {
            const result = await response.json();
            console.log('Booking successful:', result);
            
            document.querySelector('.button-group').style.display = 'none';
            
            document.querySelectorAll('.form-section').forEach(section => {
                section.classList.remove('active');
            });
            document.getElementById('successSection').classList.add('active');
            
            for (let i = 1; i <= 4; i++) {
                document.getElementById(`step${i}`).classList.remove('active');
                document.getElementById(`step${i}`).classList.add('completed');
            }
            
            showMessage('Booking completed successfully!', 'success');
        } else {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Booking failed');
        }
    } catch (error) {
        console.error('Booking error:', error);
        showMessage(`Booking failed: ${error.message}`, 'error');
        
        nextBtn.textContent = originalText;
        nextBtn.disabled = false;
    }
}

// Reset booking form
function resetBooking() {
    currentStep = 1;
    selectedService = null;
    selectedDate = null;
    selectedTime = null;
    selectedPayment = null;
    calendarDate = new Date(); // Reset calendar to current month
    
    document.querySelectorAll('input, textarea').forEach(input => {
        if (input.type !== 'submit' && input.type !== 'button') {
            input.value = '';
        }
    });
    
    document.querySelectorAll('.selected').forEach(el => {
        el.classList.remove('selected');
    });
    
    document.querySelector('.button-group').style.display = 'flex';
    document.getElementById('cardDetails').classList.add('hidden');
    
    showStep(1);
    loadServices();
    initCalendar();
    
    showMessage('Ready for new booking', 'success');
}

// Utility functions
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

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function showMessage(message, type) {
    const existingMessages = document.querySelectorAll('.message-popup');
    existingMessages.forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message-popup');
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
        animation: slideIn 0.3s ease;
        background: ${type === 'success' ? '#28a745' : '#dc3545'};
    `;
    
    messageDiv.textContent = message;
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
        messageDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => messageDiv.remove(), 300);
    }, 4000);
}

// Add CSS animations for messages and spinner
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);

console.log('Enhanced booking system with month display loaded successfully');
