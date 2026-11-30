require('dotenv').config()

const { DATABASE_URL } = process.env
const PORT = process.env.PORT || 3001

module.exports = {
  DATABASE_URL,
  PORT,
}
