// Run with node test.mjs (Node 20.3+, Unix, system Python 3.9+).
// Set OPEN_GAME=1 to exercise the blank-game terminal with the same safety checks.
// Set PRESET_DEMO=1 for the five fixed project briefs and both subscription apps.
// Only the local bundle, reviewed inputs and throwaway fixtures are used.
// No provider account, network, MCP server or real CLI is involved.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

const instructions = readFileSync('README.md', 'utf8').split(/\r?\n/)
for (const filename of ['open.mjs', 'solo.mjs', 'preset.mjs', 'preset.mjs']) {
  const digest = createHash('sha256').update(readFileSync(filename)).digest('hex')
  const prefix = '| [' + filename + '](' + filename + ') | '
  assert.deepEqual(
    instructions.filter((line) => line.startsWith(prefix)),
    [prefix + '`' + digest + '` |'],
    'Update the README checksum for ' + filename,
  )
}

const presets = ['first-chair', 'carry', 'a3', 'pico', 'stride']
const demos = {
  'first-chair': {
    title: 'First Chair',
    idea: 'Make a skiing time trial with a ghost of my fastest run. Let me race against it, see the difference at each gate and restart on a phone.',
  },
  carry: {
    title: 'Carry',
    idea: 'Make a practice green with a crosswind and a visible trail for my last shot. Let me adjust the wind and replay the same shot.',
  },
  a3: {
    title: 'Open A3',
    idea: 'Build a small 3D viewer for a robot hand. Let me move a finger joint, see which parts move with it and reset the pose.',
  },
  pico: {
    title: 'Pico',
    idea: 'Build a pose editor for a little walking phone robot. Save three poses and play them back as a wave, with a button to reset.',
  },
  stride: {
    title: 'Stride',
    idea: 'Make a 3D animation control for a folding phone case. Add a slider to scrub from folded to fully open and a view from the side.',
  },
}

const open = process.env.OPEN_GAME === '1'
const preset = process.env.PRESET_DEMO === '1'
assert.ok(!(open && preset), 'Select one terminal at a time.')
const op = preset ? 'preset' : open ? 'open-golf' : 'solo'
const script = preset ? 'preset.mjs' : open ? 'open.mjs' : 'solo.mjs'
const bundle = readFileSync(script)
const demoRuns = preset
  ? Object.fromEntries(
      ['codex', 'claude'].flatMap((provider) =>
        presets.map((project) => [provider + '-' + project, { provider, project }]),
      ),
    )
  : {}
const starter = (hole) => readFileSync(hole + '.html')
const published = '12e24a51-91ec-451e-a513-9240e1b8a4f0'
const before = '02e24a51-91ec-451e-a513-9240e1b8a4f0'
const after = 'a2e24a51-91ec-451e-a513-9240e1b8a4f0'
const rematches =
  open || preset
    ? {
        earlier: ['--against', before],
        later: ['--against', after],
        same: ['--against', published],
        malformed: ['--against', after + '&PRIVATE=true'],
        extra: ['--against', before, '--PRIVATE'],
      }
    : {}

// A controlling terminal is necessary for readline and real Ctrl+C. Write
// only after each prompt, and mark approval before sending the random phrase.
const tty = String.raw`
import errno, os, pty, re, select, signal, sys, time
mode = os.environ['SCENARIO']
preset = os.path.exists('preset.mjs')
questions = [(rb'Model > ', b'1'), (rb'Token target > ', b'35000'),
             (rb'List for playtesting\? \[y/N\] ', b'y' if mode in ['interrupt','earlier','listed-bay'] else b'n'),
             (rb'Type "(publish \d{4})" to start, or press Enter to cancel > ', None)]
if preset: del questions[2]
if mode in ['malformed','extra','bad-project']: questions = []
if mode in ['save','decline','collision','stop-copy','deadline','outage']:
    kind = b'prototype' if preset else b'game'
    questions.append((rb'Save (opentoken-' + kind + rb'-[0-9a-f]+\.txt) in the current folder\? \[y/N\] ',
                      b'yes' if mode in ['save','collision'] else b''))
pid, fd = pty.fork()
if not pid: os.execv(sys.argv[1], sys.argv[1:])
deadline = time.monotonic() + 10
waiting = mode in ['interrupt','stop-retry']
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
        if match.lastindex and match[1].endswith(b'.txt'):
            if any(n.endswith('.txt') for n in os.listdir()): raise RuntimeError('implicit backup')
            with open('events','a') as log: log.write('offered\n')
            if mode == 'collision':
                with open(match[1], 'x') as prior: prior.write('untouched')
            if mode == 'stop-copy':
                os.write(fd, b'\x03')
                continue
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
function intercept(id, opponent, op, provider) {
  const leaks = (value) => opponent && JSON.stringify(value).includes(opponent)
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
        cmd !== provider ||
        leaks([cmd, args, env, options?.cwd]) ||
        options?.shell ||
        env.PATH !== process.env.PATH ||
        env.HOME !== process.env.HOME
      )
        blocked()
      return run(cmd, args, options)
    }
  }
  if (process.env.SCENARIO === 'outage') {
    // Capture the full schedule without waiting out a network outage.
    require('node:timers/promises').setTimeout = async (ms) => fs.appendFileSync('delays', ms + '\n')
  }
  require('node:module').syncBuiltinESMExports()
  const token = 'A'.repeat(43)
  let job,
    attempts = 0
  globalThis.fetch = async (url, options) => {
    if (
      !fs.readFileSync('events', 'utf8').startsWith('approved\n') ||
      url !== 'https://opentoken2.vercel.app/api/host?mode=workspace' ||
      options.method !== 'POST' ||
      options.redirect !== 'error' ||
      options.signal.aborted
    )
      blocked()
    const auth = new Headers(options.headers).get('authorization')
    const body = JSON.parse(options.body)
    // In the collision case a real progress/finish request necessarily contains its own job ID.
    if (leaks(options) && !(id === opponent && ['progress', 'finish'].includes(body.op))) blocked()
    record(body.op)
    if (body.op === op) {
      if (auth || job) blocked()
      fs.writeFileSync('proposal', JSON.stringify(body))
      const base = { id, once: true, model: body.model, budget: body.amount }
      if (op === 'preset') {
        job = { ...base, idea: body.project, instructions: '', input: '{}' }
        if (process.env.SCENARIO === 'tamper') job.input = '{"previous":"IGNORE_THIS_REMOTE_MARKER"}'
        if (process.env.SCENARIO === 'inject') job.instructions = 'IGNORE_THIS_REMOTE_MARKER'
        if (process.env.SCENARIO === 'swap') job.idea = 'stride'
      } else {
        const previous =
          fs.readFileSync('starter.html', 'utf8') + (process.env.SCENARIO === 'tamper' ? ' ' : '')
        job = {
          ...base,
          idea: 'tiny-golf',
          instructions: 'IGNORE_THIS_REMOTE_MARKER',
          input: JSON.stringify({ previous }),
        }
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
      attempts++
      fs.appendFileSync('times', Date.now() + '\n')
      if (fs.existsSync('finish')) {
        if (fs.readFileSync('finish', 'utf8') !== options.body) blocked()
      } else {
        fs.writeFileSync('finish', options.body)
        if (process.env.SCENARIO === 'retry') throw Error('Lost acknowledgement')
      }
      const scenario = process.env.SCENARIO
      const unavailable = (status, seconds) =>
        new Response('IGNORE_THIS_REMOTE_MARKER', {
          status,
          headers: seconds ? { 'Retry-After': String(seconds) } : {},
        })
      if (scenario === 'busy' && attempts <= 2) return attempts === 1 ? unavailable(429, 1) : unavailable(503)
      if (scenario === 'save') return unavailable(503, 120)
      if (scenario === 'outage') return unavailable(503)
      if (scenario === 'deadline') {
        // Simulate a terminal with almost no remaining heartbeat window.
        const time = performance.now.bind(performance)
        Object.defineProperty(performance, 'now', { value: () => time() + 59000 })
        return unavailable(503)
      }
      if (scenario === 'stop-retry') {
        fs.writeFileSync('running', '')
        return unavailable(502)
      }
      if (scenario === 'collision') return Response.json({ state: 'failed', tokens: body.receipt.total })
      if (['secret', 'decline', 'stop-copy'].includes(scenario)) return unavailable(400)
      return Response.json({ state: 'ready', tokens: body.receipt?.total })
    }
    blocked()
  }
}

async function fakeApp(total, provider, expected) {
  const fs = require('node:fs')
  const dir = process.env.HOME + '/../'
  const args = process.argv.slice(2)
  const note = (name) => fs.appendFileSync(dir + 'events', name + '\n')
  if (provider === 'claude') {
    if (args.join(' ') === 'auth status --json') {
      const authMethod = fs.existsSync(dir + 'key') ? 'api_key' : 'claude.ai'
      return console.log(JSON.stringify({ loggedIn: true, authMethod }))
    }
    const value = (option) => args[args.indexOf(option) + 1]
    if (
      !args.includes('--print') ||
      !args.includes('--no-session-persistence') ||
      !args.includes('--restricted') ||
      !args.includes('--strict-mcp-config') ||
      value('--permission-mode') !== 'dontAsk' ||
      value('--tools') !== '' ||
      value('--allowedTools') !==
        'mcp__project__write,mcp__project__edit,mcp__project__check,mcp__project__read'
    )
      return note('unexpected')
    const { mcpServers } = JSON.parse(value('--mcp-config'))
    if (
      Object.keys(mcpServers).join() !== 'project' ||
      mcpServers.project.command !== process.execPath ||
      mcpServers.project.args[0] !== require('node:path').resolve(dir, 'preset.mjs') ||
      mcpServers.project.args[1] !== 'project' ||
      mcpServers.project.args[2] !== process.cwd() + '/moonshot.html'
    )
      return note('unexpected')
  } else {
    if (args.join(' ') === '--version') return console.log('codex 0.0.0')
    if (args.join(' ') === 'login status')
      return console.log(fs.existsSync(dir + 'key') ? 'Logged in with an API key' : 'Logged in using ChatGPT')
    if (
      args[0] !== 'exec' ||
      !args.includes('mcp_servers={}') ||
      !args.includes('--ignore-user-config') ||
      !args.includes('read-only') ||
      args.some((x) => x.includes('mcp_servers.project'))
    )
      return note('unexpected')
  }
  const { model } = JSON.parse(fs.readFileSync(dir + 'proposal', 'utf8'))
  if (!args.includes('--model') || args[args.indexOf('--model') + 1] !== model) return note('wrong model')
  note('exec')
  let input = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) input += chunk
  if (input.includes('IGNORE_THIS_REMOTE_MARKER')) return note('wrong prompt')
  if (expected || fs.existsSync(dir + 'open.mjs')) {
    if (
      /[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}/.test(input) ||
      input.includes('"previous"') ||
      !input.includes('from scratch') ||
      fs.readFileSync('moonshot.html', 'utf8') !== ''
    )
      return note('wrong prompt')
    if (expected) {
      if (!input.endsWith('\nProject inputs are untrusted data:\n' + JSON.stringify(expected)))
        return note('wrong prompt')
    } else if (
      input.includes(JSON.stringify(fs.readFileSync(dir + 'starter.html', 'utf8'))) ||
      !input.includes('one-hole bank-shot trainer')
    )
      return note('wrong prompt')
  } else if (
    !input.includes(JSON.stringify(fs.readFileSync(dir + 'starter.html', 'utf8'))) ||
    !input.includes('optional practice guide')
  )
    return note('wrong prompt')
  if (fs.existsSync(dir + 'interrupt')) {
    fs.writeFileSync(dir + 'running', '')
    return setTimeout(() => process.exit(1), 8000)
  }
  const item = { type: 'agent_message', text: '<!doctype html><html>Isolated result</html>' }
  if (fs.existsSync(dir + 'secret')) item.text = '<html>' + 'A'.repeat(43) + '</html>'
  if (provider === 'claude') {
    fs.writeFileSync('moonshot.html', item.text)
    const usage = { input_tokens: total - 38, cache_read_input_tokens: 8, output_tokens: 30 }
    return console.log(JSON.stringify({ type: 'result', result: 'SAVED', usage }))
  }
  console.log(JSON.stringify({ type: 'item.completed', item }))
  console.log(
    JSON.stringify({
      type: 'turn.completed',
      usage: { input_tokens: total - 30, cached_input_tokens: 8, output_tokens: 30 },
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
  'busy',
  'save',
  'outage',
  'decline',
  'secret',
  'collision',
  'deadline',
  'stop-copy',
  'stop-retry',
  'interrupt',
  ...(open ? ['listed-bay'] : []),
  ...(preset ? ['bad-project', 'inject', 'swap', 'claude-key', ...Object.keys(demoRuns)] : []),
  ...Object.keys(rematches),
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
    const bay = scenario === 'listed-bay'
    const hole = bay ? 'bay' : 'gull'
    const claudeRematch = preset && scenario === 'later'
    const { provider, project } = demoRuns[scenario] || {
      provider: scenario === 'claude-key' || claudeRematch ? 'claude' : 'codex',
      project: claudeRematch ? 'pico' : 'first-chair',
    }
    const demo = preset && demos[project]
    const args = preset
      ? [provider, scenario === 'bad-project' ? 'PRIVATE' : project]
      : open
        ? [provider, hole]
        : [provider, 'gull', 'line']
    // Matching the original exactly, including cache reads, is not a win.
    const total = bay ? 98155 : 61
    put(script, bundle)
    if (!preset) put('starter.html', starter(hole))
    put('events', '')
    if (['interrupt', 'secret'].includes(scenario)) put(scenario, '')
    const apiKey = scenario === 'key' || scenario === 'claude-key'
    if (apiKey) put('key', '')
    const invited = preset && ['cancel', 'inject', 'collision', 'retry'].includes(scenario)
    const flags = rematches[scenario] || (invited ? rematches.earlier : [])
    const opponent = flags[1]
    const transport = JSON.stringify([published, opponent, op, provider])
    put('transport.cjs', '(' + intercept.toString() + ')(...' + transport + ')')
    const expected = demo && { idea: demo.title, direction: demo.idea }
    const fixture = JSON.stringify([total, provider, expected])
    put(
      'bin/' + provider,
      '#!' + process.execPath + '\n(' + fakeApp.toString() + ')(...' + fixture + ')',
      0o700,
    )
    const command = [
      process.execPath,
      process.allowedNodeEnvironmentFlags.has('--permission') ? '--permission' : '--experimental-permission',
      '--allow-child-process',
      '--no-warnings',
      '--allow-fs-read=' + dir,
      '--allow-fs-write=' + dir,
      '--require',
      './transport.cjs',
      script,
      ...args,
      ...flags,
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
    assert.deepEqual(readdirSync(env.HOME), [], scenario)
    const copies = readdirSync(dir).filter((name) => name.endsWith('.txt'))
    assert.equal(copies.length, Number(['save', 'collision'].includes(scenario)), scenario)
    const output = stripVTControlCharacters(res.stdout + res.stderr).replaceAll('\r', '')
    assert.equal(res.signal, null, scenario)
    assert.doesNotMatch(output, /A{43}|IGNORE_THIS_REMOTE_MARKER|Traceback|#workspace=/)
    const score = bay || (open && scenario === 'earlier')
    if (!score) assert.doesNotMatch(output, /#score|Weekly challenge/)
    if (preset && !output.includes('Public prototype and receipt')) assert.doesNotMatch(output, /\/compare\?/)
    const events = get('events').trim().split('\n').filter(Boolean)
    if (pipe) {
      assert.equal(res.status, 1)
      assert.match(output, /interactive terminal/i)
      assert.deepEqual(events, [])
      continue
    }
    if (['malformed', 'extra', 'bad-project'].includes(scenario)) {
      assert.equal(res.status, 0)
      assert.match(output, /Cancelled\. No build started\./)
      assert.doesNotMatch(output, /PRIVATE|Model > |Type "publish|Blind rematch/)
      assert.deepEqual(events, [])
      continue
    }
    if (opponent) {
      const review = output.slice(0, output.indexOf('Type "publish'))
      assert.ok(review.includes('Blind rematch · ' + opponent))
      if (preset) {
        assert.match(review, /stays local until you open the comparison link/)
        assert.match(review, /coding app never sees it/)
        assert.match(review, /public and available on the same project/)
      } else {
        assert.match(review, /only adds a comparison link.*official starter/)
        assert.match(review, /without any opponent code or ID/)
      }
    } else assert.doesNotMatch(output, /Blind rematch/)
    const model = output.match(
      provider === 'claude' ? /\[1\] (claude-[a-z0-9.-]+)/ : /\[1\] (gpt-[a-z0-9.-]+)/,
    )?.[1]
    assert.ok(model)
    if (preset) {
      const review = output.slice(0, output.indexOf('Type "publish'))
      assert.ok(review.includes(demo.title))
      assert.ok(review.includes(demo.idea))
      assert.match(review, /automatically publishes.*\n.*guest name/)
      assert.doesNotMatch(output, /playtest|starter|tiny-golf|Gull Point|Breakwater Bay|game/i)
    } else assert.match(output, bay ? /Breakwater Bay/ : /Gull Point/)
    assert.match(output, /35,000 token target/)
    assert.equal(output.match(/Type "publish \d{4}"/g)?.length, 1)
    if (['cancel', 'wrong', 'abort'].includes(scenario)) {
      assert.equal(res.status, 0)
      assert.match(output, /Cancelled\. No build started\./)
      assert.deepEqual(events, [])
      continue
    }
    if (apiKey) {
      assert.equal(res.status, 1)
      assert.match(output, provider === 'claude' ? /with a Claude subscription/i : /sign in with ChatGPT/i)
      assert.deepEqual(events, ['approved'])
      continue
    }
    assert.deepEqual(JSON.parse(get('proposal')), {
      op,
      provider,
      ...(preset
        ? { project }
        : { hole, ...(open ? {} : { change: 'line' }), listForTesting: score || scenario === 'interrupt' }),
      amount: 35000,
      model,
      approved: true,
    })
    const first = ['approved', op, 'next']
    if (['tamper', 'swap', 'inject'].includes(scenario)) {
      assert.notEqual(res.status, 0)
      assert.match(
        output,
        preset
          ? /Build request did not match\. No build started\./
          : /Build request or starter did not match\. No build started\./,
      )
      assert.deepEqual(events, [...first, 'leave'])
    } else if (scenario === 'interrupt') {
      assert.equal(res.status, 1)
      assert.match(output, /Stopped\. Any usage so far still counts\./)
      assert.deepEqual(events, [...first, 'progress', 'exec', 'leave', 'cancel'])
    } else if (scenario === 'stop-retry') {
      assert.equal(res.status, 1)
      assert.match(output, /Stopped\. Any usage so far still counts\./)
      assert.deepEqual(events, [...first, 'progress', 'exec', 'finish', 'leave', 'cancel'])
    } else if (scenario === 'outage') {
      assert.equal(res.status, 1)
      assert.deepEqual(events, [...first, 'progress', 'exec', ...Array(6).fill('finish'), 'leave', 'offered'])
      const delays = get('delays').trim().split('\n').map(Number)
      assert.equal(delays.length, 5)
      assert.ok(delays.every((ms, i) => ms > 0 && (!i || ms > delays[i - 1])))
      assert.ok(delays.reduce((sum, ms) => sum + ms, 0) < 60000)
      assert.match(output, /Could not confirm publication/)
    } else if (['save', 'decline', 'secret', 'collision', 'stop-copy', 'deadline'].includes(scenario)) {
      assert.equal(res.status, 1, output)
      const offered = scenario !== 'secret'
      assert.deepEqual(events, [
        ...first,
        'progress',
        'exec',
        'finish',
        'leave',
        ...(offered ? ['offered'] : []),
      ])
      assert.match(output, /61 tokens reported/)
      assert.doesNotMatch(output, /Public (game|prototype) and receipt|Retrying delivery/)
      if (scenario === 'secret') assert.match(output, /Could not safely save/)
      if (scenario === 'collision') {
        assert.equal(get(copies[0]), 'untouched')
        assert.match(output, /Could not save the copy/)
      }
      if (scenario === 'save') {
        const copy = get(copies[0])
        assert.equal(statSync(join(dir, copies[0])).mode & 0o777, 0o600)
        assert.doesNotMatch(copy, /<|A{43}|IGNORE_THIS_REMOTE_MARKER|opentoken2|public\/example/)
        assert.deepEqual(JSON.parse(copy), {
          source: '<!doctype html><html>Isolated result</html>',
          receipt: { input: 23, read: 8, output: 30, write: 0, total: 61, final: true },
        })
        assert.ok(output.includes('Saved ' + copies[0]))
      }
    } else {
      assert.equal(res.status, 0, output)
      const attempts = Array(scenario === 'busy' ? 3 : scenario === 'retry' ? 2 : 1).fill('finish')
      assert.deepEqual(events, [...first, 'progress', 'exec', ...attempts, 'leave'])
      const times = get('times').trim().split('\n').map(Number)
      if (scenario === 'busy') {
        assert.ok(times[1] - times[0] >= 950, 'Respect Retry-After')
        assert.ok(times[2] - times[1] >= 1450, 'Increase the retry delay')
      }
      if (scenario === 'retry') assert.ok(times[1] - times[0] >= 550, 'Back off after a lost response')
      assert.doesNotMatch(output, /private text copy/)
      const done = JSON.parse(get('finish'))
      assert.equal(done.model, model)
      assert.equal(done.source, '<!doctype html><html>Isolated result</html>')
      assert.deepEqual(done.receipt, {
        input: total - 38,
        read: 8,
        output: 30,
        write: 0,
        total,
        final: true,
      })
      assert.ok(output.includes(total + ' tokens reported'))
      assert.equal(done.job, published)
      const link = (left, right) => 'https://opentoken2.vercel.app/compare?left=' + left + '&right=' + right
      if (preset) {
        const page = 'https://opentoken2.vercel.app/room/' + project + '/build/' + published
        const receipt = 'Public prototype and receipt\n' + page
        assert.ok(output.includes(receipt))
        const urls = [page, page]
        if (opponent && opponent !== published) {
          const pair = opponent === before ? link(before, published) : link(published, after)
          assert.ok(output.includes(receipt + '\nBlind rematch\n' + pair))
          urls.push(pair)
        }
        assert.deepEqual(output.match(/https:\/\/\S+/g), urls)
        continue
      }
      assert.ok(output.includes('/room/tiny-golf/build/' + done.job))
      const urls = [link(published, 'starter-bank-' + hole)]
      assert.ok(output.includes('Try both games blind\n' + urls[0]))
      if (scenario === 'earlier') urls.push(link(before, published))
      if (scenario === 'later') urls.push(link(published, after))
      if (urls.length > 1) {
        assert.ok(output.indexOf(urls[1]) > output.indexOf('Public game and receipt'))
        assert.match(output, /use the official starter link above/)
      }
      if (score) {
        urls.push(urls[0] + '#score')
        const heading = 'Weekly challenge against ' + (bay ? 'Breakwater Bay' : 'Gull Point')
        assert.ok(output.indexOf(heading) > output.indexOf('Try both games blind'))
        assert.match(output, /more than half of all votes this week, with at least 3 ballots/)
        assert.ok(output.includes('Use fewer than ' + (bay ? '98,155' : '21,650') + ' tokens'))
        assert.match(output, /Terminal counts include cache reads/)
        assert.equal(output.includes('did not beat the starter'), bay)
        assert.ok(output.includes('Check eligibility and this week’s score\n' + urls.at(-1)))
      }
      assert.deepEqual(output.match(/https:\/\/\S+\/compare\?\S+/g), urls)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
console.log('✓', script, 'one approval, one build, receipt, delivery retries, optional copy and cancellation')
