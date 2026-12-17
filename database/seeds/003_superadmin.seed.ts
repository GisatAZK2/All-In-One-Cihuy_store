import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { wasInserted, type SeederModule } from './types';

/**
 * Provisions a superadmin ONLY when SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD
 * are explicitly provided in environment variables (never uses hardcoded credentials).
 */
export const superadminSeeder: SeederModule = {
  name: '003_superadmin',
  async run({ pool, knex, supabase, env }) {
    if (!env.seedAdminEmail || !env.seedAdminPassword) {
      console.log(
        '[seed] Skipping 003_superadmin: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env to provision an initial admin.'
      );
      return { inserted: 0, skipped: 1 };
    }

    if (env.seedAdminPassword.length < 10) {
      throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters long.');
    }

    const passwordHash = await bcrypt.hash(env.seedAdminPassword, 12);
    const adminRow = {
      id: uuidv4(),
      username: env.seedAdminUsername || 'superadmin',
      email: env.seedAdminEmail.toLowerCase(),
      password: passwordHash,
      role: 'superadmin',
    };

    if (knex) {
      const result = await knex('superadmin').insert(adminRow).onConflict('email').ignore();
      return wasInserted(result) ? { inserted: 1, skipped: 0 } : { inserted: 0, skipped: 1 };
    }

    if (pool) {
      const res = await pool.query(
        `INSERT INTO superadmin (id, username, email, password, role)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO NOTHING`,
        [adminRow.id, adminRow.username, adminRow.email, adminRow.password, adminRow.role]
      );
      return (res.rowCount || 0) > 0 ? { inserted: 1, skipped: 0 } : { inserted: 0, skipped: 1 };
    }

    if (supabase) {
      const { data: existing, error: fetchError } = await supabase
        .from('superadmin')
        .select('id')
        .eq('email', adminRow.email)
        .maybeSingle();
      if (fetchError) throw new Error(fetchError.message);

      if (existing) {
        return { inserted: 0, skipped: 1 };
      }

      const { error: insertError } = await supabase.from('superadmin').insert(adminRow);
      if (insertError) throw new Error(insertError.message);
      return { inserted: 1, skipped: 0 };
    }

    throw new Error('No database connection available.');
  },
};

