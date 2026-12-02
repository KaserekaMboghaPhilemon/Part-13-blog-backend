const { Sequelize } = require('sequelize')
const { DATABASE_URL } = require('./config')

const databaseUrl =
  process.env.TESTING === 'true'
    ? process.env.TEST_DATABASE_URL === undefined
      ? DATABASE_URL
      : process.env.TEST_DATABASE_URL
    : DATABASE_URL

const sequelize = new Sequelize(databaseUrl, {
  dialect: 'postgres',
  logging: process.env.TESTING === 'true' ? false : console.log,
  dialectOptions: {
    ssl: false,
  },
})

const connectToDatabase = async () => {
  try {
    await sequelize.authenticate()
    console.log('Database connection established')
  } catch (error) {
    const message = error.message.replace(
      /((?:postgres|postgresql):\/\/)[^@\s]+@/gi,
      '$1[redacted]@'
    )
    console.error('Unable to connect to the database:', message)
    process.exit(1)
  }
}

module.exports = {
  connectToDatabase,
  sequelize,
}
