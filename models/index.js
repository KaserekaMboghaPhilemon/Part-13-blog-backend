const path = require('path')
const { Umzug, SequelizeStorage } = require('umzug')
const Blog = require('./blog')
const User = require('./user')
const { sequelize } = require('../util/db')

User.hasMany(Blog)
Blog.belongsTo(User)

const umzug = new Umzug({
  migrations: {
    glob: ['migrations/*.js', { cwd: path.resolve(__dirname, '..') }],
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
})

module.exports = {
  Blog,
  User,
  runMigrations: () => umzug.up(),
}
