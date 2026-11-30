const { Router } = require('express')
const { Blog } = require('../models')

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
    const blogs = await Blog.findAll()
    res.json(blogs)
  } catch (error) {
    next(error)
  }
})

blogsRouter.post('/', async (req, res, next) => {
  try {
    const blog = await Blog.create(req.body)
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

blogsRouter.delete('/:id', blogFinder, async (req, res, next) => {
  try {
    await req.blog.destroy()
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

module.exports = blogsRouter
