const express = require('express')
const { PORT } = require('./util/config')
const { connectToDatabase } = require('./util/db')
const { runMigrations } = require('./models')
const { errorHandler } = require('./util/middleware')
const blogsRouter = require('./controllers/blogs')
const usersRouter = require('./controllers/users')
const loginRouter = require('./controllers/login')
const logoutRouter = require('./controllers/logout')
const authorsRouter = require('./controllers/authors')
const resetRouter = require('./controllers/reset')
const readingListsRouter = require('./controllers/readingLists')

const app = express()

app.use(express.json())
app.get('/', (req, res) => {
  res.status(200).send('OK')
})
app.use('/api/login', loginRouter)
app.use('/api/logout', logoutRouter)
app.use('/api/blogs', blogsRouter)
app.use('/api/users', usersRouter)
app.use('/api/authors', authorsRouter)
app.use('/api/readinglists', readingListsRouter)
app.use('/api/reset', resetRouter)
app.use(errorHandler)

const start = async () => {
  await connectToDatabase()
  await runMigrations()
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
}

start().catch((error) => {
  console.error('Failed to start server:', error.message)
  process.exitCode = 1
})
