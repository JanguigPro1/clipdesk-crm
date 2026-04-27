import bcrypt from 'bcryptjs';
import { query } from './index.js';

async function seed() {
  console.log('🌱 Seeding database...');

  try {
    // Create default admin user
    const adminPassword = await bcrypt.hash('admin123', 10);
    
    await query(
      `INSERT INTO users (name, email, password_hash, role, avatar_color)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      ['Admin User', 'admin@clipdesk.io', adminPassword, 'admin', 'from-blue-500 to-indigo-600']
    );

    // Create default manager user
    const managerPassword = await bcrypt.hash('manager123', 10);
    
    await query(
      `INSERT INTO users (name, email, password_hash, role, avatar_color)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      ['Manager User', 'manager@clipdesk.io', managerPassword, 'manager', 'from-emerald-500 to-teal-600']
    );

    // Create default editor users
    const editors = [
      { name: 'Youssef', email: 'youssef@clipdesk.io', dayOff: 'friday', workingHours: '9:00 AM → 7:00 PM', color: 'from-fuchsia-500 to-pink-600' },
      { name: 'Othman', email: 'othman@clipdesk.io', dayOff: 'saturday', workingHours: '9:00 AM → 7:00 PM', color: 'from-amber-500 to-orange-600' },
      { name: 'Saad', email: 'saad@clipdesk.io', dayOff: 'saturday', workingHours: '9:00 AM → 7:00 PM', color: 'from-violet-500 to-purple-600' },
      { name: 'Mohamed', email: 'mohamed@clipdesk.io', dayOff: 'sunday', workingHours: '9:00 AM → 7:00 PM', color: 'from-cyan-500 to-sky-600' },
      { name: 'Adam', email: 'adam@clipdesk.io', dayOff: 'sunday', workingHours: '9:00 AM → 7:00 PM', color: 'from-rose-500 to-red-600' },
    ];

    const editorPassword = await bcrypt.hash('editor123', 10);

    for (const editor of editors) {
      await query(
        `INSERT INTO users (name, email, password_hash, role, avatar_color, day_off, working_hours)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO NOTHING`,
        [editor.name, editor.email, editorPassword, 'editor', editor.color, editor.dayOff, editor.workingHours]
      );
    }

    // Create manager users with afternoon off
    const managers = [
      { name: 'Saad', email: 'saad.manager@clipdesk.io', dayOff: 'friday', workingHours: '9:00 AM → 1:00 PM', color: 'from-blue-500 to-indigo-600' },
      { name: 'Bilal', email: 'bilal@clipdesk.io', dayOff: 'saturday', workingHours: '9:00 AM → 1:00 PM', color: 'from-emerald-500 to-teal-600' },
      { name: 'Badr', email: 'badr@clipdesk.io', dayOff: 'sunday', workingHours: '9:00 AM → 1:00 PM', color: 'from-fuchsia-500 to-pink-600' },
    ];

    for (const manager of managers) {
      await query(
        `INSERT INTO users (name, email, password_hash, role, avatar_color, day_off, working_hours)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO NOTHING`,
        [manager.name, manager.email, managerPassword, 'manager', manager.color, manager.dayOff, manager.workingHours]
      );
    }

    console.log('✅ Default users created:');
    console.log('  - Admin: admin@clipdesk.io / admin123');
    console.log('  - Manager: manager@clipdesk.io / manager123');
    console.log('  - Editors: youssef@clipdesk.io, othman@clipdesk.io, saad@clipdesk.io, mohamed@clipdesk.io, adam@clipdesk.io / editor123');
    console.log('  - Managers: saad.manager@clipdesk.io, bilal@clipdesk.io, badr@clipdesk.io / manager123');

    console.log('🎉 Seeding completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();
