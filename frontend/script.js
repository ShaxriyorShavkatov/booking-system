class BookingSystem {
    constructor() {
        this.currentStep = 'step-name';
        this.bookingData = {
            studentName: '',
            meetingType: '',
            day: '',
            time: ''
        };
        
        this.baseUrl = window.location.origin.includes('localhost') 
            ? 'http://localhost:3000'
            : window.location.origin;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.showStep('step-name');
    }

    bindEvents() {
        // Name step
        document.getElementById('next-name').addEventListener('click', () => this.validateName());
        document.getElementById('studentName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.validateName();
        });

        // Type step
        document.querySelectorAll('.type-option').forEach(option => {
            option.addEventListener('click', (e) => this.selectMeetingType(e));
        });
        document.getElementById('back-type').addEventListener('click', () => this.showStep('step-name'));

        // Day step
        document.querySelectorAll('.day-option:not(.disabled)').forEach(option => {
            option.addEventListener('click', (e) => this.selectDay(e));
        });
        document.getElementById('back-day').addEventListener('click', () => this.showStep('step-type'));

        // Time step
        document.getElementById('back-time').addEventListener('click', () => this.showStep('step-day'));

        // Confirmation step
        document.getElementById('back-confirm').addEventListener('click', () => this.showStep('step-time'));
        document.getElementById('confirm-booking').addEventListener('click', () => this.submitBooking());

        // Success step
        document.getElementById('new-booking').addEventListener('click', () => this.resetForm());
    }

    showStep(stepId) {
        // Hide all steps
        document.querySelectorAll('.step').forEach(step => {
            step.classList.remove('active');
        });

        // Show requested step
        document.getElementById(stepId).classList.add('active');
        this.currentStep = stepId;

        // Update step content if needed
        if (stepId === 'step-confirm') {
            this.updateConfirmation();
        }
    }

    validateName() {
        const nameInput = document.getElementById('studentName');
        const errorElement = document.getElementById('name-error');
        const name = nameInput.value.trim();

        if (name.length < 2) {
            errorElement.textContent = 'Please enter your full name (minimum 2 characters)';
            errorElement.classList.add('show');
            nameInput.focus();
            return;
        }

        if (!/^[a-zA-Z\s]{2,50}$/.test(name)) {
            errorElement.textContent = 'Please enter a valid name (letters and spaces only)';
            errorElement.classList.add('show');
            nameInput.focus();
            return;
        }

        // Valid name
        errorElement.classList.remove('show');
        this.bookingData.studentName = name;
        this.showStep('step-type');
    }

    selectMeetingType(event) {
        const type = event.currentTarget.dataset.type;
        
        // Remove selection from all type options
        document.querySelectorAll('.type-option').forEach(option => {
            option.classList.remove('selected');
        });
        
        // Add selection to clicked option
        event.currentTarget.classList.add('selected');
        this.bookingData.meetingType = type;
        
        // Show day selection after a brief delay for visual feedback
        setTimeout(() => {
            this.showStep('step-day');
        }, 300);
    }

    selectDay(event) {
        const day = event.currentTarget.dataset.day;
        
        // Remove selection from all day options
        document.querySelectorAll('.day-option').forEach(option => {
            option.classList.remove('selected');
        });
        
        // Add selection to clicked option
        event.currentTarget.classList.add('selected');
        this.bookingData.day = day;
        
        // Update time slot display
        document.getElementById('selected-day-time').textContent = 
            `Loading available time slots for ${day}...`;
        
        this.showStep('step-time');
        this.loadTimeSlots(day);
    }

    async loadTimeSlots(day) {
        const timeSlotsContainer = document.getElementById('time-slots');
        timeSlotsContainer.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading available slots...</p></div>';

        try {
            const response = await fetch(`${this.baseUrl}/api/available-slots/${day}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to load time slots');
            }

            this.displayTimeSlots(data.slots);
            document.getElementById('selected-day-time').textContent = 
                `Available slots for ${day} (${data.slots.length} slots available)`;
        } catch (error) {
            timeSlotsContainer.innerHTML = `
                <div class="error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load time slots. Please try again.</p>
                    <button onclick="bookingSystem.loadTimeSlots('${day}')" class="btn-secondary">
                        <i class="fas fa-redo"></i> Retry
                    </button>
                </div>
            `;
            console.error('Error loading time slots:', error);
        }
    }

    displayTimeSlots(slots) {
        const timeSlotsContainer = document.getElementById('time-slots');
        timeSlotsContainer.innerHTML = '';

        if (slots.length === 0) {
            timeSlotsContainer.innerHTML = `
                <div class="no-slots">
                    <i class="fas fa-calendar-times"></i>
                    <p>No available slots for this day.</p>
                    <p>Please select another day.</p>
                </div>
            `;
            return;
        }

        slots.forEach(slot => {
            const slotElement = document.createElement('button');
            slotElement.className = 'time-slot';
            slotElement.textContent = this.formatTimeForDisplay(slot);
            slotElement.dataset.time = slot;
            
            slotElement.addEventListener('click', () => this.selectTimeSlot(slot));
            
            timeSlotsContainer.appendChild(slotElement);
        });
    }

    selectTimeSlot(time) {
        // Remove selection from all time slots
        document.querySelectorAll('.time-slot').forEach(slot => {
            slot.classList.remove('selected');
        });

        // Add selection to clicked slot
        const selectedSlot = document.querySelector(`[data-time="${time}"]`);
        selectedSlot.classList.add('selected');

        this.bookingData.time = time;
        
        // Show confirmation after a brief delay
        setTimeout(() => {
            this.showStep('step-confirm');
        }, 300);
    }

    updateConfirmation() {
        document.getElementById('confirm-name').textContent = this.bookingData.studentName;
        document.getElementById('confirm-type').textContent = 
            this.bookingData.meetingType === 'face-to-face' ? 'Face-to-Face' : 'Zoom Meeting';
        document.getElementById('confirm-day').textContent = this.bookingData.day;
        document.getElementById('confirm-time').textContent = this.formatTimeForDisplay(this.bookingData.time);
    }

    async submitBooking() {
        const confirmBtn = document.getElementById('confirm-booking');
        const originalText = confirmBtn.innerHTML;
        
        // Show loading state
        confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        confirmBtn.disabled = true;

        try {
            const response = await fetch(`${this.baseUrl}/api/bookings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    student_name: this.bookingData.studentName,
                    meeting_type: this.bookingData.meetingType,
                    day: this.bookingData.day,
                    time: this.bookingData.time
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Booking failed');
            }

            // Show success message
            this.showSuccess(data);
        } catch (error) {
            alert(`Booking failed: ${error.message}`);
            console.error('Booking error:', error);
            
            // Restore button state
            confirmBtn.innerHTML = originalText;
            confirmBtn.disabled = false;
        }
    }

    showSuccess(bookingData) {
        // Update success details
        document.getElementById('success-name').textContent = bookingData.student_name;
        document.getElementById('success-type').textContent = 
            bookingData.meeting_type === 'face-to-face' ? 'Face-to-Face' : 'Zoom Meeting';
        document.getElementById('success-day').textContent = bookingData.day;
        document.getElementById('success-time').textContent = this.formatTimeForDisplay(bookingData.time);
        
        // Show success step
        this.showStep('success-message');
    }

    resetForm() {
        // Reset booking data
        this.bookingData = {
            studentName: '',
            meetingType: '',
            day: '',
            time: ''
        };

        // Reset form elements
        document.getElementById('studentName').value = '';
        document.querySelectorAll('.type-option').forEach(option => {
            option.classList.remove('selected');
        });
        document.querySelectorAll('.day-option').forEach(option => {
            option.classList.remove('selected');
        });

        // Show first step
        this.showStep('step-name');
    }

    formatTimeForDisplay(time) {
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes} ${ampm}`;
    }
}

// Initialize the booking system when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.bookingSystem = new BookingSystem();
});