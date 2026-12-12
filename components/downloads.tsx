'use client'

import { Archive, Box, ChevronDown, Download, FileCode2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { asset, resources, type ResourceSizes } from '@/lib/assets'
import reading from '@/lib/studio-guide.json'

const icons = { ZIP: Archive, HTML: FileCode2, GLB: Box }

function Reading({ journal = false }: { journal?: boolean }) {
  const sections = journal ? reading.journal.sections : reading.guide
  return (
    <article className="studio-reading">
      {journal ? <h3 className="text-balance">{reading.journal.title}</h3> : <h3 className="sr-only">使用说明</h3>}
      {sections.map((section, index) => (
        <section key={section.title}>
          <h4>{section.title}</h4>
          <p className="text-pretty">{section.text}</p>
          {journal && index === 1 && (
            <figure>
              <img src={asset('/gpt-reference.webp')} width={1280} height={853} loading="lazy" alt="原始三视图。正、侧、背三个视角中，龙尾都向画面右侧延伸。" />
              <figcaption>建模参考 · 正面、侧面与背面</figcaption>
            </figure>
          )}
        </section>
      ))}
    </article>
  )
}

export function Downloads({ sizes, offline }: { sizes: ResourceSizes; offline: boolean }) {
  const complete = !!sizes['/dragon-source.zip']
  const description = offline ? '当前为离线交互版，可另存内嵌的 GLB 模型。' : complete ? '工程包已含模型与离线成品，无需重复下载。' : '可单独保存离线成品或角色模型。'
  return (
    <Dialog>
      <DialogTrigger className="download-button">
        <Download size={18} aria-hidden="true" />下载资源<ChevronDown size={16} aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="download-dialog sm:max-w-md">
        <DialogHeader>
          <DialogTitle>GPT 龙娘 · 下载资源</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="files" className="min-h-0">
          <TabsList aria-label="资源与说明" className="w-full shrink-0">
            <TabsTrigger value="files">下载文件</TabsTrigger>
            <TabsTrigger value="guide">使用说明</TabsTrigger>
            <TabsTrigger value="journal">制作手记</TabsTrigger>
          </TabsList>
          <TabsContent value="files">
            <div className="download-list">
              {resources.map(({ file, name, note, ext }) => {
                const size = sizes[file]
                if (!size) return null
                const Icon = icons[ext]
                const mb = (size / 1_000_000).toFixed(1)
                return (
                  <a key={file} className="download-item" data-featured={ext === 'ZIP'} download={file.slice(1)} href={asset(file)} aria-label={`下载${name}，${ext}，${mb} MB`}>
                    <Icon size={21} aria-hidden="true" />
                    <span className="file-copy">
                      <span className="file-title"><strong>{name} · {ext}</strong><span>{mb} MB</span></span>
                      <small>{note}</small>
                    </span>
                    <Download size={17} aria-hidden="true" />
                  </a>
                )
              })}
              {complete && <p className="text-pretty">解压后先读 START-HERE.txt，成品在 public 目录。</p>}
            </div>
          </TabsContent>
          <TabsContent value="guide"><Reading /></TabsContent>
          <TabsContent value="journal"><Reading journal /></TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
