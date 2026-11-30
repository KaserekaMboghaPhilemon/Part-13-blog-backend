const validationErrorNames = new Set([
  'SequelizeValidationError',
  'SequelizeUniqueConstraintError',
])

const validationDatabaseCodes = new Set([
  '22P02',
  '22001',
  '22003',
  '23502',
  '23503',
  '23505',
  '23514',
])

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error)
  }

  const databaseCode =
    (error.original && error.original.code) ||
    (error.parent && error.parent.code)
  const isValidationError =
    validationErrorNames.has(error.name) ||
    validationDatabaseCodes.has(databaseCode)

  if (error.status === 404) {
    return res.status(404).json({ error: error.message })
  }

  if (error.status === 400 || isValidationError) {
    const message = error.status === 400 ? error.message : 'Invalid input data'
    return res.status(400).json({ error: message })
  }

  console.error('Unhandled request error:', error.name || 'Error')
  res.status(500).json({ error: 'Internal server error' })
}

module.exports = {
  errorHandler,
}
