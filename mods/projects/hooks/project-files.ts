import type { RootInfo } from './roots'
import { isAgentFile, sessionOf } from './scan'
import type { FileSum, Project } from '../types'

// Which transcripts make up each project, kept from the last full read (collect.ts) so a project's page can read all
// its chats, not only the newest the snapshot names. A helper belongs where its chat started, as build.ts folderOf has it.

const byRoot = new Map<string, FileSum[]>()

function sessionsOf(files: readonly FileSum[]): Map<string, string> {
  const sessions = new Map<string, string>()
  for (const file of files) if (!isAgentFile(file.path) && file.cwd !== '') sessions.set(sessionOf(file.path), file.cwd)

  return sessions
}

export function keepProjectFiles(files: readonly FileSum[], roots: ReadonlyMap<string, RootInfo>): void {
  const sessions = sessionsOf(files)
  byRoot.clear()
  for (const file of files) {
    const folder = (isAgentFile(file.path) ? sessions.get(sessionOf(file.path)) : undefined) ?? file.cwd
    const root = roots.get(folder)?.root
    if (root !== undefined) byRoot.set(root, [...(byRoot.get(root) ?? []), file])
  }
}

const rootsOf = (project: Pick<Project, 'root' | 'also'>): string[] => [project.root, ...(project.also ?? [])]

export const projectFilesOf = (project: Pick<Project, 'root' | 'also'>): FileSum[] => rootsOf(project).flatMap(root => byRoot.get(root) ?? [])

const isUnder = (cwd: string, root: string): boolean => cwd === root || cwd.startsWith(`${root}/`)

// A fresh process that has not read the projects yet: the summaries collect.ts saved, the chats started in the
// project's folders (worktrees inside them included) and their helpers. A worktree kept outside the folder is missed
// until the first full read.
export function filesFromCache(cacheText: string, project: Pick<Project, 'root' | 'also'>): FileSum[] {
  let files: FileSum[] = []
  try {
    files = Object.values((JSON.parse(cacheText) as { files?: Record<string, FileSum> }).files ?? {})
  } catch {
    return []
  }
  const roots = rootsOf(project)
  const sessions = sessionsOf(files)
  const isMine = (cwd: string | undefined): boolean => cwd !== undefined && roots.some(root => isUnder(cwd, root))

  return files.filter(file => isMine(isAgentFile(file.path) ? sessions.get(sessionOf(file.path)) ?? file.cwd : file.cwd))
}
