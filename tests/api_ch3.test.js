const assert = require('node:assert/strict')
const { after, beforeEach, test } = require('node:test')
const { ReadingList, Session, User } = require('../models')
const { sequelize } = require('../util/db')

const baseUrl = process.env.TEST_API_URL || 'http://127.0.0.1:3001'

const request = (path, options = {}) =>
  fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

const sendJson = (method, body) =>
  request('/api/reset', {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const resetDatabase = async () => {
  const response = await sendJson('POST')
  assert.equal(response.status, 204)
}

const createUser = async (name = 'Checkup User') => {
  const response = await request('/api/users', {
    method: 'POST',
    body: JSON.stringify({
      name,
      username: `${name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}@example.test`,
      password: 'secret',
    }),
  })
  assert.equal(response.status, 201)
  return response.json()
}

const login = async (username) => {
  const response = await request('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username, password: 'secret' }),
  })
  return { response, body: await response.json() }
}

const createBlog = async (token, values = {}) => {
  const response = await request('/api/blogs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      author: 'Checkup Author',
      title: 'Checkup blog',
      url: 'https://example.test/checkup',
      ...values,
    }),
  })
  return { response, body: await response.json() }
}

const createReadingList = async (blogId, userId) => {
  const response = await request('/api/readinglists', {
    method: 'POST',
    body: JSON.stringify({ blogId, userId }),
  })
  return { response, body: await response.json() }
}

const updateReadingList = async (id, read, token) => {
  const response = await request(`/api/readinglists/${id}`, {
    method: 'PUT',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ read }),
  })
  return { response, body: await response.json() }
}

beforeEach(resetDatabase)
after(async () => {
  try {
    await resetDatabase()
  } finally {
    await sequelize.close()
  }
})

test('root endpoint responds with HTTP 200', async () => {
  const response = await request('/')
  assert.equal(response.status, 200)
  assert.equal(await response.text(), 'OK')
})

test('blogs endpoint returns an array', async () => {
  const response = await request('/api/blogs')
  assert.equal(response.status, 200)
  assert.ok(Array.isArray(await response.json()))
})

test('users can log in and invalid credentials are rejected', async () => {
  const user = await createUser()
  const validLogin = await login(user.username)
  assert.equal(validLogin.response.status, 200)
  assert.equal(typeof validLogin.body.token, 'string')
  assert.equal(validLogin.body.username, user.username)
  const session = await Session.findOne({
    where: { token: validLogin.body.token, userId: user.id },
  })
  assert.ok(session)

  const invalidLogin = await request('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username: user.username, password: 'invalid' }),
  })
  assert.equal(invalidLogin.status, 401)
})

test('blog creation requires a token and associates its user', async () => {
  const user = await createUser()
  const unauthenticated = await request('/api/blogs', {
    method: 'POST',
    body: JSON.stringify({ title: 'No token', url: 'https://example.test/no-token' }),
  })
  assert.equal(unauthenticated.status, 401)

  const { body: loginBody } = await login(user.username)
  const created = await createBlog(loginBody.token)
  assert.equal(created.response.status, 201)
  assert.equal(created.body.userId, user.id)
})

test('logout removes the session and invalidates the token', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  const { token } = loginBody
  const session = await Session.findOne({ where: { token } })
  assert.ok(session)

  const protectedBlog = await createBlog(token)
  assert.equal(protectedBlog.response.status, 201)

  const logout = await request('/api/logout', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  assert.equal(logout.status, 204)
  assert.equal(await Session.findOne({ where: { token } }), null)

  const rejected = await createBlog(token)
  assert.equal(rejected.response.status, 401)
  assert.equal(rejected.body.error, 'session invalid or user disabled')
})

test('disabled users cannot log in or use existing tokens', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)

  await User.update({ disabled: true }, { where: { id: user.id } })

  const protectedBlog = await createBlog(loginBody.token)
  assert.equal(protectedBlog.response.status, 401)
  assert.equal(
    protectedBlog.body.error,
    'session invalid or user disabled'
  )

  const newLogin = await login(user.username)
  assert.equal(newLogin.response.status, 401)
  assert.equal(newLogin.body.error, 'account disabled')
})

test('blog years are validated and timestamps are returned', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  const currentYear = new Date().getFullYear()
  const valid = await createBlog(loginBody.token, { year: currentYear })

  assert.equal(valid.response.status, 201)
  assert.equal(valid.body.year, currentYear)
  assert.ok(valid.body.createdAt)
  assert.ok(valid.body.updatedAt)

  const invalidYears = [1990, currentYear + 1, 2020.5, 'not-a-year']
  for (const year of invalidYears) {
    const invalid = await createBlog(loginBody.token, { year })
    assert.equal(invalid.response.status, 400)
    assert.ok(
      invalid.body.error.some((message) =>
        message.includes('year must be an integer between 1991 and')
      )
    )
  }
})

test('blog likes update is persisted and searchable', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  const { body: blog } = await createBlog(loginBody.token, {
    title: 'Case-insensitive Search Check',
    likes: 0,
  })

  const update = await request(`/api/blogs/${blog.id}`, {
    method: 'PUT',
    body: JSON.stringify({ likes: 4 }),
  })
  assert.equal(update.status, 200)
  assert.equal((await update.json()).likes, 4)

  const search = await request('/api/blogs?search=search%20check')
  assert.equal(search.status, 200)
  const found = await search.json()
  assert.equal(found.length, 1)
  assert.equal(found[0].likes, 4)
})

test('user listing includes owned blogs', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  await createBlog(loginBody.token)

  const response = await request('/api/users')
  assert.equal(response.status, 200)
  const users = await response.json()
  assert.equal(users.length, 1)
  assert.equal(users[0].blogs.length, 1)
})

test('reading list creation validates references and defaults read to false', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  const { body: blog } = await createBlog(loginBody.token)

  const created = await createReadingList(blog.id, user.id)
  assert.equal(created.response.status, 201)
  assert.equal(created.body.blogId, blog.id)
  assert.equal(created.body.userId, user.id)
  assert.equal(created.body.read, false)

  const invalidCases = [
    { body: {}, status: 400 },
    { body: { blogId: blog.id, userId: 0 }, status: 400 },
    { body: { blogId: '1', userId: user.id }, status: 400 },
    { body: { blogId: blog.id, userId: 999999 }, status: 404 },
    { body: { blogId: 999999, userId: user.id }, status: 404 },
  ]

  for (const { body, status } of invalidCases) {
    const response = await request('/api/readinglists', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    assert.equal(response.status, status)
    assert.ok((await response.json()).error)
  }
})

test('user detail includes reading-list metadata on each reading', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  const { body: readBlog } = await createBlog(loginBody.token, {
    author: 'Reading List Author',
    title: 'Read Blog',
    year: 2024,
  })
  const { body: unreadBlog } = await createBlog(loginBody.token, {
    author: 'Reading List Author',
    title: 'Unread Blog',
    year: 2023,
  })
  const { body: readListItem } = await createReadingList(readBlog.id, user.id)
  const { body: unreadListItem } = await createReadingList(
    unreadBlog.id,
    user.id
  )
  const updated = await updateReadingList(
    readListItem.id,
    true,
    loginBody.token
  )
  assert.equal(updated.response.status, 200)

  const response = await request(`/api/users/${user.id}`)
  assert.equal(response.status, 200)
  const userDetail = await response.json()

  assert.equal(userDetail.name, user.name)
  assert.equal(userDetail.username, user.username)
  assert.equal(userDetail.blogs.length, 2)
  assert.equal(userDetail.readings.length, 2)
  const readEntry = userDetail.readings.find(
    (reading) => reading.id === readBlog.id
  )
  const unreadEntry = userDetail.readings.find(
    (reading) => reading.id === unreadBlog.id
  )
  assert.deepEqual(readEntry, {
    id: readBlog.id,
    url: readBlog.url,
    title: readBlog.title,
    author: readBlog.author,
    likes: readBlog.likes,
    year: readBlog.year,
    readingList: { id: readListItem.id, read: true },
  })
  assert.deepEqual(unreadEntry, {
    id: unreadBlog.id,
    url: unreadBlog.url,
    title: unreadBlog.title,
    author: unreadBlog.author,
    likes: unreadBlog.likes,
    year: unreadBlog.year,
    readingList: { id: unreadListItem.id, read: false },
  })

  const readResponse = await request(`/api/users/${user.id}?read=true`)
  assert.equal(readResponse.status, 200)
  const readUser = await readResponse.json()
  assert.equal(readUser.readings.length, 1)
  assert.equal(readUser.readings[0].id, readBlog.id)
  assert.equal(readUser.readings[0].readingList.read, true)
  assert.equal(readUser.blogs.length, 2)

  const unreadResponse = await request(`/api/users/${user.id}?read=false`)
  assert.equal(unreadResponse.status, 200)
  const unreadUser = await unreadResponse.json()
  assert.equal(unreadUser.readings.length, 1)
  assert.equal(unreadUser.readings[0].id, unreadBlog.id)
  assert.equal(unreadUser.readings[0].readingList.read, false)
  assert.equal(unreadUser.blogs.length, 2)

  const invalidRead = await request(`/api/users/${user.id}?read=maybe`)
  assert.equal(invalidRead.status, 400)
  assert.deepEqual(await invalidRead.json(), {
    error: "read query parameter must be 'true' or 'false'",
  })
})

test('reading-list owner can mark an item as read', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  const { body: blog } = await createBlog(loginBody.token)
  const { body: readingList } = await createReadingList(blog.id, user.id)

  const updated = await updateReadingList(
    readingList.id,
    true,
    loginBody.token
  )
  assert.equal(updated.response.status, 200)
  assert.equal(updated.body.read, true)

  const userResponse = await request(`/api/users/${user.id}`)
  assert.equal(userResponse.status, 200)
  const userDetail = await userResponse.json()
  assert.equal(userDetail.readings[0].readingList.read, true)
})

test('reading-list updates enforce authentication, ownership, id, and read type', async () => {
  const owner = await createUser('Reading List Owner')
  const otherUser = await createUser('Other Reading List User')
  const { body: ownerLogin } = await login(owner.username)
  const { body: otherLogin } = await login(otherUser.username)
  const { body: blog } = await createBlog(ownerLogin.token)
  const { body: readingList } = await createReadingList(blog.id, owner.id)

  const cases = [
    {
      id: readingList.id,
      read: true,
      status: 401,
      error: 'token missing',
    },
    {
      id: readingList.id,
      read: true,
      token: 'invalid-token',
      status: 401,
      error: 'token invalid',
    },
    {
      id: 'not-an-id',
      read: true,
      token: ownerLogin.token,
      status: 400,
      error: 'invalid reading list id',
    },
    {
      id: 999999,
      read: true,
      token: ownerLogin.token,
      status: 404,
      error: 'reading list item not found',
    },
    {
      id: readingList.id,
      read: 'true',
      token: ownerLogin.token,
      status: 400,
      error: 'read must be a boolean',
    },
    {
      id: readingList.id,
      read: true,
      token: otherLogin.token,
      status: 401,
      error: 'not authorized to update this reading list item',
    },
  ]

  for (const testCase of cases) {
    const result = await updateReadingList(
      testCase.id,
      testCase.read,
      testCase.token
    )
    assert.equal(result.response.status, testCase.status)
    assert.equal(result.body.error, testCase.error)
  }
})

test('authors endpoint aggregates article counts and likes', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  await createBlog(loginBody.token, { author: 'First Author', likes: 2 })
  await createBlog(loginBody.token, { author: 'First Author', likes: 3 })
  await createBlog(loginBody.token, { author: 'Second Author', likes: 1 })

  const response = await request('/api/authors')
  assert.equal(response.status, 200)
  const authors = await response.json()
  assert.deepEqual(authors[0], { author: 'First Author', articles: 2, likes: 5 })
  assert.ok(authors[0].likes >= authors[1].likes)
})

test('reset empties both blogs and users', async () => {
  const user = await createUser()
  const { body: loginBody } = await login(user.username)
  await createBlog(loginBody.token)

  const reset = await sendJson('POST')
  assert.equal(reset.status, 204)

  const [blogs, users] = await Promise.all([
    request('/api/blogs').then((response) => response.json()),
    request('/api/users').then((response) => response.json()),
  ])
  assert.deepEqual(blogs, [])
  assert.deepEqual(users, [])
  assert.equal(await ReadingList.count(), 0)
  assert.equal(await Session.count(), 0)
})
