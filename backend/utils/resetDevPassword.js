require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const NEW_PASSWORD = 'MindGuard@Dev2026';
const USERNAME = 'mindguard_dev_2026';

async function reset() {
  await mongoose.connect(process.env.MONGODB_URI);
  const hash = await bcrypt.hash(NEW_PASSWORD, 12);
  const user = await User.findOneAndUpdate(
    { $or: [{ role: 'developer' }, { displayName: USERNAME }] },
    { password: hash, role: 'developer', displayName: USERNAME },
    { new: true }
  );
  if (user) {
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  DEVELOPER LOGIN CREDENTIALS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Username : mindguard_dev_2026');
    console.log('  Password : MindGuard@Dev2026');
    console.log('  Role     : developer');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Login    : http://localhost:3000/login');
    console.log('  Dev page : http://localhost:3000/developer');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  } else {
    console.log('No developer user found. Run: npm run seed:developer');
  }
  process.exit(0);
}
reset().catch(e => { console.error(e.message); process.exit(1); });
