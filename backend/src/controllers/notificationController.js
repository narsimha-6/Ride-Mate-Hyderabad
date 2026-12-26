const mongoose = require('mongoose')
const Notification = require('../models/Notification')

async function getMyNotifications(req, res) {
  try {
    const filter = { user: req.session.userId }
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ ...filter, readAt: null }),
    ])

    return res.json({ notifications, unreadCount })
  } catch (error) {
    console.error('Unable to load notifications.', error.message)
    return res.status(500).json({ message: 'Unable to load notifications.' })
  }
}

async function markNotificationRead(req, res) {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid notification ID.' })
  }

  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: req.session.userId, readAt: null },
      { $set: { readAt: new Date() } },
      { returnDocument: 'after' },
    )
    if (notification) return res.json({ notification })

    const existing = await Notification.findOne({ _id: id, user: req.session.userId })
    if (!existing) return res.status(404).json({ message: 'Notification not found.' })

    return res.json({ notification: existing })
  } catch (error) {
    console.error('Unable to update notification.', error.message)
    return res.status(500).json({ message: 'Unable to update notification.' })
  }
}

async function markAllNotificationsRead(req, res) {
  try {
    const result = await Notification.updateMany(
      { user: req.session.userId, readAt: null },
      { $set: { readAt: new Date() } },
    )
    return res.json({ modifiedCount: result.modifiedCount })
  } catch (error) {
    console.error('Unable to update notifications.', error.message)
    return res.status(500).json({ message: 'Unable to update notifications.' })
  }
}

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
}
