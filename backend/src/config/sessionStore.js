const { MongoStore } = require('connect-mongo')
const mongoose = require('mongoose')
const { sessionTtlSeconds } = require('./session')

function createSessionStore(connection = mongoose.connection) {
  if (connection.readyState !== 1 || !connection.db) {
    throw new Error('MongoDB must be connected before creating the session store.')
  }

  return MongoStore.create({
    client: connection.getClient(),
    dbName: connection.db.databaseName,
    collectionName: 'sessions',
    ttl: sessionTtlSeconds,
    autoRemove: 'native',
  })
}

module.exports = createSessionStore
