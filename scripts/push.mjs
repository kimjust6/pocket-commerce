import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const cwd = process.cwd()
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function parseSemver(version) {
    const match = String(version || '').match(/(\d+)\.(\d+)\.(\d+)/)
    if (!match) return [0, 0, 0]
    return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function isCompatibleNode(version) {
    const [major, minor] = parseSemver(version)
    return major > 20 || (major === 20 && minor >= 19)
}

function findCompatibleNodeBinary() {
    if (isCompatibleNode(process.versions.node)) {
        return process.execPath
    }

    const nvmDir = process.env.NVM_DIR || path.join(os.homedir(), '.nvm')
    const versionsDir = path.join(nvmDir, 'versions', 'node')
    if (fs.existsSync(versionsDir)) {
        const candidates = fs
            .readdirSync(versionsDir)
            .filter((dir) => isCompatibleNode(dir))
            .sort((a, b) => {
                const [aMaj, aMin, aPat] = parseSemver(a)
                const [bMaj, bMin, bPat] = parseSemver(b)
                return bMaj - aMaj || bMin - aMin || bPat - aPat
            })

        for (const dir of candidates) {
            const bin = path.join(versionsDir, dir, 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
            if (fs.existsSync(bin)) {
                return bin
            }
        }
    }

    throw new Error(
        `Node.js >= 20.19.0 is required for build/test/push (found v${process.versions.node}). ` +
            'Switch to Node 20.19+ or 22+ (e.g. `nvm use 24`) and retry.'
    )
}

function buildChildEnv(nodeBin) {
    const nodeDir = path.dirname(nodeBin)
    const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH'
    const currentPath = process.env[pathKey] || ''
    const parts = currentPath.split(path.delimiter).filter(Boolean)
    const nextPath = parts[0] === nodeDir ? currentPath : [nodeDir, ...parts].join(path.delimiter)
    return { ...process.env, [pathKey]: nextPath }
}

function run(command, args, env = process.env) {
    execFileSync(command, args, { cwd, stdio: 'inherit', env })
}

function getPackagePaths(npmArgs, env = process.env) {
    const output = execFileSync(npmCmd, npmArgs, { cwd, encoding: 'utf8', env })
    return new Set(
        output
            .trim()
            .split(/\r?\n/)
            .slice(1)
            .map((p) => path.relative(cwd, p).replace(/\\/g, '/'))
            .filter((p) => p.startsWith('node_modules/'))
    )
}

export function getProdSyncArgs(env = process.env) {
    const prod = getPackagePaths(['ls', '--omit=dev', '--all', '--parseable'], env)
    const all = getPackagePaths(['ls', '--all', '--parseable'], env)
    const devOnly = [...all].filter((p) => !prod.has(p))

    const excludes = ['node_modules/.vite', 'node_modules/.vite/**/*', 'node_modules/.cache', 'node_modules/.cache/**/*']
    for (const pkgPath of devOnly) {
        excludes.push(pkgPath, `${pkgPath}/**/*`)
    }

    return {
        include: ['node_modules', 'node_modules/**/*'],
        exclude: excludes,
    }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isMain) {
    const nodeBin = findCompatibleNodeBinary()
    const env = buildChildEnv(nodeBin)

    run(nodeBin, ['scripts/patch-phio.mjs'], env)
    run(npmCmd, ['run', 'check'], env)
    run(npmCmd, ['test'], env)
    run(npmCmd, ['run', 'build'], env)

    const { include, exclude } = getProdSyncArgs(env)
    const extraArgs = process.argv.slice(2)

    run(
        nodeBin,
        [
            './node_modules/tsx/dist/cli.mjs',
            './node_modules/phio/src/cli.ts',
            'deploy',
            ...extraArgs,
            '-i',
            include.join(','),
            '-e',
            exclude.join(','),
        ],
        env
    )
}
