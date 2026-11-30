// Ratings and the single image URL date from the original shop. The storefront
// shows neither: products' pictures are rows in ProductMedia, and no page asks
// for or shows a rating. Both are removed with the code that served them.
module.exports = {
  up: async ({ context: sequelize }) => {
    await sequelize.query('DROP TABLE Ratings');
    await sequelize.query('ALTER TABLE Products DROP COLUMN imageUrl');
  },
};
