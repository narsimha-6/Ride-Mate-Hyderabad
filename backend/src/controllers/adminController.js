const mongoose = require('mongoose')
const User = require('../models/User')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function listUsers(req, res) {
  const rawPage = req.query.page === undefined ? '1' : req.query.page
  const search = req.query.search === undefined ? '' : req.query.search
  const page = Number(rawPage)
  if (!Number.isInteger(page) || page < 1 || typeof search !== 'string' || search.length > 100) {
    return res.status(400).json({ message: 'Please provide valid user search parameters.' })
  }

  try {
    const filter = search.trim()
      ? {
          $or: ['name', 'email', 'mobile'].map((field) => ({
            [field]: new RegExp(escapeRegex(search.trim()), 'i'),
          })),
        }
      : {}
    const pageSize = 50
    const [users, totalCount] = await Promise.all([
      User.find(filter)
        .select('_id name email mobile role isActive createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      User.countDocuments(filter),
    ])

    return res.json({ users, page, pageSize, totalCount })
  } catch (error) {
    console.error('Unable to load admin users.', error.message)
    return res.status(500).json({ message: 'Unable to load users.' })
  }
}

async function updateUserStatus(req, res) {
  const { id } = req.params
  const { isActive } = req.body || {}
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid user ID.' })
  }
  if (typeof isActive !== 'boolean') {
    return res.status(400).json({ message: 'Choose a valid account status.' })
  }
  if (id === req.authenticatedUser._id.toString()) {
    return res.status(409).json({ message: 'You cannot change your own account status.' })
  }

  try {
    const user = await User.findOneAndUpdate(
      { _id: id, role: 'user' },
      { $set: { isActive } },
      {
        returnDocument: 'after',
        runValidators: true,
        projection: '_id name email mobile role isActive createdAt',
      },
    )
    if (user) return res.json({ user })

    const existing = await User.exists({ _id: id })
    if (!existing) return res.status(404).json({ message: 'User not found.' })

    return res.status(409).json({ message: 'Administrator accounts cannot be changed here.' })
  } catch (error) {
    console.error('Unable to update user status.', error.message)
    return res.status(500).json({ message: 'Unable to update this user.' })
  }
}

module.exports = { listUsers, updateUserStatus }
