const { Router } = require('express')
const { Blog, User } = require('../models')

const usersRouter = Router()

usersRouter.get('/', async (req, res, next) => {
  try {
    const users = await User.findAll({
      include: {
        model: Blog,
        attributes: { exclude: ['userId'] },
      },
    })
    res.json(users)
  } catch (error) {
    next(error)
  }
})

usersRouter.post('/', async (req, res, next) => {
  try {
    const { name, username } = req.body || {}
    const user = await User.create({ name, username })
    res.status(201).json(user)
  } catch (error) {
    next(error)
  }
})

usersRouter.get('/:id', async (req, res, next) => {
  const readQuery = req.query.read
  if (
    readQuery !== undefined &&
    readQuery !== 'true' &&
    readQuery !== 'false'
  ) {
    return res
      .status(400)
      .json({ error: "read query parameter must be 'true' or 'false'" })
  }

  try {
    const user = await User.findByPk(req.params.id, {
      include: [
        {
          model: Blog,
          attributes: { exclude: ['userId'] },
        },
        {
          model: Blog,
          as: 'readings',
          attributes: ['id', 'url', 'title', 'author', 'likes', 'year'],
          through: {
            attributes: ['id', 'read'],
            ...(readQuery === undefined
              ? {}
              : { where: { read: readQuery === 'true' } }),
          },
        },
      ],
    })
    if (!user) {
      const error = new Error('User not found')
      error.status = 404
      return next(error)
    }
    res.json(user)
  } catch (error) {
    next(error)
  }
})

usersRouter.put('/:username', async (req, res, next) => {
  try {
    const user = await User.findOne({
      where: { username: req.params.username },
    })
    if (!user) {
      const error = new Error('User not found')
      error.status = 404
      return next(error)
    }

    user.name = (req.body || {}).name
    await user.save()
    res.json(user)
  } catch (error) {
    next(error)
  }
})

module.exports = usersRouter
