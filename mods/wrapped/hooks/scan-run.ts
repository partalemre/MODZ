import { AWK, yearBounds } from './scan'
import { countYear, type ReadPiece } from './scan-plain'

const SCAN_TIMEOUT_MS = 600_000
const REASON_CHARS = 200

// The session's hands, handed in: the engine follows `$` only within one file.
export type ScanIo = {
  run: (argv: string[], init: { stdin: string; timeoutMs: number }) => Promise<{ exitCode: number; stdout: string; stderr: string }>
  sizeOf: (path: string) => Promise<number>
  read: ReadPiece
}

/** The year's figures as `parseOutput` reads them: through awk, or read here where there is no awk to start. */
export async function yearRows(io: ScanIo, at: { paths: readonly string[]; year: number }): Promise<string> {
  const bounds = yearBounds(at.year)
  const argv = ['awk', '-v', `YEAR=${at.year}`, '-v', `BOUNDS=${bounds.join(',')}`, AWK]
  const ran = await io.run(argv, { stdin: at.paths.join('\n'), timeoutMs: SCAN_TIMEOUT_MS }).catch((error: unknown) => {
    if (isMissing(error)) return null
    throw error
  })
  if (ran === null) {
    const files = await Promise.all(at.paths.map(async path => ({ path, size: await io.sizeOf(path).catch(() => 0) })))

    return countYear(io.read, files, { year: at.year, bounds })
  }
  if (ran.exitCode !== 0) throw new Error(ran.stderr.trim().slice(0, REASON_CHARS) || `awk ended with ${ran.exitCode}`)

  return ran.stdout
}

// How a program that is not installed fails to start.
const isMissing = (error: unknown): boolean => /ENOENT|not found/i.test(error instanceof Error ? error.message : String(error))
