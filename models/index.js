const path = require('path')
const { Umzug, SequelizeStorage } = require('umzug')
const Blog = require('./blog')
const User = require('./user')
const ReadingList = require('./readingList')
const { sequelize } = require('../util/db')

User.hasMany(Blog)
Blog.belongsTo(User)
User.belongsToMany(Blog, {
  through: ReadingList,
  as: 'readings',
  foreignKey: 'userId',
  otherKey: 'blogId',
})
Blog.belongsToMany(User, {
  through: ReadingList,
  as: 'user_readings',
  foreignKey: 'blogId',
  otherKey: 'userId',
})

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
  ReadingList,
  runMigrations: () => umzug.up(),
}
