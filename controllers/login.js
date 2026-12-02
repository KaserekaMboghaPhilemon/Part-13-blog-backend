const { Router } = require('express')
const jwt = require('jsonwebtoken')
const { Session, User } = require('../models')
const { SECRET } = require('../util/config')

const loginRouter = Router()

loginRouter.post('/', async (req, res, next) => {
  try {
    const { username, password } = req.body || {}
    const user = await User.findOne({ where: { username } })
    const passwordCorrect = password === 'secret'

    if (!user || !passwordCorrect) {
      return res.status(401).json({ error: 'invalid username or password' })
    }

    if (user.disabled) {
      return res.status(401).json({ error: 'account disabled' })
    }

    const token = jwt.sign(
      { username: user.username, id: user.id },
      SECRET
    )
    await Session.create({ token, userId: user.id })
    res.status(200).json({ token, username: user.username, name: user.name })
  } catch (error) {
    next(error)
  }
})

module.exports = loginRouter
