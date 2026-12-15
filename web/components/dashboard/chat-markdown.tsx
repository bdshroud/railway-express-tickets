import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

const components: Components = {
  h1: ({ children }) => (
    <h1 className="font-heading text-lg font-semibold text-navy">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-heading text-base font-semibold text-navy">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="font-heading text-sm font-semibold text-navy">{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className="font-heading text-sm font-semibold text-navy">{children}</h4>
  ),
  h5: ({ children }) => (
    <h5 className="font-heading text-sm font-semibold text-navy">{children}</h5>
  ),
  h6: ({ children }) => (
    <h6 className="font-heading text-sm font-semibold text-navy">{children}</h6>
  ),
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal space-y-1 pl-5">{children}</ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-navy/20 pl-3 text-navy/70">
      {children}
    </blockquote>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-blue underline underline-offset-2"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="border-navy/10" />,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-navy/15 px-2 py-1 font-semibold">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-navy/10 px-2 py-1 align-top">{children}</td>
  ),
}

export function ChatMarkdown({ content }: { content: string }) {
  return (
    <div className="space-y-2.5 [&_code]:bg-navy/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_input]:mr-1 [&_li>p]:m-0 [&_pre]:overflow-x-auto [&_pre]:bg-navy [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:leading-5 [&_pre]:text-white [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[1em] [&_pre_code]:text-inherit">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </Markdown>
    </div>
  )
}
