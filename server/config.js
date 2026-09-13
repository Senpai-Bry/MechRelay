// Central place for server-wide config/secrets.
// Fails loudly at startup if something required is missing, rather than
// silently falling back to a weak default (which is what was happening before).
if (!process.env.JWT_SECRET) {
  throw new Error(
    'JWT_SECRET is not set. Add it to server/.env before starting the server.'
  );
}

module.exports = {
  JWT_SECRET: process.env.JWT_SECRET,
};
