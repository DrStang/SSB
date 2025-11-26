#!/bin/bash

# Backup script for appointment booking system
BACKUP_DIR="/var/backups/appointment-booking"
DATE=$(date +%Y%m%d_%H%M%S)

echo "📁 Creating backup for $DATE..."

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
echo "💾 Backing up database..."
if [ -f "database.sqlite" ]; then
    cp database.sqlite "$BACKUP_DIR/database_$DATE.sqlite"
fi

# Backup configuration
echo "⚙️ Backing up configuration..."
if [ -f ".env" ]; then
    cp .env "$BACKUP_DIR/config_$DATE.env"
fi

# Create compressed backup
echo "🗜️ Creating compressed backup..."
tar -czf "$BACKUP_DIR/full_backup_$DATE.tar.gz" \
    --exclude=node_modules \
    --exclude=logs \
    --exclude=.git \
    .

# Remove backups older than 30 days
echo "🧹 Cleaning old backups..."
find $BACKUP_DIR -type f -mtime +30 -delete

echo "✅ Backup complete: $BACKUP_DIR"
