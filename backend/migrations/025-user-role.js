// What an account may do. Everyone is a customer until made an admin with
// `npm run make-admin`; no request can set a role.
module.exports = {
  up: async ({ context: sequelize }) => {
    await sequelize.query("ALTER TABLE Users ADD COLUMN role VARCHAR(16) NOT NULL DEFAULT 'customer'");
    await sequelize.query("ALTER TABLE Users ADD CONSTRAINT users_role CHECK (role IN ('customer', 'admin'))");
  },
};
