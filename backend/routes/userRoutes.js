const express = require('express');
const { endSession, startSession } = require('../auth/session');
const { wrap } = require('../http');
const { authenticate, createUser, toPublicUser } = require('../services/userService');
const { removeDemoUser } = require('../services/demoService');

const router = express.Router();

router.post('/signup', wrap(async (req, res) => {
  const user = await createUser(req.body);
  await startSession(res, user.id);
  res.status(201).json(toPublicUser(user));
}));

router.post('/signin', wrap(async (req, res) => {
  const user = await authenticate(req.body, req.ip);
  await startSession(res, user.id);
  res.json(toPublicUser(user));
}));

router.post('/signout', wrap(async (req, res) => {
  if (req.user) await removeDemoUser(req.user);
  await endSession(req, res);
  res.status(204).end();
}));

// Who is signed in, or null for a guest. Asked on every page, so a guest gets
// an answer rather than an error.
router.get('/me', (req, res) => {
  res.json(req.user ? toPublicUser(req.user) : null);
});

module.exports = router;
