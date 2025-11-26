# Appointment Booking System

A complete appointment booking system with admin panel for managing schedules and bookings.

## Features

- 🗓️ **Service Booking**: Car detailing, lawn mowing, boat washing, dog walking
- 💳 **Payment Integration**: Online payment and pay-at-office options
- 📱 **Responsive Design**: Works on all devices
- ⚙️ **Admin Panel**: Complete schedule and booking management
- 🔒 **Secure**: Rate limiting, SSL, authentication
- 📧 **Email Notifications**: Booking confirmations (optional)
- 📊 **Analytics**: Booking statistics and revenue tracking

## Quick Start

### Prerequisites
- Node.js 16+ 
- npm 8+
- Domain name (for SSL in production)

### Installation

1. **Download and setup:**
   ```bash
   # Extract files to your server
   chmod +x install.sh
   ./install.sh
   ```

2. **Configure environment:**
   ```bash
   # Edit .env with your settings
   nano .env
   ```

3. **Start the application:**
   ```bash
   npm start
   ```

4. **Access the system:**
   - Main app: http://localhost:3000
   - Admin panel: http://localhost:3000/admin
   - Default login: admin/admin123

## Production Deployment

### Option 1: Traditional Server

1. **Deploy to server:**
   ```bash
   # Upload files and run
   ./scripts/deploy-production.sh
   ```

2. **Setup SSL:**
   ```bash
   ./scripts/setup-ssl.sh yourdomain.com
   ```

3. **Configure nginx:**
   ```bash
   sudo cp config/nginx.conf /etc/nginx/sites-available/appointment-booking
   sudo ln -s /etc/nginx/sites-available/appointment-booking /etc/nginx/sites-enabled/
   sudo systemctl restart nginx
   ```

### Option 2: Docker

1. **Using Docker Compose:**
   ```bash
   docker-compose up -d
   ```

2. **Check status:**
   ```bash
   docker-compose ps
   docker-compose logs -f app
   ```

## Configuration

### Environment Variables

Required:
- `NODE_ENV`: production
- `PORT`: 3000 (default)
- `JWT_SECRET`: Random secure string

Optional:
- `STRIPE_SECRET_KEY`: For payment processing
- `SMTP_HOST`: For email notifications
- `DOMAIN`: Your domain name

### Default Admin Access

- Username: `admin`
- Password: `admin123`

**⚠️ Change this immediately after first login!**

## API Endpoints

### Public Endpoints
- `GET /` - Main booking interface
- `GET /api/health` - Health check
- `GET /api/availability/:date` - Get available time slots
- `POST /api/bookings` - Create new booking

### Admin Endpoints (requires authentication)
- `GET /admin` - Admin panel
- `POST /api/admin/login` - Admin login
- `GET /api/admin/bookings` - Get all bookings
- `PUT /api/admin/bookings/:id` - Update booking status
- `GET /api/admin/schedule` - Get schedule
- `POST /api/admin/schedule` - Update schedule

## Maintenance

### Backups
```bash
# Manual backup
./scripts/backup.sh

# Automatic backups are set up via cron
```

### Monitoring
```bash
# Check application status
systemctl status appointment-booking

# View logs
journalctl -u appointment-booking -f

# Health check
curl http://localhost:3000/api/health
```

### Updates
```bash
# Update dependencies
npm update

# Restart service
sudo systemctl restart appointment-booking
```

## File Structure

```
appointment-booking-system/
├── public/
│   ├── index.html          # Main booking interface
│   ├── admin.html          # Admin panel
│   ├── js/
│   │   ├── booking.js      # Booking logic
│   │   └── admin.js        # Admin logic
│   └── css/
│       └── admin.css       # Admin styles
├── scripts/
│   ├── backup.sh           # Backup script
│   ├── monitor.sh          # Monitoring script
│   ├── setup-ssl.sh        # SSL setup
│   └── deploy-production.sh # Production deployment
├── config/
│   ├── nginx.conf          # Nginx configuration
│   └── appointment-booking.service # Systemd service
├── server.js               # Express server
├── package.json            # Dependencies
├── .env                    # Environment variables
├── Dockerfile              # Docker configuration
├── docker-compose.yml      # Docker Compose
└── README.md               # This file
```

## Security Features

- JWT authentication for admin
- Rate limiting on API endpoints
- HTTPS enforcement
- Security headers (Helmet.js)
- Input validation
- SQL injection prevention

## Troubleshooting

### Common Issues

1. **Port already in use:**
   ```bash
   sudo lsof -i :3000
   sudo kill -9 <PID>
   ```

2. **Permission denied:**
   ```bash
   sudo chown -R www-data:www-data /var/www/appointment-booking
   ```

3. **Service won't start:**
   ```bash
   journalctl -u appointment-booking --no-pager -n 50
   ```

4. **Database issues:**
   ```bash
   # Reset database (will lose data!)
   rm database.sqlite
   npm start
   ```

### Getting Help

1. Check application logs: `journalctl -u appointment-booking -f`
2. Check nginx logs: `sudo tail -f /var/log/nginx/error.log`
3. Verify configuration: `node -c server.js`

## License

MIT License - see LICENSE file for details.
