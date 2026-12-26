function requireAdmin(req, res, next) {
  if (!req.authenticatedUser || req.authenticatedUser.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator access is required.' })
  }

  return next()
}

module.exports = requireAdmin
