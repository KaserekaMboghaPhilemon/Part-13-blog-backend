const { Router } = require('express')
const { Blog, ReadingList, Session, User } = require('../models')
const { sequelize } = require('../util/db')

const resetRouter = Router()

resetRouter.post('/', async (req, res, next) => {
  try {
    await sequelize.transaction(async (transaction) => {
      await Blog.destroy({ where: {}, transaction })
      await ReadingList.destroy({ where: {}, transaction })
      await Session.destroy({ where: {}, transaction })
      await User.destroy({ where: {}, transaction })
    })
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

module.exports = resetRouter
