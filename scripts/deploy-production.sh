#!/bin/bash

echo "🚀 Deploying to production..."

# Stop existing service
if systemctl is-active --quiet appointment-booking; then
    echo "🛑 Stopping existing service..."
    sudo systemctl stop appointment-booking
fi

# Backup current version
if [ -d "/var/www/appointment-booking" ]; then
    echo "💾 Creating backup of current version..."
    sudo mv /var/www/appointment-booking /var/www/appointment-booking-backup-$(date +%Y%m%d_%H%M%S)
fi

# Deploy new version
echo "📦 Deploying new version..."
sudo mkdir -p /var/www/appointment-booking
sudo cp -r . /var/www/appointment-booking/
sudo chown -R www-data:www-data /var/www/appointment-booking

# Install dependencies
echo "📦 Installing production dependencies..."
cd /var/www/appointment-booking
sudo -u www-data npm ci --only=production

# Setup systemd service
echo "⚙️ Setting up systemd service..."
sudo cp config/appointment-booking.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable appointment-booking

# Start service
echo "▶️ Starting service..."
sudo systemctl start appointment-booking

# Check status
sleep 3
if systemctl is-active --quiet appointment-booking; then
    echo "✅ Service started successfully!"
else
    echo "❌ Service failed to start. Check logs:"
    sudo journalctl -u appointment-booking --no-pager -n 20
    exit 1
fi

# Setup monitoring cron job
echo "📊 Setting up monitoring..."
(sudo crontab -l 2>/dev/null; echo "*/5 * * * * /var/www/appointment-booking/scripts/monitor.sh") | sudo crontab -

# Setup backup cron job
echo "💾 Setting up automatic backups..."
(sudo crontab -l 2>/dev/null; echo "0 2 * * * /var/www/appointment-booking/scripts/backup.sh") | sudo crontab -

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📋 Post-deployment checklist:"
echo "1. Visit http://localhost:3000 to test the application"
echo "2. Visit http://localhost:3000/admin for admin panel"
echo "3. Setup SSL: ./scripts/setup-ssl.sh yourdomain.com"
echo "4. Configure nginx: cp config/nginx.conf /etc/nginx/sites-available/"
echo "5. Change default admin password (admin/admin123)"
echo ""
