const { Router } = require('express')
const { Blog, ReadingList, User } = require('../models')

const readingListsRouter = Router()

readingListsRouter.post('/', async (req, res, next) => {
  const { blogId, userId } = req.body || {}

  if (!Number.isSafeInteger(blogId) || blogId <= 0) {
    return res.status(400).json({ error: 'blogId must be a positive integer' })
  }

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(400).json({ error: 'userId must be a positive integer' })
  }

  try {
    const user = await User.findByPk(userId)
    if (!user) {
      return res.status(404).json({ error: `User ${userId} not found` })
    }

    const blog = await Blog.findByPk(blogId)
    if (!blog) {
      return res.status(404).json({ error: `Blog ${blogId} not found` })
    }

    const readingList = await ReadingList.create({
      blogId,
      userId,
      read: false,
    })
    res.status(201).json(readingList)
  } catch (error) {
    next(error)
  }
})

module.exports = readingListsRouter
