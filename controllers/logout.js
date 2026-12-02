const { Router } = require('express')
const { Session } = require('../models')
const { tokenExtractor } = require('../util/middleware')

const logoutRouter = Router()

logoutRouter.delete('/', tokenExtractor, async (req, res, next) => {
  try {
    await Session.destroy({
      where: {
        token: req.token,
        userId: req.decodedToken.id,
      },
    })
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

module.exports = logoutRouter