import bcrypt from 'bcrypt';

// Replace this with the plain text password you want to hash
const plainPassword = 'Nihal@3122';

bcrypt.hash(plainPassword, 12)
  .then((hash) => {
    console.log(`🔐 Hashed Password for "${plainPassword}":\n${hash}`);
  })
  .catch((err) => {
    console.error('❌ Error generating hash:', err);
  });