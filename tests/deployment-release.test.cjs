const assert = require('node:assert/strict')
const test = require('node:test')

const entrypoint = require.resolve('../lib/main.js')
const backend = 'Seechange-edu/act-nexus-ai-backend'
const frontend = 'Seechange-edu/act-nexus-ai-frontend'

async function execute(inputs = {}, options = {}) {
  const outputs = {}
  const errors = []
  const exported = {}
  const requests = []
  const logs = []
  const source = options.source || 'Seechange-edu/Nexus-AI'
  const mocks = {
    '@actions/core': {
      getInput: name => ({
        type: 'stringify',
        repository: backend,
        tagName: 'v2.0.48',
        githubToken: 'test-token',
        teamsUrl: 'test-webhook',
        ...inputs
      }[name] || ''),
      setOutput: (name, value) => { outputs[name] = value },
      setFailed: message => errors.push(message),
      exportVariable: (name, value) => { exported[name] = value },
      info: message => logs.push(message)
    },
    '@actions/github': {
      context: {
        ref: 'refs/tags/v2.0.48',
        eventName: options.payload ? 'release' : 'workflow_dispatch',
        payload: { repository: { full_name: source }, ...options.payload }
      }
    },
    axios: async request => {
      requests.push(request)
      if (options.makeResponse) return options.makeResponse(request)
      return { data: { tag_name: request.data.tag_name } }
    }
  }
  const originalCache = new Map()
  const ActualDate = Date
  try {
    for (const [name, exports] of Object.entries(mocks)) {
      const id = require.resolve(name)
      originalCache.set(id, require.cache[id])
      require.cache[id] = { id, loaded: true, exports }
    }
    originalCache.set(entrypoint, require.cache[entrypoint])
    delete require.cache[entrypoint]
    global.Date = class extends ActualDate {
      constructor(...args) {
        super(...(args.length ? args : ['2026-12-04T01:02:03Z']))
      }
    }
    require(entrypoint)
    await new Promise(resolve => setImmediate(resolve))
  } finally {
    global.Date = ActualDate
    for (const [id, cached] of originalCache) {
      if (cached) require.cache[id] = cached
      else delete require.cache[id]
    }
  }
  return { outputs, errors, exported, requests, logs }
}

test('stringify keeps the legacy timestamp tag and reports the confirmed release', async () => {
  const { outputs, errors, requests, logs } = await execute()
  assert.deepEqual(errors, [])
  assert.equal(requests.length, 1)
  const [request] = requests
  assert.equal(request.url, `https://api.github.com/repos/${backend}/releases`)
  assert.equal(request.method, 'POST')
  assert.match(request.data.tag_name, /^Nexus-AI\/v2\.0\.48\/\d{4}(?:-\d{2}){5}$/)
  assert.deepEqual(outputs, {
    deployment_repository: backend,
    deployment_release_tag: request.data.tag_name
  })
  const body = JSON.parse(request.data.body)
  assert.equal(body.branch, 'v2.0.48')
  assert.equal(body.repository, 'Nexus-AI')
  assert.equal(body.pushRef, 'prod')
  assert.equal(body.teamsWebhook, 'test-webhook')
  assert.doesNotMatch(logs.join('\n'), /test-token|test-webhook/)
})

test('stringify distinguishes workflow attempts in the same second', async () => {
  const first = await execute({ deploymentId: '12345-1', repository: frontend })
  const second = await execute({ deploymentId: '12345-2', repository: frontend })
  assert.deepEqual(first.errors, [])
  assert.deepEqual(second.errors, [])
  assert.equal(first.outputs.deployment_repository, frontend)
  assert.equal(first.requests[0].data.tag_name, first.outputs.deployment_release_tag)
  assert.match(first.outputs.deployment_release_tag, /-12345-1$/)
  assert.equal(
    second.outputs.deployment_release_tag,
    first.outputs.deployment_release_tag.replace(/-1$/, '-2')
  )
  assert.deepEqual(JSON.parse(first.requests[0].data.body), JSON.parse(second.requests[0].data.body))
})

test('stringify reports the current repository when the destination is omitted', async () => {
  const { outputs, errors, requests } = await execute({ repository: '' }, { source: backend })
  assert.deepEqual(errors, [])
  assert.equal(outputs.deployment_repository, backend)
  assert.equal(requests[0].url, `https://api.github.com/repos/${backend}/releases`)
})

test('stringify rejects invalid correlation IDs without sending a deployment request', async () => {
  for (const deploymentId of ['bad/id', 'bad id', '-123', 'a'.repeat(65)]) {
    const { outputs, errors, requests } = await execute({ deploymentId })
    assert.deepEqual(outputs, {})
    assert.equal(requests.length, 0)
    assert.match(errors[0], /deploymentId/)
  }
})

test('stringify does not publish outputs for a failed or unconfirmed request', async () => {
  for (const makeResponse of [
    () => { throw new Error('Request failed with status code 422') },
    () => ({ data: {} }),
    () => ({ data: { tag_name: 'wrong-release' } })
  ]) {
    const { outputs, errors, requests } = await execute({}, { makeResponse })
    assert.equal(requests.length, 1)
    assert.deepEqual(outputs, {})
    assert.equal(errors.length, 1)
  }
})

test('parse keeps exporting deployment metadata without producing dispatch outputs', async () => {
  const { outputs, errors, exported, requests, logs } = await execute({ type: 'parse' }, {
    payload: {
      release: {
        tag_name: 'Nexus-AI/v2.0.48/2026-12-04-01-02-03-12345-1',
        body: JSON.stringify({
          branch: 'v2.0.48',
          repository: 'Nexus-AI',
          pushRef: 'prod',
          remoteHost: 'test-host',
          teamsWebhook: 'test-webhook',
          envValue: { ACTIVE: 'prod' }
        })
      }
    }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(outputs, {})
  assert.equal(requests.length, 0)
  assert.deepEqual(exported, {
    BRANCH: 'v2.0.48',
    REPOSITORY: 'Nexus-AI',
    PUSHREF: 'prod',
    REMOTE_HOST: 'test-host',
    TEAMS_WEBHOOK: 'test-webhook',
    ACTIVE: 'prod'
  })
  assert.doesNotMatch(logs.join('\n'), /test-host|test-webhook/)
})
