const cron = require('node-cron');
const UserModel = require('../models/UserModel');
const { isDatabaseConfigured } = require('../database/provider');
const { removeFiles } = require('../services/storageService');

async function runUnverifiedCleanup() {
  if (!isDatabaseConfigured()) return 0;

  const expiredUsers = await UserModel.findExpiredUnverified(new Date().toISOString());
  if (!expiredUsers?.length) return 0;

  let cleaned = 0;
  for (const user of expiredUsers) {
    const { email } = user;
    try {
      await UserModel.cleanupUnverifiedByEmail(email);

      const storeBucketPath = `store-photos/${email.replace(/[@.]/g, '_')}`;
      await removeFiles({ bucket: 'store-photos', paths: [storeBucketPath] });

      if (user.avatar) {
        await removeFiles({ bucket: 'avatars', paths: [user.avatar] });
      }

      cleaned += 1;
      console.log(`✅ Successfully deleted unverified account: ${email}`);
    } catch (err) {
      console.error(`❌ Error processing cleanup for ${email}:`, err.message);
    }
  }
  return cleaned;
}

let scheduled = false;

function startDeleteUnverifiedCron() {
  if (scheduled) return;
  scheduled = true;
  cron.schedule('* * * * *', async () => {
    try {
      await runUnverifiedCleanup();
    } catch (err) {
      console.error('Error in OTP cleanup job:', err.message);
    }
  });
}

module.exports = { startDeleteUnverifiedCron, runUnverifiedCleanup };
