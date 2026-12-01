const { Router } = require('express')
const { Blog, ReadingList, User } = require('../models')
const { tokenExtractor } = require('../util/middleware')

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

readingListsRouter.put('/:id', tokenExtractor, async (req, res, next) => {
  const id = Number(req.params.id)
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
    return res.status(400).json({ error: 'invalid reading list id' })
  }

  if (!req.body || typeof req.body.read !== 'boolean') {
    return res.status(400).json({ error: 'read must be a boolean' })
  }

  try {
    const record = await ReadingList.findByPk(id)
    if (!record) {
      return res
        .status(404)
        .json({ error: 'reading list item not found' })
    }

    if (record.userId !== req.decodedToken.id) {
      return res.status(401).json({
        error: 'not authorized to update this reading list item',
      })
    }

    record.read = req.body.read
    await record.save()
    res.status(200).json(record)
  } catch (error) {
    next(error)
  }
})

module.exports = readingListsRouter
