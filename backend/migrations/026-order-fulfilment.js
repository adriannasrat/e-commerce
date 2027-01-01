// What happens to an order after it is paid. The status still only tells
// whether the money is in; when it was sent and when it arrived are kept
// beside it. An order can also be set aside for a closer look.
module.exports = {
  up: async ({ context: sequelize }) => {
    await sequelize.query('ALTER TABLE Orders ADD COLUMN shipped_at DATETIME NULL');
    await sequelize.query('ALTER TABLE Orders ADD COLUMN delivered_at DATETIME NULL');
    await sequelize.query('ALTER TABLE Orders ADD COLUMN needs_review BOOLEAN NOT NULL DEFAULT FALSE');
    await sequelize.query("ALTER TABLE Orders ADD CONSTRAINT orders_shipped_paid CHECK (shipped_at IS NULL OR status = 'paid')");
    await sequelize.query('ALTER TABLE Orders ADD CONSTRAINT orders_delivered_shipped CHECK (delivered_at IS NULL OR shipped_at IS NOT NULL)');
    // The admin lists orders by when they were placed.
    await sequelize.query('CREATE INDEX orders_placed ON Orders (createdAt)');
  },
};
