const { Sequelize } = require('sequelize')
const { DATABASE_URL } = require('./config')

const sequelize = new Sequelize(DATABASE_URL, {
  dialect: 'postgres',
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
