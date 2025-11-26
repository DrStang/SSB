#!/bin/bash

echo "🔧 Fixing inline event handlers..."

cd /var/www/appointment-booking || exit 1

# Stop the service
sudo systemctl stop appointment-booking

# Update server.js to add script-src-attr unsafe-inline
echo "📝 Updating server.js CSP configuration..."
sudo tee server.js > /dev/null << 'EOF'
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// CORS configuration
app.use(cors({
  origin: true,
  credentials: true
}));

// Security middleware with very relaxed CSP for development
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
  originAgentCluster: false
}));

app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public', {
  setHeaders: (res, path) => {
    res.removeHeader('Cross-Origin-Opener-Policy');
    res.removeHeader('Origin-Agent-Cluster');
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);

// Initialize SQLite database
const db = new sqlite3.Database('./database.sqlite');

// Create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service TEXT NOT NULL,
    price INTEGER NOT NULL,
    duration INTEGER NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    client_phone TEXT NOT NULL,
    notes TEXT,
    status TEXT DEFAULT 'pending',
    payment_method TEXT,
    payment_status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS schedule (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    available BOOLEAN DEFAULT 1,
    booked BOOLEAN DEFAULT 0,
    booking_id INTEGER,
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    email TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  const defaultPassword = bcrypt.hashSync('admin123', 10);
  db.run(`INSERT OR IGNORE INTO admin_users (username, password_hash) VALUES (?, ?)`, 
    ['admin', defaultPassword], 
    function(err) {
      if (err) {
        console.error('Error creating default admin user:', err);
      } else if (this.changes > 0) {
        console.log('✅ Default admin user created: username=admin, password=admin123');
      }
    }
  );
});

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/api/availability/:date', (req, res) => {
  const { date } = req.params;
  db.all(
    'SELECT time, available, booked FROM schedule WHERE date = ? AND available = 1 AND booked = 0',
    [date],
    (err, rows) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }
      res.json(rows.map(row => row.time));
    }
  );
});

app.post('/api/bookings', (req, res) => {
  const {
    service, price, duration, date, time,
    clientName, clientEmail, clientPhone, notes,
    paymentMethod
  } = req.body;

  if (!service || !price || !date || !time || !clientName || !clientEmail || !clientPhone) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run(
    `INSERT INTO bookings (service, price, duration, date, time, client_name, client_email, client_phone, notes, payment_method)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [service, price, duration, date, time, clientName, clientEmail, clientPhone, notes, paymentMethod],
    function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Failed to create booking' });
        return;
      }

      const bookingId = this.lastID;
      db.run(
        'UPDATE schedule SET booked = 1, booking_id = ? WHERE date = ? AND time = ?',
        [bookingId, date, time]
      );

      res.json({ 
        success: true, 
        bookingId,
        message: 'Booking created successfully' 
      });
    }
  );
});

// Admin authentication middleware
const authenticateAdmin = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.adminId = decoded.id;
    next();
  });
};

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  db.get(
    'SELECT id, username, password_hash FROM admin_users WHERE username = ?',
    [username],
    async (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const token = jwt.sign(
        { id: user.id, username: user.username },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
      );
      res.json({ token, username: user.username });
    }
  );
});

app.get('/api/admin/bookings', authenticateAdmin, (req, res) => {
  db.all('SELECT * FROM bookings ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: 'Database error' });
      return;
    }
    res.json(rows);
  });
});

app.put('/api/admin/bookings/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }
  db.run(
    'UPDATE bookings SET status = ? WHERE id = ?',
    [status, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: 'Failed to update booking' });
        return;
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      res.json({ success: true });
    }
  );
});

app.get('/api/admin/schedule', authenticateAdmin, (req, res) => {
  db.all('SELECT * FROM schedule ORDER BY date, time', (err, rows) => {
    if (err) {
      res.status(500).json({ error: 'Database error' });
      return;
    }
    const scheduleData = {};
    rows.forEach(row => {
      if (!scheduleData[row.date]) {
        scheduleData[row.date] = { available: true, timeSlots: [] };
      }
      scheduleData[row.date].timeSlots.push({
        time: row.time,
        booked: Boolean(row.booked)
      });
    });
    res.json(scheduleData);
  });
});

app.post('/api/admin/schedule', authenticateAdmin, (req, res) => {
  const scheduleData = req.body;
  db.run('DELETE FROM schedule WHERE booked = 0', (err) => {
    if (err) {
      res.status(500).json({ error: 'Failed to clear schedule' });
      return;
    }
    const stmt = db.prepare('INSERT INTO schedule (date, time, available, booked) VALUES (?, ?, ?, ?)');
    for (const [date, dayData] of Object.entries(scheduleData)) {
      if (dayData.available && dayData.timeSlots) {
        dayData.timeSlots.forEach(slot => {
          stmt.run(date, slot.time, 1, slot.booked ? 1 : 0);
        });
      }
    }
    stmt.finalize((finalizeErr) => {
      if (finalizeErr) {
        res.status(500).json({ error: 'Failed to update schedule' });
        return;
      }
      res.json({ success: true });
    });
  });
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('📁 Database connection closed.');
    }
    process.exit(0);
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 Main app: http://localhost:${PORT}`);
  console.log(`⚙️  Admin panel: http://localhost:${PORT}/admin`);
});

module.exports = app;
EOF

echo "✅ Updated server.js with script-src-attr unsafe-inline"

# Set proper permissions
echo "🔐 Setting permissions..."
sudo chown -R www-data:www-data /var/www/appointment-booking/
sudo chmod -R 755 /var/www/appointment-booking/public/

# Start the service
echo "🔄 Starting service..."
sudo systemctl start appointment-booking

# Wait and check status
sleep 3

if sudo systemctl is-active --quiet appointment-booking; then
    echo ""
    echo "✅ CSP fix completed successfully!"
    echo ""
    echo "📋 What was fixed:"
    echo "   ✅ Added script-src-attr 'unsafe-inline' to CSP"
    echo "   ✅ Server configuration updated"
    echo "   ✅ Service restarted"
    echo ""
    echo "🌐 Test your application:"
    echo "   • Main page: http://$(hostname -I | awk '{print $1}'):3000"
    echo "   • Admin panel: http://$(hostname -I | awk '{print $1}'):3000/admin"
    echo ""
    echo "🧪 Modal buttons should now work!"
    echo "   • Click service cards"
    echo "   • Click modal buttons"
    echo "   • Try admin login"
    echo ""
else
    echo "❌ Service failed to start!"
    echo ""
    echo "📋 Checking logs..."
    sudo journalctl -u appointment-booking --no-pager -n 20
fi
