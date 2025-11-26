#!/bin/bash

echo "🔧 Fixing Appointment Booking System deployment..."

# Navigate to app directory
cd /var/www/appointment-booking || {
    echo "❌ Directory /var/www/appointment-booking not found!"
    echo "Please ensure the application files are in the correct location."
    exit 1
}

# Stop the service if running
echo "🛑 Stopping service..."
sudo systemctl stop appointment-booking 2>/dev/null || true

# Check if package.json exists
if [ ! -f "package.json" ]; then
    echo "❌ package.json not found! Creating it..."
    cat > package.json << 'EOF'
{
  "name": "appointment-booking-system",
  "version": "1.0.0",
  "description": "Professional appointment booking system with admin panel",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "helmet": "^7.0.0",
    "compression": "^1.7.4",
    "morgan": "^1.10.0",
    "sqlite3": "^5.1.6",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "dotenv": "^16.3.1",
    "express-rate-limit": "^6.8.1",
    "validator": "^13.11.0"
  },
  "engines": {
    "node": ">=16.0.0"
  }
}
EOF
fi

# Remove existing node_modules if corrupted
if [ -d "node_modules" ]; then
    echo "🗑️ Removing existing node_modules..."
    rm -rf node_modules
fi

# Remove package-lock.json if exists
if [ -f "package-lock.json" ]; then
    echo "🗑️ Removing package-lock.json..."
    rm package-lock.json
fi

# Check Node.js version
echo "📋 Checking Node.js version..."
NODE_VERSION=$(node --version 2>/dev/null || echo "not found")
echo "Node.js version: $NODE_VERSION"

if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found! Installing..."
    
    # Install Node.js 18
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    
    echo "✅ Node.js installed: $(node --version)"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install --production

# Check if installation was successful
if [ ! -d "node_modules" ] || [ ! -d "node_modules/express" ]; then
    echo "❌ npm install failed! Trying alternative method..."
    
    # Try with sudo if permission issues
    sudo npm install --production --unsafe-perm=true --allow-root
    
    # Change ownership back to www-data
    sudo chown -R www-data:www-data node_modules/
fi

# Verify Express is installed
if [ -d "node_modules/express" ]; then
    echo "✅ Express module found"
else
    echo "❌ Express module still missing! Installing manually..."
    npm install express --save
fi

# Create .env file if missing
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file..."
    cat > .env << 'EOF'
NODE_ENV=production
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
EOF
fi

# Set proper permissions
echo "🔐 Setting permissions..."
sudo chown -R www-data:www-data /var/www/appointment-booking
sudo chmod +x /var/www/appointment-booking/server.js

# Create logs directory
mkdir -p logs
sudo chown -R www-data:www-data logs

# Test the application
echo "🧪 Testing application..."
if sudo -u www-data node -c server.js; then
    echo "✅ Syntax check passed"
else
    echo "❌ Syntax error in server.js!"
    exit 1
fi

# Update systemd service file
echo "⚙️ Updating systemd service..."
sudo tee /etc/systemd/system/appointment-booking.service > /dev/null << 'EOF'
[Unit]
Description=Appointment Booking System
After=network.target

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/var/www/appointment-booking
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

# Output to syslog
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=appointment-booking

[Install]
WantedBy=multi-user.target
EOF

# Reload systemd and enable service
sudo systemctl daemon-reload
sudo systemctl enable appointment-booking

# Start the service
echo "▶️ Starting service..."
sudo systemctl start appointment-booking

# Wait a moment and check status
sleep 3

if sudo systemctl is-active --quiet appointment-booking; then
    echo "✅ Service started successfully!"
    echo ""
    echo "📊 Service status:"
    sudo systemctl status appointment-booking --no-pager -n 10
    echo ""
    echo "🌐 Application should now be available at:"
    echo "   • Main app: http://$(hostname -I | awk '{print $1}'):3000"
    echo "   • Admin panel: http://$(hostname -I | awk '{print $1}'):3000/admin"
    echo "   • Default admin login: admin / admin123"
    echo ""
    echo "💡 Test the health endpoint:"
    echo "   curl http://localhost:3000/api/health"
else
    echo "❌ Service failed to start!"
    echo ""
    echo "📋 Checking logs..."
    sudo journalctl -u appointment-booking --no-pager -n 20
    echo ""
    echo "🔍 Troubleshooting steps:"
    echo "1. Check if all dependencies are installed:"
    echo "   ls -la node_modules/ | grep express"
    echo ""
    echo "2. Test running manually:"
    echo "   cd /var/www/appointment-booking"
    echo "   sudo -u www-data node server.js"
    echo ""
    echo "3. Check for syntax errors:"
    echo "   node -c server.js"
    echo ""
    echo "4. Verify Node.js version:"
    echo "   node --version  # Should be 16+ "
    
    exit 1
fi
