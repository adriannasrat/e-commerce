// Makes an existing account an admin: npm run make-admin -- you@example.com
// There is no way to do this over HTTP.
const sequelize = require('./config/database');
const { makeAdmin } = require('./services/userService');

makeAdmin(process.argv[2])
  .then((user) => {
    // Anyone can sign up with any address, so the date helps to check that
    // this is the account you made yourself.
    console.log(`${user.email}, signed up ${user.createdAt.toISOString()}, is now an admin.`);
  })
  .catch((error) => {
    // Driver errors can carry connection details, so only our own are shown.
    console.error(error.status ? error.message : `Failed: ${error.name}`);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
