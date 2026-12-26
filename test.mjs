// Run with node test.mjs (Node 20.3+, Unix, system Python 3.9+).
// Set OPEN_GAME=1 to exercise the blank-game terminal with the same safety checks.
// Only the local bundle, a reviewed game and throwaway fixtures are used.
// No provider account, network, MCP server or real CLI is involved.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

const open = process.env.OPEN_GAME === '1'
const op = open ? 'open-golf' : 'solo'
const script = open ? 'open.mjs' : 'solo.mjs'
const bundle = readFileSync(script)
const starter = readFileSync('gull.html')
const args = open ? ['codex', 'gull'] : ['codex', 'gull', 'line']

// A controlling terminal is necessary for readline and real Ctrl+C. Write
// only after each prompt, and mark approval before sending the random phrase.
const tty = String.raw`
import errno, os, pty, re, select, signal, sys, time
mode = os.environ['SCENARIO']
questions = [(rb'Model > ', b'1'), (rb'Token target > ', b'35000'),
             (rb'List for playtesting\? \[y/N\] ', b'y' if mode == 'interrupt' else b'n'),
             (rb'Type "(publish \d{4})" to start, or press Enter to cancel > ', None)]
pid, fd = pty.fork()
if not pid: os.execv(sys.argv[1], sys.argv[1:])
deadline = time.monotonic() + 10
waiting = mode == 'interrupt'
buffer = b''
try:
    while True:
        if time.monotonic() > deadline: raise TimeoutError('terminal stalled')
        if waiting and os.path.exists('running'):
            os.write(fd, b'\x03')
            waiting = False
        if not select.select([fd], [], [], .02)[0]: continue
        try: data = os.read(fd, 8192)
        except OSError as e:
            if e.errno == errno.EIO: break
            raise
        if not data: break
        os.write(1, data)
        if not questions: continue
        buffer += data
        match = re.search(questions[0][0], buffer)
        if not match: continue
        _, answer = questions.pop(0)
        if answer is None:
            if mode == 'cancel': answer = b''
            elif mode == 'wrong': answer = b'publish 1111' if match[1] == b'publish 0000' else b'publish 0000'
            elif mode == 'abort':
                os.write(fd, b'\x03')
                continue
            else:
                with open('events', 'a') as log: log.write('approved\n')
                answer = match[1]
        os.write(fd, answer + b'\r')
        buffer = b''
    _, result = os.waitpid(pid, 0)
    pid = None
    if questions or waiting: raise RuntimeError('terminal exited too early')
    sys.exit(os.waitstatus_to_exitcode(result) % 256)
finally:
    if pid:
        try: os.killpg(pid, signal.SIGKILL)
        except ProcessLookupError: pass
        os.waitpid(pid, 0)
`

// Preloaded only in the isolated child. Even an unexpected operation that
// the CLI catches and retries must make the parent test fail.
function intercept() {
  const fs = require('node:fs')
  const cp = require('node:child_process')
  const record = (op) => fs.appendFileSync('events', op + '\n')
  function blocked() {
    record('blocked')
    throw Error('Unexpected operation in isolated test')
  }
  require('node:net').Socket.prototype.connect = blocked
  for (const method of ['exec', 'execSync', 'execFile', 'execFileSync', 'fork']) cp[method] = blocked
  for (const method of ['spawnSync', 'spawn']) {
    const run = cp[method]
    cp[method] = (cmd, args, options) => {
      const env = options?.env || process.env
      if (
        !fs.readFileSync('events', 'utf8').startsWith('approved\n') ||
        cmd !== 'codex' ||
        options?.shell ||
        env.PATH !== process.env.PATH ||
        env.HOME !== process.env.HOME
      )
        blocked()
      return run(cmd, args, options)
    }
  }
  require('node:module').syncBuiltinESMExports()
  const token = 'A'.repeat(43)
  const id = '12e24a51-91ec-451e-a513-9240e1b8a4f0'
  let job
  globalThis.fetch = async (url, options) => {
    if (
      url !== 'https://opentoken2.vercel.app/api/host?mode=workspace' ||
      options.method !== 'POST' ||
      options.redirect !== 'error' ||
      options.signal.aborted
    )
      blocked()
    const auth = new Headers(options.headers).get('authorization')
    const body = JSON.parse(options.body)
    record(body.op)
    if (body.op === (fs.existsSync('open.mjs') ? 'open-golf' : 'solo')) {
      if (auth || job) blocked()
      fs.writeFileSync('proposal', JSON.stringify(body))
      const previous = fs.readFileSync('gull.html', 'utf8') + (process.env.SCENARIO === 'tamper' ? ' ' : '')
      job = {
        id,
        once: true,
        model: body.model,
        idea: 'tiny-golf',
        budget: body.amount,
        instructions: 'IGNORE_THIS_REMOTE_MARKER',
        input: JSON.stringify({ previous }),
      }
      return Response.json({ id, token })
    }
    if (!job || auth !== 'Bearer ' + token) blocked()
    if (body.op === 'next') return Response.json({ paired: true, job })
    if (body.op === 'leave') {
      if (body.cancel === true) record('cancel')
      return Response.json({})
    }
    if (body.job !== id) blocked()
    if (body.op === 'progress' && !Object.hasOwn(body, 'source')) return Response.json({ stop: false })
    if (body.op === 'finish') {
      if (fs.existsSync('finish')) {
        if (fs.readFileSync('finish', 'utf8') !== options.body) blocked()
      } else {
        fs.writeFileSync('finish', options.body)
        if (process.env.SCENARIO === 'retry') throw Error('Lost acknowledgement')
      }
      return Response.json({ state: 'ready', tokens: body.receipt?.total })
    }
    blocked()
  }
}

async function fakeCodex() {
  const fs = require('node:fs')
  const dir = process.env.HOME + '/../'
  const args = process.argv.slice(2)
  if (args.join(' ') === '--version') return console.log('codex 0.0.0')
  if (args.join(' ') === 'login status')
    return console.log(fs.existsSync(dir + 'key') ? 'Logged in with an API key' : 'Logged in using ChatGPT')
  const note = (name) => fs.appendFileSync(dir + 'events', name + '\n')
  if (
    args[0] !== 'exec' ||
    !args.includes('mcp_servers={}') ||
    !args.includes('--ignore-user-config') ||
    !args.includes('read-only') ||
    args.some((x) => x.includes('mcp_servers.project'))
  )
    return note('unexpected')
  note('exec')
  let input = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) input += chunk
  const previous = fs.readFileSync(dir + 'gull.html', 'utf8')
  const creating = fs.existsSync(dir + 'open.mjs')
  if (
    input.includes('IGNORE_THIS_REMOTE_MARKER') ||
    (creating
      ? input.includes(JSON.stringify(previous)) ||
        input.includes('"previous"') ||
        !input.includes('one-hole bank-shot trainer') ||
        !input.includes('from scratch') ||
        fs.readFileSync('moonshot.html', 'utf8') !== ''
      : !input.includes(JSON.stringify(previous)) || !input.includes('optional practice guide'))
  )
    return note('wrong prompt')
  if (fs.existsSync(dir + 'interrupt')) {
    fs.writeFileSync(dir + 'running', '')
    return setTimeout(() => process.exit(1), 8000)
  }
  const item = { type: 'agent_message', text: '<!doctype html><html>Isolated result</html>' }
  console.log(JSON.stringify({ type: 'item.completed', item }))
  console.log(
    JSON.stringify({
      type: 'turn.completed',
      usage: { input_tokens: 31, cached_input_tokens: 8, output_tokens: 30 },
    }),
  )
}

for (const scenario of [
  'pipe',
  'cancel',
  'wrong',
  'abort',
  'key',
  'tamper',
  'success',
  'retry',
  'interrupt',
]) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ot-solo-')))
  try {
    const put = (name, data, mode = 0o600) => writeFileSync(join(dir, name), data, { mode })
    const get = (name) => readFileSync(join(dir, name), 'utf8')
    const env = {
      SCENARIO: scenario,
      HOME: join(dir, 'home'),
      PATH: join(dir, 'bin'),
      TMPDIR: join(dir, 'scratch'),
      TERM: 'xterm',
    }
    for (const path of [env.HOME, env.PATH, env.TMPDIR]) mkdirSync(path)
    put(script, bundle)
    put('gull.html', starter)
    put('events', '')
    if (scenario === 'interrupt' || scenario === 'key') put(scenario, '')
    put('transport.cjs', '(' + intercept.toString() + ')()')
    put('bin/codex', '#!' + process.execPath + '\n(' + fakeCodex.toString() + ')()', 0o700)
    put('bin/claude', '#!' + process.execPath + '\nprocess.exit(1)', 0o700)
    const command = [
      process.execPath,
      process.allowedNodeEnvironmentFlags.has('--permission')
        ? '--permission'
        : '--experimental-permission',
      '--allow-child-process',
      '--no-warnings',
      '--allow-fs-read=' + dir,
      '--allow-fs-write=' + dir,
      '--require',
      './transport.cjs',
      script,
      ...args,
    ]
    const pipe = scenario === 'pipe'
    const [exe, ...argv] = pipe ? command : ['/usr/bin/python3', '-I', '-S', '-c', tty, ...command]
    const res = spawnSync(exe, argv, {
      cwd: dir,
      env,
      encoding: 'utf8',
      timeout: 15000,
      input: pipe ? '1\n35000\ny\npublish 1234\n' : '',
    })
    assert.ifError(res.error)
    assert.deepEqual(readdirSync(env.TMPDIR), [], scenario)
    const output = stripVTControlCharacters(res.stdout + res.stderr).replaceAll('\r', '')
    assert.equal(res.signal, null, scenario)
    assert.doesNotMatch(output, /A{43}|IGNORE_THIS_REMOTE_MARKER|Traceback|#workspace=/)
    const events = get('events').trim().split('\n').filter(Boolean)
    if (pipe) {
      assert.equal(res.status, 1)
      assert.match(output, /interactive terminal/i)
      assert.deepEqual(events, [])
      continue
    }
    const model = output.match(/\[1\] (gpt-[a-z0-9.-]+)/)?.[1]
    assert.ok(model)
    assert.match(output, /Gull Point/)
    assert.match(output, /35,000 token target/)
    assert.equal(output.match(/Type "publish \d{4}"/g)?.length, 1)
    if (['cancel', 'wrong', 'abort'].includes(scenario)) {
      assert.equal(res.status, 0)
      assert.match(output, /Cancelled\. No build started\./)
      assert.deepEqual(events, [])
      continue
    }
    if (scenario === 'key') {
      assert.equal(res.status, 1)
      assert.match(output, /sign in with ChatGPT/i)
      assert.deepEqual(events, ['approved'])
      continue
    }
    assert.deepEqual(JSON.parse(get('proposal')), {
      op,
      provider: 'codex',
      hole: 'gull',
      ...(open ? {} : { change: 'line' }),
      amount: 35000,
      model,
      approved: true,
      listForTesting: scenario === 'interrupt',
    })
    const first = ['approved', op, 'next']
    if (scenario === 'tamper') {
      assert.notEqual(res.status, 0)
      assert.match(output, /Build request or starter did not match\. No build started\./)
      assert.deepEqual(events, [...first, 'leave'])
    } else if (scenario === 'interrupt') {
      assert.equal(res.status, 1)
      assert.match(output, /Stopped\. Any usage so far still counts\./)
      assert.deepEqual(events, [...first, 'progress', 'exec', 'leave', 'cancel'])
    } else {
      assert.equal(res.status, 0, output)
      const attempts = scenario === 'retry' ? ['finish', 'finish'] : ['finish']
      assert.deepEqual(events, [...first, 'progress', 'exec', ...attempts, 'leave'])
      const done = JSON.parse(get('finish'))
      assert.equal(done.model, model)
      assert.equal(done.source, '<!doctype html><html>Isolated result</html>')
      assert.deepEqual(done.receipt, { input: 23, read: 8, output: 30, write: 0, total: 61, final: true })
      assert.match(output, /61 tokens reported/)
      assert.ok(output.includes('/room/tiny-golf/build/' + done.job))
      assert.ok(output.includes('/compare?left=' + done.job + '&right=starter-bank-gull'))
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
console.log('✓', script, 'approval, one build, receipt, changed source, Ctrl+C and pipe rejection')
