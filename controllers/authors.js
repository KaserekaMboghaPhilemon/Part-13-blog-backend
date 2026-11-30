const { Router } = require('express')
const { Blog } = require('../models')
const { sequelize } = require('../util/db')

const authorsRouter = Router()

authorsRouter.get('/', async (req, res, next) => {
  try {
    const authors = await Blog.findAll({
      attributes: [
        'author',
        [sequelize.fn('COUNT', sequelize.col('id')), 'articles'],
        [
          sequelize.fn(
            'COALESCE',
            sequelize.fn('SUM', sequelize.col('likes')),
            0
          ),
          'likes',
        ],
      ],
      group: ['author'],
      order: [
        [
          sequelize.fn(
            'COALESCE',
            sequelize.fn('SUM', sequelize.col('likes')),
            0
          ),
          'DESC',
        ],
      ],
      raw: true,
    })

    res.json(
      authors.map((author) => ({
        author: author.author,
        articles: Number(author.articles),
        likes: Number(author.likes || 0),
      }))
    )
  } catch (error) {
    next(error)
  }
})

module.exports = authorsRouter
