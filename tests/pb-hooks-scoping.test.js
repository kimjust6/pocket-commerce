import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const hooksDir = path.resolve(process.cwd(), 'pb_hooks')

function getHookFiles(dir) {
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...getHookFiles(full))
    } else if (entry.name.endsWith('.js')) {
      results.push(full)
    }
  }
  return results
}

function stripCommentsAndStrings(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g, '""')
}

function extractTopLevelDeclarations(src) {
  const cleaned = stripCommentsAndStrings(src)
  const names = new Set()
  let depth = 0
  const lines = cleaned.split('\n')

  for (const line of lines) {
    if (depth === 0) {
      const fnMatch = line.match(/^\s*function\s+([A-Za-z_$][\w$]*)\s*\(/)
      if (fnMatch) names.add(fnMatch[1])

      const varMatch = line.match(/^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/)
      if (varMatch) names.add(varMatch[1])
    }

    for (const ch of line) {
      if (ch === '{') depth++
      else if (ch === '}') depth = Math.max(0, depth - 1)
    }
  }

  return [...names]
}

function extractHookCallbackBodies(src) {
  const bodies = []
  const hookCallRe = /\b(?:routerAdd|routerUse|on[A-Z]\w*)\s*\(/g
  let match

  while ((match = hookCallRe.exec(src)) !== null) {
    let i = match.index + match[0].length - 1
    let parenDepth = 0
    let inStr = null
    let escaped = false
    let callEnd = -1

    for (; i < src.length; i++) {
      const ch = src[i]
      if (inStr) {
        if (escaped) {
          escaped = false
        } else if (ch === '\\') {
          escaped = true
        } else if (ch === inStr) {
          inStr = null
        }
        continue
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        inStr = ch
        continue
      }
      if (ch === '(') parenDepth++
      else if (ch === ')') {
        parenDepth--
        if (parenDepth === 0) {
          callEnd = i
          break
        }
      }
    }

    if (callEnd !== -1) {
      const callExpr = src.slice(match.index, callEnd + 1)
      const arrowIdx = callExpr.indexOf('=>')
      const fnIdx = callExpr.indexOf('function')
      const bodyStart = arrowIdx !== -1 ? callExpr.indexOf('{', arrowIdx) : fnIdx !== -1 ? callExpr.indexOf('{', fnIdx) : -1
      if (bodyStart !== -1) {
        bodies.push(callExpr.slice(bodyStart))
      }
    }
  }

  return bodies
}

describe('pb_hooks GoJA safety checks', () => {
  const allHookFiles = getHookFiles(hooksDir)
  const pbEntryFiles = allHookFiles.filter((f) => f.endsWith('.pb.js'))

  it('uses CommonJS only across all pb_hooks/*.js files', () => {
    for (const file of allHookFiles) {
      const src = fs.readFileSync(file, 'utf8')
      const cleaned = stripCommentsAndStrings(src)
      expect(cleaned, `${path.relative(process.cwd(), file)} must not use ES module import`).not.toMatch(
        /^\s*import\s+/m
      )
      expect(cleaned, `${path.relative(process.cwd(), file)} must not use ES module export`).not.toMatch(
        /^\s*export\s+/m
      )
    }
  })

  it('resolves all require(__hooks + "...") targets in pb_hooks/*.pb.js', () => {
    const reqRe = /require\(\s*__hooks\s*\+\s*["']([^"']+)["']\s*\)/g
    for (const file of pbEntryFiles) {
      const src = fs.readFileSync(file, 'utf8')
      let match
      while ((match = reqRe.exec(src)) !== null) {
        const relTarget = match[1].replace(/^\/+/, '')
        const resolved = path.join(hooksDir, relTarget)
        expect(fs.existsSync(resolved), `Missing require target ${relTarget} in ${path.basename(file)}`).toBe(true)
      }
    }
  })

  it('does not reference top-level file bindings inside isolated GoJA hook callbacks', () => {
    for (const file of pbEntryFiles) {
      const src = fs.readFileSync(file, 'utf8')
      const topLevelNames = extractTopLevelDeclarations(src)
      const callbackBodies = extractHookCallbackBodies(src)

      for (const body of callbackBodies) {
        const cleanedBody = stripCommentsAndStrings(body)
        for (const name of topLevelNames) {
          const refRe = new RegExp(`(?<!\\.)\\b${name}\\b`)
          expect(
            cleanedBody,
            `${path.basename(file)} references top-level "${name}" inside a hook callback (GoJA isolates callback scope; require() it inside the callback instead)`
          ).not.toMatch(refRe)
        }
      }
    }
  })
})
