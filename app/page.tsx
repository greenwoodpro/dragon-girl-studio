import { statSync } from 'node:fs'
import { join } from 'node:path'
import { Studio } from '@/components/studio'
import { edition, resources, type ResourceSizes } from '@/lib/assets'

export default function Page() {
  const sizes: ResourceSizes = {}
  for (const { file } of resources) {
    const entry = statSync(join(process.cwd(), 'public', file), { throwIfNoEntry: false })
    if (entry?.isFile()) sizes[file] = entry.size
  }
  return <Studio key={edition} sizes={sizes} />
}
