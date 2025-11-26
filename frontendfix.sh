#!/bin/bash

echo "🔧 Direct fix for frontend issues..."

cd /var/www/appointment-booking || exit 1

# Stop service
sudo systemctl stop appointment-booking

# First, let's check what files exist
echo "📋 Current file structure:"
ls -la public/
echo ""
ls -la public/js/ 2>/dev/null || echo "js/ directory missing"
ls -la public/css/ 2>/dev/null || echo "css/ directory missing"
echo ""

# Create directories
sudo mkdir -p public/js public/css

# Create a complete working index.html with embedded JavaScript
echo "📝 Creating complete index.html with embedded JS..."
sudo tee public/index.html > /dev/null << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Book Your Service</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
        }

        .header {
            text-align: center;
            color: white;
            margin-bottom: 40px;
        }

        .header h1 {
            font-size: 3rem;
            font-weight: 700;
            margin-bottom: 10px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }

        .header p {
            font-size: 1.2rem;
            opacity: 0.9;
        }

        .main-card {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            padding: 40px;
            transition: all 0.3s ease;
        }

        .booking-steps {
            display: flex;
            justify-content: center;
            margin-bottom: 40px;
            flex-wrap: wrap;
            gap: 20px;
        }

        .step {
            display: flex;
            align-items: center;
            padding: 15px 25px;
            background: #f8f9fa;
            border-radius: 50px;
            font-weight: 600;
            color: #666;
            transition: all 0.3s ease;
        }

        .step.active {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }

        .step-number {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: #ddd;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 10px;
            font-size: 14px;
            font-weight: bold;
        }

        .step.active .step-number {
            background: rgba(255,255,255,0.3);
            color: white;
        }

        .form-section {
            display: none;
            animation: fadeIn 0.5s ease;
        }

        .form-section.active {
            display: block;
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .section-title {
            font-size: 1.8rem;
            font-weight: 700;
            color: #333;
            margin-bottom: 30px;
            text-align: center;
        }

        .service-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .service-card {
            background: white;
            border: 2px solid #e9ecef;
            border-radius: 15px;
            padding: 25px;
            cursor: pointer;
            transition: all 0.3s ease;
            text-align: center;
        }

        .service-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }

        .service-card.selected {
            border-color: #667eea;
            background: linear-gradient(135deg, #667eea10, #764ba210);
        }

        .service-icon {
            font-size: 3rem;
            margin-bottom: 15px;
        }

        .service-name {
            font-size: 1.3rem;
            font-weight: 600;
            color: #333;
            margin-bottom: 10px;
        }

        .service-price {
            font-size: 1.5rem;
            font-weight: 700;
            color: #667eea;
            margin-bottom: 10px;
        }

        .service-duration {
            color: #666;
            font-size: 0.9rem;
        }

        .calendar-container {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
        }

        @media (max-width: 768px) {
            .calendar-container {
                grid-template-columns: 1fr;
            }
        }

        .calendar {
            background: white;
            border-radius: 15px;
            padding: 20px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }

        .calendar-header {
            display: flex;
            justify-content: between;
            align-items: center;
            margin-bottom: 20px;
        }

        .calendar-grid {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 5px;
        }

        .calendar-day {
            aspect-ratio: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.2s ease;
            font-weight: 500;
        }

        .calendar-day:hover {
            background: #f8f9fa;
        }

        .calendar-day.available {
            background: #e8f5e8;
            color: #28a745;
        }

        .calendar-day.available:hover {
            background: #d4edda;
        }

        .calendar-day.selected {
            background: #667eea;
            color: white;
        }

        .time-slots {
            background: white;
            border-radius: 15px;
            padding: 20px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }

        .time-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
            gap: 10px;
        }

        .time-slot {
            padding: 12px 16px;
            border: 2px solid #e9ecef;
            border-radius: 10px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            font-weight: 500;
        }

        .time-slot:hover {
            border-color: #667eea;
            background: #667eea10;
        }

        .time-slot.selected {
            background: #667eea;
            border-color: #667eea;
            color: white;
        }

        .form-group {
            margin-bottom: 25px;
        }

        .form-label {
            display: block;
            margin-bottom: 8px;
            font-weight: 600;
            color: #333;
        }

        .form-input {
            width: 100%;
            padding: 15px 20px;
            border: 2px solid #e9ecef;
            border-radius: 10px;
            font-size: 16px;
            transition: all 0.3s ease;
        }

        .form-input:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
        }

        @media (max-width: 768px) {
            .form-row {
                grid-template-columns: 1fr;
            }
        }

        .payment-options {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 30px;
        }

        .payment-option {
            background: white;
            border: 2px solid #e9ecef;
            border-radius: 15px;
            padding: 25px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .payment-option:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }

        .payment-option.selected {
            border-color: #667eea;
            background: linear-gradient(135deg, #667eea10, #764ba210);
        }

        .payment-icon {
            font-size: 2.5rem;
            margin-bottom: 15px;
        }

        .booking-summary {
            background: linear-gradient(135deg, #667eea10, #764ba210);
            border-radius: 15px;
            padding: 25px;
            margin-bottom: 30px;
        }

        .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 15px;
            padding-bottom: 15px;
            border-bottom: 1px solid rgba(102, 126, 234, 0.2);
        }

        .summary-row:last-child {
            margin-bottom: 0;
            padding-bottom: 0;
            border-bottom: none;
            font-weight: 700;
            font-size: 1.2rem;
            color: #667eea;
        }

        .btn {
            padding: 15px 30px;
            border: none;
            border-radius: 10px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }

        .btn-primary {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }

        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(102, 126, 234, 0.6);
        }

        .btn-secondary {
            background: #6c757d;
            color: white;
        }

        .btn-secondary:hover {
            background: #5a6268;
            transform: translateY(-2px);
        }

        .button-group {
            display: flex;
            justify-content: space-between;
            gap: 20px;
            margin-top: 30px;
        }

        .success-animation {
            text-align: center;
            padding: 40px;
        }

        .success-icon {
            font-size: 5rem;
            color: #28a745;
            margin-bottom: 20px;
            animation: bounce 1s ease infinite;
        }

        @keyframes bounce {
            0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
            40% { transform: translateY(-10px); }
            60% { transform: translateY(-5px); }
        }

        .hidden {
            display: none;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Book Your Service</h1>
            <p>Schedule car detailing, lawn mowing, or boat washing online</p>
        </div>

        <div class="main-card">
            <div class="booking-steps">
                <div class="step active" id="step1">
                    <div class="step-number">1</div>
                    <span>Select Service</span>
                </div>
                <div class="step" id="step2">
                    <div class="step-number">2</div>
                    <span>Choose Date & Time</span>
                </div>
                <div class="step" id="step3">
                    <div class="step-number">3</div>
                    <span>Your Details</span>
                </div>
                <div class="step" id="step4">
                    <div class="step-number">4</div>
                    <span>Payment & Confirmation</span>
                </div>
            </div>

            <!-- Step 1: Service Selection -->
            <div class="form-section active" id="section1">
                <h2 class="section-title">Choose Your Service</h2>
                <div class="service-grid">
                    <div class="service-card" data-service="car-detailing" data-price="50" data-duration="120">
                        <div class="service-icon">🚗</div>
                        <div class="service-name">Car Detailing</div>
                        <div class="service-price">$15-$50</div>
                        <div class="service-duration">30min-2hrs</div>
                    </div>
                    <div class="service-card" data-service="mowing" data-price="30" data-duration="60">
                        <div class="service-icon">🌿</div>
                        <div class="service-name">Lawn Mowing</div>
                        <div class="service-price">$20-$35</div>
                        <div class="service-duration">1 hour</div>
                    </div>
                    <div class="service-card" data-service="boat-wash" data-price="25" data-duration="90">
                        <div class="service-icon">⛵</div>
                        <div class="service-name">Boat Wash</div>
                        <div class="service-price">$25</div>
                        <div class="service-duration">1.5 hours</div>
                    </div>
                    <div class="service-card" data-service="dog-walking" data-price="5" data-duration="15">
                        <div class="service-icon">🐕</div>
                        <div class="service-name">Dog Walking</div>
                        <div class="service-price">$5-$45</div>
                        <div class="service-duration">15 min sessions</div>
                    </div>
                </div>
            </div>

            <!-- Step 2: Date & Time Selection -->
            <div class="form-section" id="section2">
                <h2 class="section-title">Select Date & Time</h2>
                <div class="calendar-container">
                    <div class="calendar">
                        <div class="calendar-header">
                            <h3>Available Dates</h3>
                        </div>
                        <div class="calendar-grid" id="calendar">
                            <!-- Calendar will be generated by JavaScript -->
                        </div>
                    </div>
                    <div class="time-slots">
                        <div class="calendar-header">
                            <h3>Available Times</h3>
                        </div>
                        <div class="time-grid" id="timeSlots">
                            <div class="time-slot" data-time="09:00">9:00 AM</div>
                            <div class="time-slot" data-time="10:00">10:00 AM</div>
                            <div class="time-slot" data-time="11:00">11:00 AM</div>
                            <div class="time-slot" data-time="14:00">2:00 PM</div>
                            <div class="time-slot" data-time="15:00">3:00 PM</div>
                            <div class="time-slot" data-time="16:00">4:00 PM</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Step 3: Client Details -->
            <div class="form-section" id="section3">
                <h2 class="section-title">Your Information</h2>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">First Name</label>
                        <input type="text" class="form-input" id="firstName" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Last Name</label>
                        <input type="text" class="form-input" id="lastName" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Email</label>
                        <input type="email" class="form-input" id="email" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Phone</label>
                        <input type="tel" class="form-input" id="phone" required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Additional Notes (Optional)</label>
                    <textarea class="form-input" id="notes" rows="4" placeholder="Any specific requirements or notes..."></textarea>
                </div>
            </div>

            <!-- Step 4: Payment & Confirmation -->
            <div class="form-section" id="section4">
                <h2 class="section-title">Payment & Confirmation</h2>
                
                <div class="booking-summary" id="bookingSummary">
                    <!-- Summary will be populated by JavaScript -->
                </div>

                <div class="payment-options">
                    <div class="payment-option" data-payment="online">
                        <div class="payment-icon">💳</div>
                        <h3>Pay Online</h3>
                        <p>Secure payment with card</p>
                    </div>
                    <div class="payment-option" data-payment="office">
                        <div class="payment-icon">🏢</div>
                        <h3>Pay at Office</h3>
                        <p>Pay when you arrive</p>
                    </div>
                </div>

                <div id="cardDetails" class="hidden">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Card Number</label>
                            <input type="text" class="form-input" placeholder="1234 5678 9012 3456">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Expiry</label>
                            <input type="text" class="form-input" placeholder="MM/YY">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Cardholder Name</label>
                            <input type="text" class="form-input" placeholder="John Doe">
                        </div>
                        <div class="form-group">
                            <label class="form-label">CVV</label>
                            <input type="text" class="form-input" placeholder="123">
                        </div>
                    </div>
                </div>
            </div>

            <!-- Success Message -->
            <div class="form-section" id="successSection">
                <div class="success-animation">
                    <div class="success-icon">✅</div>
                    <h2>Booking Confirmed!</h2>
                    <p>Thank you! Your appointment has been successfully scheduled.</p>
                    <p>A confirmation email has been sent to your email address.</p>
                    <div style="margin-top: 30px;">
                        <button class="btn btn-primary" onclick="resetBooking()">Book Another Appointment</button>
                    </div>
                </div>
            </div>

            <div class="button-group">
                <button class="btn btn-secondary" id="prevBtn" onclick="previousStep()">Previous</button>
                <button class="btn btn-primary" id="nextBtn" onclick="nextStep()">Next</button>
            </div>
        </div>
    </div>

    <script>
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

        // Add time slot click handlers
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(() => {
                document.querySelectorAll('.time-slot').forEach(slot => {
                    slot.addEventListener('click', function() {
                        selectTime(this.dataset.time, this);
                    });
                });
            }, 100);
        });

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
                    <span>${selectedService.price}</span>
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
    </script>
</body>
</html>
EOF

echo "✅ Complete index.html created with embedded JavaScript"

# Create complete admin.html with embedded CSS and JavaScript
echo "📝 Creating complete admin.html with embedded CSS/JS..."
sudo tee public/admin.html > /dev/null << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Panel - Schedule Management</title>
    <meta name="robots" content="noindex, nofollow">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            background: linear-gradient(135deg, #2c3e50 0%, #3498db 100%);
            min-height: 100vh;
            padding: 20px;
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
        }

        .header {
            text-align: center;
            color: white;
            margin-bottom: 40px;
        }

        .header h1 {
            font-size: 2.5rem;
            font-weight: 700;
            margin-bottom: 10px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }

        .admin-panel {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            padding: 40px;
        }

        .login-container {
            max-width: 400px;
            margin: 0 auto;
            text-align: center;
        }

        .login-container h2 {
            margin-bottom: 30px;
            color: #333;
        }

        .login-form {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        .form-input {
            width: 100%;
            padding: 15px 20px;
            border: 2px solid #e9ecef;
            border-radius: 10px;
            font-size: 16px;
            transition: all 0.3s ease;
        }

        .form-input:focus {
            outline: none;
            border-color: #3498db;
            box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
        }

        .btn {
            padding: 15px 30px;
            border: none;
            border-radius: 10px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .btn-primary {
            background: linear-gradient(135deg, #3498db, #2c3e50);
            color: white;
        }

        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(52, 152, 219, 0.4);
        }

        .panel-nav {
            display: flex;
            gap: 20px;
            margin-bottom: 30px;
            border-bottom: 2px solid #e9ecef;
            padding-bottom: 20px;
        }

        .nav-tab {
            padding: 12px 24px;
            background: #f8f9fa;
            border: none;
            border-radius: 10px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .nav-tab.active {
            background: linear-gradient(135deg, #3498db, #2c3e50);
            color: white;
        }

        .tab-content {
            display: none;
        }

        .tab-content.active {
            display: block;
        }

        .success-message {
            background: #d4edda;
            color: #155724;
            padding: 15px;
            border-radius: 10px;
            margin-bottom: 20px;
            text-align: center;
            font-weight: 600;
        }

        .error-message {
            background: #f8d7da;
            color: #721c24;
            padding: 15px;
            border-radius: 10px;
            margin-bottom: 20px;
            text-align: center;
            font-weight: 600;
        }

        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .stat-card {
            background: white;
            border-radius: 15px;
            padding: 25px;
            text-align: center;
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }

        .stat-number {
            font-size: 2.5rem;
            font-weight: 700;
            color: #3498db;
            margin-bottom: 5px;
        }

        .stat-label {
            color: #666;
            font-weight: 500;
        }

        .bookings-list {
            margin-top: 30px;
        }

        .booking-item {
            background: white;
            border-radius: 10px;
            padding: 20px;
            margin-bottom: 15px;
            box-shadow: 0 3px 10px rgba(0,0,0,0.1);
        }

        .booking-details h4 {
            color: #333;
            margin-bottom: 10px;
        }

        .booking-details p {
            margin-bottom: 5px;
            color: #666;
        }

        .status-badge {
            padding: 5px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            text-transform: uppercase;
            display: inline-block;
            margin-top: 10px;
        }

        .status-confirmed {
            background: #d4edda;
            color: #155724;
        }

        .status-pending {
            background: #fff3cd;
            color: #856404;
        }

        .status-cancelled {
            background: #f8d7da;
            color: #721c24;
        }

        .btn-success {
            background: #28a745;
            color: white;
            margin-right: 10px;
        }

        .btn-danger {
            background: #dc3545;
            color: white;
        }

        .quick-actions {
            display: flex;
            gap: 15px;
            margin-bottom: 30px;
            flex-wrap: wrap;
        }

        @media (max-width: 768px) {
            .panel-nav {
                flex-direction: column;
                gap: 10px;
            }
            
            .quick-actions {
                flex-direction: column;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Schedule Management</h1>
            <p>Manage your availability and bookings</p>
        </div>

        <div class="admin-panel" id="adminPanel">
            <!-- Content will be loaded by JavaScript -->
        </div>
    </div>

    <script>
        // Global variables
        let bookingsData = [];
        let currentTab = 'schedule';

        // Initialize admin panel
        async function init() {
            const token = localStorage.getItem('adminToken');
            if (!token) {
                showLogin();
                return;
            }
            
            try {
                await loadBookingsFromServer();
                showMainPanel();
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
                        <input type="text" id="username" placeholder="Username" class="form-input">
                        <input type="password" id="password" placeholder="Password" class="form-input">
                        <button onclick="login()" class="btn btn-primary">Login</button>
                    </div>
                    <p style="margin-top: 20px; color: #666; font-size: 14px;">
                        Default: admin / admin123
                    </p>
                </div>
            `;
        }

        // Login function
        async function login() {
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            if (!username || !password) {
                alert('Please enter username and password');
                return;
            }
            
            try {
                const response = await fetch('/api/admin/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ username, password })
                });
                
                if (response.ok) {
                    const data = await response.json();
                    localStorage.setItem('adminToken', data.token);
                    location.reload();
                } else {
                    alert('Invalid credentials');
                }
            } catch (error) {
                alert('Login failed. Please check your connection.');
            }
        }

        // Show main admin panel
        function showMainPanel() {
            document.getElementById('adminPanel').innerHTML = `
                <div class="panel-nav">
                    <button class="nav-tab active" onclick="switchTab('schedule')">Schedule</button>
                    <button class="nav-tab" onclick="switchTab('bookings')">Bookings</button>
                    <button class="nav-tab" onclick="switchTab('settings')">Settings</button>
                </div>

                <!-- Schedule Tab -->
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
                            <div class="stat-number" id="availableSlots">24</div>
                            <div class="stat-label">Available Slots</div>
                        </div>
                    </div>
                    
                    <div style="text-align: center; padding: 40px; background: white; border-radius: 15px; box-shadow: 0 5px 15px rgba(0,0,0,0.1);">
                        <h3>Schedule Management</h3>
                        <p style="margin: 20px 0; color: #666;">Advanced schedule management features coming soon!</p>
                        <button class="btn btn-primary" onclick="refreshBookings()">Refresh Data</button>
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

                <!-- Settings Tab -->
                <div class="tab-content" id="settings-tab">
                    <div style="background: white; border-radius: 15px; padding: 30px; box-shadow: 0 5px 15px rgba(0,0,0,0.1);">
                        <h3>Admin Settings</h3>
                        <p style="margin: 20px 0; color: #666;">Settings panel coming soon!</p>
                        <button class="btn btn-danger" onclick="logout()">Logout</button>
                    </div>
                </div>
            `;
            
            updateStats();
            loadBookings();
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

        // Load bookings from server
        async function loadBookingsFromServer() {
            try {
                const token = localStorage.getItem('adminToken');
                const response = await fetch('/api/admin/bookings', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                
                if (response.ok) {
                    bookingsData = await response.json();
                } else if (response.status === 401) {
                    throw new Error('Unauthorized');
                } else {
                    bookingsData = [];
                }
            } catch (error) {
                console.error('Error loading bookings:', error);
                if (error.message === 'Unauthorized') {
                    throw error;
                }
                bookingsData = [];
            }
        }

        // Load bookings display
        function loadBookings() {
            const bookingsList = document.getElementById('bookingsList');
            if (!bookingsList) return;
            
            bookingsList.innerHTML = '';
            
            if (bookingsData.length === 0) {
                bookingsList.innerHTML = '<div style="text-align: center; padding: 40px; color: #666;">No bookings found</div>';
                return;
            }
            
            bookingsData.forEach(booking => {
                const bookingElement = document.createElement('div');
                bookingElement.classList.add('booking-item');
                bookingElement.innerHTML = `
                    <div class="booking-details">
                        <h4>${booking.service} - ${booking.client_name}</h4>
                        <p><strong>Date:</strong> ${booking.date} at ${booking.time}</p>
                        <p><strong>Contact:</strong> ${booking.client_email} | ${booking.client_phone}</p>
                        <p><strong>Price:</strong> ${booking.price}</p>
                        ${booking.notes ? `<p><strong>Notes:</strong> ${booking.notes}</p>` : ''}
                        <span class="status-badge status-${booking.status}">${booking.status}</span>
                        <div style="margin-top: 15px;">
                            <button class="btn btn-success" onclick="updateBookingStatus('${booking.id}', 'confirmed')">Confirm</button>
                            <button class="btn btn-danger" onclick="updateBookingStatus('${booking.id}', 'cancelled')">Cancel</button>
                        </div>
                    </div>
                `;
                bookingsList.appendChild(bookingElement);
            });
        }

        // Update booking status
        async function updateBookingStatus(bookingId, status) {
            try {
                const token = localStorage.getItem('adminToken');
                const response = await fetch(`/api/admin/bookings/${bookingId}`, {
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

        // Filter bookings
        function filterBookings() {
            const statusFilter = document.getElementById('statusFilter').value;
            
            let filteredBookings = bookingsData;
            if (statusFilter !== 'all') {
                filteredBookings = filteredBookings.filter(b => b.status === statusFilter);
            }
            
            const bookingsList = document.getElementById('bookingsList');
            bookingsList.innerHTML = '';
            
            if (filteredBookings.length === 0) {
                bookingsList.innerHTML = '<div style="text-align: center; padding: 40px; color: #666;">No bookings match the filter criteria</div>';
                return;
            }
            
            filteredBookings.forEach(booking => {
                const bookingElement = document.createElement('div');
                bookingElement.classList.add('booking-item');
                bookingElement.innerHTML = `
                    <div class="booking-details">
                        <h4>${booking.service} - ${booking.client_name}</h4>
                        <p><strong>Date:</strong> ${booking.date} at ${booking.time}</p>
                        <p><strong>Contact:</strong> ${booking.client_email} | ${booking.client_phone}</p>
                        <p><strong>Price:</strong> ${booking.price}</p>
                        ${booking.notes ? `<p><strong>Notes:</strong> ${booking.notes}</p>` : ''}
                        <span class="status-badge status-${booking.status}">${booking.status}</span>
                        <div style="margin-top: 15px;">
                            <button class="btn btn-success" onclick="updateBookingStatus('${booking.id}', 'confirmed')">Confirm</button>
                            <button class="btn btn-danger" onclick="updateBookingStatus('${booking.id}', 'cancelled')">Cancel</button>
                        </div>
                    </div>
                `;
                bookingsList.appendChild(bookingElement);
            });
        }

        // Refresh bookings
        async function refreshBookings() {
            await loadBookingsFromServer();
            loadBookings();
            updateStats();
            showMessage('Bookings refreshed!', 'success');
        }

        // Update statistics
        function updateStats() {
            const today = new Date().toISOString().split('T')[0];
            const thisWeek = getWeekDates();
            
            let todayBookings = 0;
            let weekBookings = 0;
            let totalRevenue = 0;
            
            bookingsData.forEach(booking => {
                if (booking.date === today && booking.status === 'confirmed') {
                    todayBookings++;
                }
                if (thisWeek.includes(booking.date) && booking.status === 'confirmed') {
                    weekBookings++;
                    totalRevenue += booking.price;
                }
            });
            
            if (document.getElementById('todayBookings')) {
                document.getElementById('todayBookings').textContent = todayBookings;
                document.getElementById('weekBookings').textContent = weekBookings;
                document.getElementById('totalRevenue').textContent = `${totalRevenue}`;
            }
        }

        // Utility functions
        function getWeekDates() {
            const today = new Date();
            const week = [];
            for (let i = 0; i < 7; i++) {
                const date = new Date(today);
                date.setDate(today.getDate() + i);
                week.push(date.toISOString().split('T')[0]);
            }
            return week;
        }

        function showMessage(message, type) {
            const existingMessage = document.querySelector('.success-message, .error-message');
            if (existingMessage) existingMessage.remove();
            
            const messageDiv = document.createElement('div');
            messageDiv.classList.add(type === 'success' ? 'success-message' : 'error-message');
            messageDiv.textContent = message;
            
            const adminPanel = document.querySelector('.admin-panel');
            if (adminPanel) {
                adminPanel.insertBefore(messageDiv, adminPanel.firstChild);
                
                setTimeout(() => {
                    messageDiv.remove();
                }, 3000);
            }
        }

        function logout() {
            localStorage.removeItem('adminToken');
            location.reload();
        }

        // Initialize on page load
        window.addEventListener('load', init);
    </script>
</body>
</html>
EOF

echo "✅ Complete admin.html created with embedded CSS/JS"

# Set proper permissions
echo "🔐 Setting permissions..."
sudo chown -R www-data:www-data /var/www/appointment-booking/public
sudo chmod -R 755 /var/www/appointment-booking/public

# Start the service
echo "🔄 Starting service..."
sudo systemctl start appointment-booking

# Wait and check status
sleep 3

if sudo systemctl is-active --quiet appointment-booking; then
    echo ""
    echo "✅ Direct fix completed successfully!"
    echo ""
    echo "📋 What was fixed:"
    echo "   ✅ Complete index.html with embedded JavaScript"
    echo "   ✅ Complete admin.html with embedded CSS/JavaScript"
    echo "   ✅ All functionality is now self-contained"
    echo "   ✅ Service selection and modals should work"
    echo "   ✅ Admin panel styling should be fixed"
    echo ""
    echo "🌐 Test your application:"
    echo "   • Main page: http://$(hostname -I | awk '{print $1}'):3000"
    echo "   • Admin panel: http://$(hostname -I | awk '{print $1}'):3000/admin"
    echo "   • Admin login: admin / admin123"
    echo ""
    echo "🧪 Test checklist:"
    echo "   □ Click on service cards - modals should appear"
    echo "   □ Try booking a service end-to-end"
    echo "   □ Admin panel should have proper blue styling"
    echo "   □ Admin login should work with default credentials"
    echo ""
else
    echo "❌ Service failed to start!"
    echo ""
    echo "📋 Checking logs..."
    sudo journalctl -u appointment-booking --no-pager -n 20
fi
