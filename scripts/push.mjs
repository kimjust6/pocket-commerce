import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const cwd = process.cwd()
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function run(command, args) {
    execFileSync(command, args, { cwd, stdio: 'inherit' })
}

function getPackagePaths(npmArgs) {
    const output = execFileSync(npmCmd, npmArgs, { cwd, encoding: 'utf8' })
    return new Set(
        output
            .trim()
            .split(/\r?\n/)
            .slice(1)
            .map((p) => path.relative(cwd, p).replace(/\\/g, '/'))
            .filter((p) => p.startsWith('node_modules/'))
    )
}

export function getProdSyncArgs() {
    const prod = getPackagePaths(['ls', '--omit=dev', '--all', '--parseable'])
    const all = getPackagePaths(['ls', '--all', '--parseable'])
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
    run(process.execPath, ['scripts/patch-phio.mjs'])
    run(npmCmd, ['run', 'build'])

    const { include, exclude } = getProdSyncArgs()
    const extraArgs = process.argv.slice(2)

    run(process.execPath, [
        './node_modules/tsx/dist/cli.mjs',
        './node_modules/phio/src/cli.ts',
        'deploy',
        ...extraArgs,
        '-i',
        include.join(','),
        '-e',
        exclude.join(','),
    ])
}
