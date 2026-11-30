const Blog = require('./blog')
const { sequelize } = require('../util/db')

const syncModels = async () => {
  await sequelize.sync()
}

module.exports = {
  Blog,
  syncModels,
}
