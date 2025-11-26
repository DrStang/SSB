// Global variables
let currentStep = 1;
let selectedService = null;
let selectedDate = null;
let selectedTime = null;
let selectedPayment = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Booking system initializing...');
    initCalendar();
    attachEventListeners();
});

function attachEventListeners() {
    // Service card selection
    document.querySelectorAll('.service-card').forEach(card => {
        card.addEventListener('click', function() {
            console.log('Service card clicked:', card.dataset.service);
            document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            
            selectedService = {
                name: card.dataset.service,
                price: parseInt(card.dataset.price),
                duration: card.dataset.duration,
                displayName: card.querySelector('.service-name').textContent
            };
            
            // Show modals based on service type
            if (card.dataset.service === 'car-detailing') {
                showCarDetailingOptions();
            } else if (card.dataset.service === 'mowing') {
                showYardSizeOptions();
            } else if (card.dataset.service === 'dog-walking') {
                showDogWalkingOptions();
            }
        });
    });

    // Payment option selection
    document.querySelectorAll('.payment-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
            option.classList.add('selected');
            selectedPayment = option.dataset.payment;
            
            const cardDetails = document.getElementById('cardDetails');
            if (selectedPayment === 'online') {
                cardDetails.classList.remove('hidden');
            } else {
                cardDetails.classList.add('hidden');
            }
        });
    });
}

function initCalendar() {
    const calendar = document.getElementById('calendar');
    const today = new Date();
    
    // Add day headers
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    days.forEach(day => {
        const dayElement = document.createElement('div');
        dayElement.textContent = day;
        dayElement.style.fontWeight = 'bold';
        dayElement.style.textAlign = 'center';
        dayElement.style.padding = '10px';
        calendar.appendChild(dayElement);
    });

    // Generate next 30 days
    for (let i = 1; i <= 30; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        
        const dayElement = document.createElement('div');
        dayElement.classList.add('calendar-day');
        dayElement.textContent = date.getDate();
        
        // Make weekdays available
        if (date.getDay() !== 0 && date.getDay() !== 6) {
            dayElement.classList.add('available');
            dayElement.addEventListener('click', () => selectDate(date, dayElement));
        }
        
        calendar.appendChild(dayElement);
    }
    
    // Add time slot click handlers
    setTimeout(() => {
        document.querySelectorAll('.time-slot').forEach(slot => {
            slot.addEventListener('click', function() {
                selectTime(this.dataset.time, this);
            });
        });
    }, 100);
}

function showCarDetailingOptions() {
    const modal = createModal(`
        <h3 style="margin-bottom: 20px; text-align: center;">Select Detailing Type</h3>
        <div style="display: grid; gap: 15px;">
            <button class="btn btn-primary" onclick="selectDetailOption('interior', 15, '30')">Interior Only - $15 (30 min)</button>
            <button class="btn btn-primary" onclick="showExteriorOptions()">Exterior Only</button>
            <button class="btn btn-primary" onclick="selectDetailOption('complete', 50, '120')">Complete - $50 (2 hrs)</button>
        </div>
        <button onclick="closeModal()" style="margin-top: 20px; width: 100%;" class="btn btn-secondary">Cancel</button>
    `);
}

function showExteriorOptions() {
    const modal = createModal(`
        <h3 style="margin-bottom: 20px; text-align: center;">Select Vehicle Type</h3>
        <div style="display: grid; gap: 15px;">
            <button class="btn btn-primary" onclick="selectDetailOption('exterior-car', 20, '60')">Car - $20 (1 hr)</button>
            <button class="btn btn-primary" onclick="selectDetailOption('exterior-suv', 25, '60')">SUV - $25 (1 hr)</button>
            <button class="btn btn-primary" onclick="selectDetailOption('exterior-truck', 30, '60')">Truck - $30 (1 hr)</button>
        </div>
        <button onclick="showCarDetailingOptions()" style="margin-top: 20px; width: 100%;" class="btn btn-secondary">Back</button>
    `);
}

function showYardSizeOptions() {
    const modal = createModal(`
        <h3 style="margin-bottom: 20px; text-align: center;">Select Yard Size</h3>
        <div style="display: grid; gap: 15px;">
            <button class="btn btn-primary" onclick="selectYardSize('small', 20)">Small Yard - $20</button>
            <button class="btn btn-primary" onclick="selectYardSize('medium', 27)">Medium Yard - $27</button>
            <button class="btn btn-primary" onclick="selectYardSize('large', 35)">Large Yard - $35</button>
        </div>
        <button onclick="closeModal()" style="margin-top: 20px; width: 100%;" class="btn btn-secondary">Cancel</button>
    `);
}

function showDogWalkingOptions() {
    const modal = createModal(`
        <h3 style="margin-bottom: 20px; text-align: center;">Select Walking Schedule</h3>
        <p style="text-align: center; margin-bottom: 20px; color: #666;">15-minute sessions</p>
        <div style="display: grid; gap: 12px;">
            <button class="btn btn-primary" onclick="selectDogWalking(1, 5)">1 Day per Week - $5</button>
            <button class="btn btn-primary" onclick="selectDogWalking(2, 10)">2 Days per Week - $10</button>
            <button class="btn btn-primary" onclick="selectDogWalking(3, 15)">3 Days per Week - $15</button>
            <button class="btn btn-primary" onclick="selectDogWalking(4, 20)">4 Days per Week - $20</button>
            <button class="btn btn-primary" onclick="selectDogWalking(5, 25)">5 Days per Week - $25</button>
            <button class="btn btn-primary" onclick="selectDogWalking(6, 35)">6 Days per Week - $35</button>
            <button class="btn btn-primary" onclick="selectDogWalking(7, 45)">7 Days per Week - $45</button>
        </div>
        <button onclick="closeModal()" style="margin-top: 20px; width: 100%;" class="btn btn-secondary">Cancel</button>
    `);
}

function createModal(content) {
    closeModal(); // Close any existing modal
    
    const modal = document.createElement('div');
    modal.id = 'serviceModal';
    modal.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center;">
            <div style="background: white; padding: 30px; border-radius: 15px; max-width: 450px; width: 90%; max-height: 80vh; overflow-y: auto;">
                ${content}
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    return modal;
}

function closeModal() {
    const modal = document.getElementById('serviceModal');
    if (modal) modal.remove();
}

function selectDetailOption(type, price, duration) {
    selectedService.price = price;
    selectedService.duration = duration;
    selectedService.displayName = `Car Detailing (${type})`;
    closeModal();
    console.log('Selected car detailing:', selectedService);
}

function selectYardSize(size, price) {
    selectedService.price = price;
    selectedService.displayName = `Lawn Mowing (${size} yard)`;
    closeModal();
    console.log('Selected lawn mowing:', selectedService);
}

function selectDogWalking(days, price) {
    selectedService.price = price;
    selectedService.duration = "15";
    selectedService.displayName = `Dog Walking (${days} day${days > 1 ? 's' : ''} per week)`;
    closeModal();
    console.log('Selected dog walking:', selectedService);
}

function selectDate(date, element) {
    document.querySelectorAll('.calendar-day').forEach(day => day.classList.remove('selected'));
    element.classList.add('selected');
    selectedDate = date;
    console.log('Selected date:', date);
}

function selectTime(time, element) {
    document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
    element.classList.add('selected');
    selectedTime = time;
    console.log('Selected time:', time);
}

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
    
    document.querySelectorAll('.step').forEach((stepEl, index) => {
        stepEl.classList.toggle('active', index + 1 === step);
    });
    
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    prevBtn.style.display = step === 1 ? 'none' : 'inline-flex';
    nextBtn.textContent = step === 4 ? 'Complete Booking' : 'Next';
    
    if (step === 4) {
        updateBookingSummary();
    }
}

function validateCurrentStep() {
    switch (currentStep) {
        case 1:
            if (!selectedService) {
                alert('Please select a service');
                return false;
            }
            break;
        case 2:
            if (!selectedDate || !selectedTime) {
                alert('Please select both date and time');
                return false;
            }
            break;
        case 3:
            const firstName = document.getElementById('firstName').value;
            const lastName = document.getElementById('lastName').value;
            const email = document.getElementById('email').value;
            const phone = document.getElementById('phone').value;
            
            if (!firstName || !lastName || !email || !phone) {
                alert('Please fill in all required fields');
                return false;
            }
            break;
        case 4:
            if (!selectedPayment) {
                alert('Please select a payment option');
                return false;
            }
            break;
    }
    return true;
}

function updateBookingSummary() {
    const summary = document.getElementById('bookingSummary');
    const dateStr = selectedDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    const timeStr = formatTime(selectedTime);
    
    summary.innerHTML = `
        <div class="summary-row">
            <span>Service:</span>
            <span>${selectedService.displayName}</span>
        </div>
        <div class="summary-row">
            <span>Date:</span>
            <span>${dateStr}</span>
        </div>
        <div class="summary-row">
            <span>Time:</span>
            <span>${timeStr}</span>
        </div>
        <div class="summary-row">
            <span>Duration:</span>
            <span>${selectedService.duration} minutes</span>
        </div>
        <div class="summary-row">
            <span>Total Amount:</span>
            <span>$${selectedService.price}</span>
        </div>
    `;
}

function formatTime(time) {
    const [hour, minute] = time.split(':');
    const hourInt = parseInt(hour);
    const ampm = hourInt >= 12 ? 'PM' : 'AM';
    const displayHour = hourInt > 12 ? hourInt - 12 : hourInt;
    return `${displayHour}:${minute} ${ampm}`;
}

async function completeBooking() {
    try {
        const bookingData = {
            service: selectedService.displayName,
            price: selectedService.price,
            duration: parseInt(selectedService.duration),
            date: selectedDate.toISOString().split('T')[0],
            time: selectedTime,
            clientName: `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}`,
            clientEmail: document.getElementById('email').value,
            clientPhone: document.getElementById('phone').value,
            notes: document.getElementById('notes').value || '',
            paymentMethod: selectedPayment
        };

        console.log('Booking data:', bookingData);

        const response = await fetch('/api/bookings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bookingData)
        });
        
        if (response.ok) {
            document.querySelector('.button-group').style.display = 'none';
            document.querySelectorAll('.form-section').forEach(section => {
                section.classList.remove('active');
            });
            document.getElementById('successSection').classList.add('active');
            document.querySelectorAll('.step').forEach(step => {
                step.classList.remove('active');
            });
        } else {
            throw new Error('Booking failed');
        }
    } catch (error) {
        alert('Failed to complete booking. Please try again.');
        console.error('Booking error:', error);
    }
}

function resetBooking() {
    currentStep = 1;
    selectedService = null;
    selectedDate = null;
    selectedTime = null;
    selectedPayment = null;
    
    document.querySelectorAll('input, textarea').forEach(input => input.value = '');
    document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
    
    document.querySelector('.button-group').style.display = 'flex';
    showStep(1);
    initCalendar();
}
