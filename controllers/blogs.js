const { Router } = require('express')
const { Op } = require('sequelize')
const { Blog, User } = require('../models')
const { tokenExtractor } = require('../util/middleware')

const blogsRouter = Router()

const blogFinder = async (req, res, next) => {
  const id = Number(req.params.id)
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
    const error = new Error('Invalid blog id')
    error.status = 400
    return next(error)
  }

  try {
    req.blog = await Blog.findByPk(id)
    if (!req.blog) {
      const error = new Error('Blog not found')
      error.status = 404
      return next(error)
    }
    next()
  } catch (error) {
    next(error)
  }
}

blogsRouter.get('/', async (req, res, next) => {
  try {
    const search = req.query.search
    const where =
      typeof search === 'string' && search.length > 0
        ? {
            [Op.or]: [
              { title: { [Op.iLike]: `%${search}%` } },
              { author: { [Op.iLike]: `%${search}%` } },
            ],
          }
        : undefined
    const blogs = await Blog.findAll({
      ...(where ? { where } : {}),
      order: [['likes', 'DESC']],
      include: {
        model: User,
        attributes: ['id', 'username', 'name'],
      },
    })
    res.json(blogs)
  } catch (error) {
    next(error)
  }
})

blogsRouter.post('/', tokenExtractor, async (req, res, next) => {
  try {
    const blog = await Blog.create({
      ...req.body,
      userId: req.decodedToken.id,
    })
    res.status(201).json(blog)
  } catch (error) {
    next(error)
  }
})

blogsRouter.put('/:id', blogFinder, async (req, res, next) => {
  try {
    req.blog.likes = req.body.likes
    await req.blog.save()
    res.json(req.blog)
  } catch (error) {
    next(error)
  }
})

blogsRouter.delete('/:id', tokenExtractor, blogFinder, async (req, res, next) => {
  if (req.blog.userId !== req.decodedToken.id) {
    return res
      .status(403)
      .json({ error: 'only the creator can delete this blog' })
  }

  try {
    await req.blog.destroy()
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

module.exports = blogsRouter
