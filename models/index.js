const Blog = require('./blog')
const User = require('./user')

const syncModels = async () => {
  await Blog.sync({ alter: true })
  await User.sync({ alter: true })
}

module.exports = {
  Blog,
  User,
  syncModels,
}
