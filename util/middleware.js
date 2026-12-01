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

const getValidationMessages = (error) => {
  const messages = (Array.isArray(error.errors) ? error.errors : [])
    .map((item) => {
      if (item.path === 'username' && item.validatorKey === 'isEmail') {
        return 'username must be a valid email address'
      }
      return item.message
    })
    .filter(Boolean)

  return messages.length > 0 ? messages : ['Invalid input data']
}

const getDatabaseValidationMessage = (code) => {
  const messages = {
    '22P02': 'Invalid input value',
    '22001': 'Value is too long',
    '22003': 'Numeric value is out of range',
    '23502': 'A required value is missing',
    '23503': 'A referenced record does not exist',
    '23505': 'A value must be unique',
    '23514': 'A value violates a database constraint',
  }

  return messages[code] || 'Invalid input data'
}

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error)
  }

  const databaseCode =
    (error.original && error.original.code) ||
    (error.parent && error.parent.code)
  const isDatabaseValidationError =
    error.name === 'SequelizeDatabaseError' &&
    validationDatabaseCodes.has(databaseCode)
  const isValidationError =
    validationErrorNames.has(error.name) || isDatabaseValidationError

  if (error.status === 404) {
    return res.status(404).json({ error: error.message })
  }

  if (error.status === 400 || isValidationError) {
    if (isValidationError) {
      if (isDatabaseValidationError) {
        return res
          .status(400)
          .json({ error: [getDatabaseValidationMessage(databaseCode)] })
      }
      return res.status(400).json({ error: getValidationMessages(error) })
    }
    return res.status(400).json({ error: error.message })
  }

  console.error('Unhandled request error:', error.name || 'Error')
  res.status(500).json({ error: 'Internal server error' })
}

module.exports = {
  errorHandler,
}
