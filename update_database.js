const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.sqlite');

console.log('Updating database schema...');

db.serialize(() => {
  // Create services table
  db.run(`CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    base_price INTEGER NOT NULL,
    duration INTEGER NOT NULL,
    description TEXT,
    active BOOLEAN DEFAULT 1,
    options TEXT, -- JSON string for service options
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Insert default services
  const defaultServices = [
    {
      name: 'car-detailing',
      display_name: 'Car Detailing',
      base_price: 20,
      duration: 60,
      description: 'Professional car detailing service',
      options: JSON.stringify({
        types: [
          { name: 'interior', display: 'Interior Only', price: 15, duration: 30 },
          { name: 'exterior-car', display: 'Exterior Car', price: 20, duration: 60 },
          { name: 'exterior-suv', display: 'Exterior SUV', price: 25, duration: 60 },
          { name: 'exterior-truck', display: 'Exterior Truck', price: 30, duration: 60 },
          { name: 'complete', display: 'Complete Detailing', price: 50, duration: 120 }
        ]
      })
    },
    {
      name: 'lawn-mowing',
      display_name: 'Lawn Mowing',
      base_price: 27,
      duration: 45,
      description: 'Professional lawn mowing service',
      options: JSON.stringify({
        sizes: [
          { name: 'small', display: 'Small Yard', price: 20, duration: 30 },
          { name: 'medium', display: 'Medium Yard', price: 27, duration: 45 },
          { name: 'large', display: 'Large Yard', price: 35, duration: 60 }
        ]
      })
    },
    {
      name: 'boat-washing',
      display_name: 'Boat Washing',
      base_price: 45,
      duration: 90,
      description: 'Professional boat cleaning service',
      options: JSON.stringify({
        sizes: [
          { name: 'small', display: 'Small Boat (< 20ft)', price: 35, duration: 60 },
          { name: 'medium', display: 'Medium Boat (20-30ft)', price: 45, duration: 90 },
          { name: 'large', display: 'Large Boat (> 30ft)', price: 65, duration: 120 }
        ]
      })
    },
    {
      name: 'dog-walking',
      display_name: 'Dog Walking',
      base_price: 15,
      duration: 15,
      description: '15-minute dog walking service',
      options: JSON.stringify({
        frequencies: [
          { name: '1-day', display: '1 Day per Week', price: 5 },
          { name: '2-days', display: '2 Days per Week', price: 10 },
          { name: '3-days', display: '3 Days per Week', price: 15 },
          { name: '4-days', display: '4 Days per Week', price: 20 },
          { name: '5-days', display: '5 Days per Week', price: 25 },
          { name: '6-days', display: '6 Days per Week', price: 35 },
          { name: '7-days', display: '7 Days per Week', price: 45 }
        ]
      })
    }
  ];

  const serviceStmt = db.prepare(`INSERT OR IGNORE INTO services 
    (name, display_name, base_price, duration, description, options) 
    VALUES (?, ?, ?, ?, ?, ?)`);

  defaultServices.forEach(service => {
    serviceStmt.run(
      service.name,
      service.display_name,
      service.base_price,
      service.duration,
      service.description,
      service.options
    );
  });

  serviceStmt.finalize();

  // Create schedule_templates table for quick schedule setup
  db.run(`CREATE TABLE IF NOT EXISTS schedule_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    template_data TEXT, -- JSON string
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Insert default schedule templates
  const templates = [
    {
      name: 'weekday_business',
      description: 'Standard weekday business hours',
      template_data: JSON.stringify({
        days: [1, 2, 3, 4, 5], // Monday-Friday
        times: ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00']
      })
    },
    {
      name: 'weekend_only',
      description: 'Weekend availability only',
      template_data: JSON.stringify({
        days: [6, 0], // Saturday-Sunday
        times: ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00']
      })
    },
    {
      name: 'full_week',
      description: 'Full week availability',
      template_data: JSON.stringify({
        days: [0, 1, 2, 3, 4, 5, 6], // All days
        times: ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00']
      })
    }
  ];

  const templateStmt = db.prepare(`INSERT OR IGNORE INTO schedule_templates 
    (name, description, template_data) VALUES (?, ?, ?)`);

  templates.forEach(template => {
    templateStmt.run(template.name, template.description, template.template_data);
  });

  templateStmt.finalize();

  console.log('✅ Database schema updated successfully!');
  
  db.close();
});
