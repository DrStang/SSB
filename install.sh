#!/bin/bash

echo "🔧 Setting up Appointment Booking System..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Installing Node.js..."
    # For Ubuntu/Debian
    if command -v apt-get &> /dev/null; then
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs
    # For CentOS/RHEL
    elif command -v yum &> /dev/null; then
        curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
        sudo yum install -y nodejs npm
    else
        echo "Please install Node.js 18+ manually"
        exit 1
    fi
fi

echo "✅ Node.js version: $(node --version)"
echo "✅ npm version: $(npm --version)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create logs directory
mkdir -p logs

# Set permissions
chmod +x scripts/*.sh

echo ""
echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Edit .env file with your configuration"
echo "2. Run 'npm start' to start the server"
echo "3. Visit http://localhost:3000 for the booking system"
echo "4. Visit http://localhost:3000/admin for admin panel"
echo "5. Default admin login: username=admin, password=admin123"
echo ""
echo "⚠️  IMPORTANT: Change the default admin password immediately!"
echo ""
