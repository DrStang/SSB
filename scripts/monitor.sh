#!/bin/bash

# Simple monitoring script
APP_URL="http://localhost:3000/api/health"
LOG_FILE="/var/log/appointment-booking-monitor.log"

echo "$(date): Starting health check..." >> $LOG_FILE

# Check if app is responding
if curl -f -s $APP_URL > /dev/null; then
    echo "$(date): Application OK" >> $LOG_FILE
else
    echo "$(date): ERROR - Application not responding!" >> $LOG_FILE
    # Restart service if needed
    if systemctl is-active --quiet appointment-booking; then
        systemctl restart appointment-booking
        echo "$(date): Service restarted" >> $LOG_FILE
    fi
fi

# Check disk space
DISK_USAGE=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ $DISK_USAGE -gt 90 ]; then
    echo "$(date): WARNING - Disk usage high: $DISK_USAGE%" >> $LOG_FILE
fi

# Check memory usage
MEMORY_USAGE=$(free | grep Mem | awk '{printf("%.1f"), $3/$2 * 100.0}')
if (( $(echo "$MEMORY_USAGE > 90" | bc -l) )); then
    echo "$(date): WARNING - Memory usage high: $MEMORY_USAGE%" >> $LOG_FILE
fi

echo "$(date): Health check complete" >> $LOG_FILE
