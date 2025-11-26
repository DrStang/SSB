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

// Trust proxy for proper protocol detection
app.set('trust proxy', 1);

// Security middleware with relaxed settings for local development
app.use(helmet({
  hsts: false,
  contentSecurityPolicy: false,
}));
app.use(compression());
app.use(morgan('combined'));
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later' }
});
app.use('/api/', limiter);

// Initialize SQLite database
const db = new sqlite3.Database('./database.sqlite');

// Create tables
db.serialize(() => {
  // Bookings table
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

  // Schedule table
  db.run(`CREATE TABLE IF NOT EXISTS schedule (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    available BOOLEAN DEFAULT 1,
    booked BOOLEAN DEFAULT 0,
    booking_id INTEGER,
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
  )`);

  // Admin users table
  db.run(`CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    email TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  // Create default admin user
  const defaultPassword = bcrypt.hashSync('admin123', 10);
  db.run('INSERT OR IGNORE INTO admin_users (username, password_hash) VALUES (?, ?)', 
    ['admin', defaultPassword], 
    function(err) {
      if (err) {
        console.error('Error creating default admin user:', err);
      } else if (this.changes > 0) {
        console.log('✅ Default admin user created: username=admin, password=admin123');
        console.log('⚠️  Please change the default password after first login!');
      }
    }
  );
  
  // Add default time slots for testing
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  const defaultTimes = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];
  const dateStr = tomorrow.toISOString().split('T')[0];
  
  defaultTimes.forEach(time => {
    db.run(
      'INSERT OR IGNORE INTO schedule (date, time, available, booked) VALUES (?, ?, 1, 0)',
      [dateStr, time]
    );
  });
});

// API Routes

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    protocol: req.protocol,
    host: req.get('Host')
  });
});

// Get available time slots for a date
app.get('/api/availability/:date', (req, res) => {
  const { date } = req.params;
  
  console.log('Getting availability for date: ' + date);
  
  db.all(
    'SELECT time FROM schedule WHERE date = ? AND available = 1 AND booked = 0 ORDER BY time',
    [date],
    (err, rows) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }
      
      const timeSlots = rows.map(row => row.time);
      console.log('Found ' + timeSlots.length + ' available slots:', timeSlots);
      
      if (timeSlots.length === 0) {
        const defaultSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];
        console.log('No slots in database, returning default slots');
        res.json(defaultSlots);
      } else {
        res.json(timeSlots);
      }
    }
  );
});

// Create new booking
app.post('/api/bookings', (req, res) => {
  const {
    service, price, duration, date, time,
    clientName, clientEmail, clientPhone, notes,
    paymentMethod
  } = req.body;

  console.log('Creating booking:', { service, date, time, clientName });

  if (!service || !price || !date || !time || !clientName || !clientEmail || !clientPhone) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run(
    'INSERT INTO bookings (service, price, duration, date, time, client_name, client_email, client_phone, notes, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [service, price, duration, date, time, clientName, clientEmail, clientPhone, notes, paymentMethod],
    function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Failed to create booking' });
        return;
      }

      const bookingId = this.lastID;
      console.log('Booking created with ID: ' + bookingId);

      // Mark time slot as booked
      db.run(
        'UPDATE schedule SET booked = 1, booking_id = ? WHERE date = ? AND time = ?',
        [bookingId, date, time],
        (updateErr) => {
          if (updateErr) {
            console.error('Error updating schedule:', updateErr);
          } else {
            console.log('Time slot ' + date + ' ' + time + ' marked as booked');
          }
        }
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
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, decoded) => {
    if (err) {
      console.error('Token verification error:', err);
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.adminId = decoded.id;
    next();
  });
};

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;

  console.log('Admin login attempt: ' + username);

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  db.get(
    'SELECT id, username, password_hash FROM admin_users WHERE username = ?',
    [username],
    async (err, user) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!user) {
        console.log('User not found:', username);
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      try {
        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
          console.log('Invalid password for user:', username);
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
          { id: user.id, username: user.username },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '24h' }
        );

        console.log('Login successful for:', username);
        res.json({ token, username: user.username });
      } catch (hashError) {
        console.error('Password comparison error:', hashError);
        res.status(500).json({ error: 'Authentication error' });
      }
    }
  );
});

// Get all bookings (admin)
app.get('/api/admin/bookings', authenticateAdmin, (req, res) => {
  console.log('Admin requesting all bookings');
  
  db.all('SELECT * FROM bookings ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    console.log('Returning ' + rows.length + ' bookings');
    res.json(rows);
  });
});

// Update booking status (admin)
app.put('/api/admin/bookings/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  console.log('Updating booking ' + id + ' to status: ' + status);

  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  db.run(
    'UPDATE bookings SET status = ? WHERE id = ?',
    [status, id],
    function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Failed to update booking' });
        return;
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      console.log('Booking ' + id + ' updated successfully');
      res.json({ success: true });
    }
  );
});

// Delete booking (admin)
app.delete('/api/admin/bookings/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  
  console.log('Admin deleting booking ' + id);
  
  // First, free up the time slot
  db.get('SELECT date, time FROM bookings WHERE id = ?', [id], (err, booking) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (booking) {
      // Free the time slot
      db.run(
        'UPDATE schedule SET booked = 0, booking_id = NULL WHERE date = ? AND time = ?',
        [booking.date, booking.time],
        (updateErr) => {
          if (updateErr) {
            console.error('Error updating schedule:', updateErr);
          }
        }
      );
    }
    
    // Delete the booking
    db.run('DELETE FROM bookings WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Failed to delete booking' });
        return;
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      console.log('Booking ' + id + ' deleted successfully');
      res.json({ success: true });
    });
  });
});

// Get schedule (admin)
app.get('/api/admin/schedule', authenticateAdmin, (req, res) => {
  console.log('Admin requesting schedule');
  
  db.all('SELECT * FROM schedule ORDER BY date, time', (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    
    // Convert to the format expected by frontend
    const scheduleData = {};
    rows.forEach(row => {
      if (!scheduleData[row.date]) {
        scheduleData[row.date] = {
          available: true,
          timeSlots: []
        };
      }
      scheduleData[row.date].timeSlots.push({
        time: row.time,
        booked: Boolean(row.booked)
      });
    });
    
    console.log('Returning schedule data for ' + Object.keys(scheduleData).length + ' dates');
    res.json(scheduleData);
  });
});

// Update schedule (admin)
app.post('/api/admin/schedule', authenticateAdmin, (req, res) => {
  const scheduleData = req.body;
  
  console.log('Admin updating schedule');

  // Clear existing schedule (but keep booked slots)
  db.run('DELETE FROM schedule WHERE booked = 0', (err) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ error: 'Failed to clear schedule' });
      return;
    }

    // Insert new schedule
    const stmt = db.prepare('INSERT INTO schedule (date, time, available, booked) VALUES (?, ?, ?, ?)');
    
    for (const dateKey in scheduleData) {
      const dayData = scheduleData[dateKey];
      if (dayData.available && dayData.timeSlots) {
        dayData.timeSlots.forEach(slot => {
          stmt.run(dateKey, slot.time, 1, slot.booked ? 1 : 0);
        });
      }
    }
    
    stmt.finalize((finalizeErr) => {
      if (finalizeErr) {
        console.error('Database error:', finalizeErr);
        res.status(500).json({ error: 'Failed to update schedule' });
        return;
      }
      console.log('Schedule updated successfully');
      res.json({ success: true });
    });
  });
});

// Get all services (admin)
app.get('/api/admin/services', authenticateAdmin, (req, res) => {
  console.log('Admin requesting all services');
  
  db.all('SELECT * FROM services ORDER BY display_name', (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    console.log('Returning ' + rows.length + ' services');
    res.json(rows);
  });
});

// Add new service (admin)
app.post('/api/admin/services', authenticateAdmin, (req, res) => {
  const { name, display_name, base_price, duration, description, options } = req.body;
  
  console.log('Admin adding new service:', display_name);
  
  if (!name || !display_name || !base_price || !duration) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  db.run(
    'INSERT INTO services (name, display_name, base_price, duration, description, options, active) VALUES (?, ?, ?, ?, ?, ?, 1)',
    [name, display_name, base_price, duration, description, options],
    function(err) {
      if (err) {
        console.error('Database error:', err);
        if (err.code === 'SQLITE_CONSTRAINT') {
          res.status(400).json({ error: 'Service name already exists' });
        } else {
          res.status(500).json({ error: 'Failed to create service' });
        }
        return;
      }
      
      console.log('Service created with ID: ' + this.lastID);
      res.json({ success: true, serviceId: this.lastID });
    }
  );
});

// Update service (admin)
app.put('/api/admin/services/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { name, display_name, base_price, duration, description, options, active } = req.body;
  
  console.log('Admin updating service ' + id);
  
  // Build dynamic query based on provided fields
  const updateFields = [];
  const values = [];
  
  if (name !== undefined) { updateFields.push('name = ?'); values.push(name); }
  if (display_name !== undefined) { updateFields.push('display_name = ?'); values.push(display_name); }
  if (base_price !== undefined) { updateFields.push('base_price = ?'); values.push(base_price); }
  if (duration !== undefined) { updateFields.push('duration = ?'); values.push(duration); }
  if (description !== undefined) { updateFields.push('description = ?'); values.push(description); }
  if (options !== undefined) { updateFields.push('options = ?'); values.push(options); }
  if (active !== undefined) { updateFields.push('active = ?'); values.push(active ? 1 : 0); }
  
  if (updateFields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }
  
  values.push(id);
  
  db.run(
    'UPDATE services SET ' + updateFields.join(', ') + ' WHERE id = ?',
    values,
    function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Failed to update service' });
        return;
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Service not found' });
      }
      
      console.log('Service ' + id + ' updated successfully');
      res.json({ success: true });
    }
  );
});

// Delete service (admin)
app.delete('/api/admin/services/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  
  console.log('Admin deleting service ' + id);
  
  db.run('DELETE FROM services WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ error: 'Failed to delete service' });
      return;
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }
    
    console.log('Service ' + id + ' deleted successfully');
    res.json({ success: true });
  });
});

// Get schedule templates (admin)
app.get('/api/admin/templates', authenticateAdmin, (req, res) => {
  console.log('Admin requesting schedule templates');
  
  db.all('SELECT * FROM schedule_templates ORDER BY name', (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    console.log('Returning ' + rows.length + ' templates');
    res.json(rows);
  });
});

// Change admin password
app.post('/api/admin/change-password', authenticateAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new passwords are required' });
  }
  
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }
  
  // Get current user
  db.get('SELECT * FROM admin_users WHERE id = ?', [req.adminId], async (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    try {
      const isValid = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isValid) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }
      
      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      
      db.run(
        'UPDATE admin_users SET password_hash = ? WHERE id = ?',
        [newPasswordHash, req.adminId],
        function(err) {
          if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to update password' });
            return;
          }
          
          console.log('Password updated for admin user ' + req.adminId);
          res.json({ success: true });
        }
      );
    } catch (hashError) {
      console.error('Password hashing error:', hashError);
      res.status(500).json({ error: 'Server error' });
    }
  });
});

// Serve admin panel
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Catch all route - serve main app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Graceful shutdown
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

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 Server running on port ' + PORT);
  console.log('📱 Main app: http://localhost:' + PORT);
  console.log('⚙️  Admin panel: http://localhost:' + PORT + '/admin');
  console.log('💡 Health check: http://localhost:' + PORT + '/api/health');
  console.log('');
  console.log('🔐 Default admin login: username=admin, password=admin123');
  console.log('⚠️  Change the default password immediately after first login!');
});

module.exports = app;
