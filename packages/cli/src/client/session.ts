import { toast } from "./toast.ts"
import { caretOffset } from "./caret.ts"
import { keepDraft } from "./drafts.ts"
import { linkChip } from "./linkchip.ts"
import { toMarkdown } from "./markdown.ts"

type Options = {
  readonly el: HTMLElement
  // Markdown text, where bold and links can be added
  readonly rich: boolean
  // Saves what the field now says, resolving to why it could not be saved
  readonly commit: (text: string) => Promise<string | undefined>
}

const shortcut = (event: KeyboardEvent, key: string) => (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === key

// Turns the selection into a link and moves to its URL
const makeLink = (field: HTMLElement, chip: ReturnType<typeof linkChip>) => {
  const selection = getSelection()
  if (!selection || selection.isCollapsed) return toast("Select some text to make it a link", "info")
  document.execCommand("createLink", false, "https://")
  const node = getSelection()?.focusNode
  const anchor = (node instanceof Element ? node : node?.parentElement)?.closest("a")
  if (anchor && field.contains(anchor)) chip.edit(anchor)
}

let ending: Promise<void> = Promise.resolve()

// Makes a field editable where it is; it saves when focus leaves it, Enter leaves it and Escape puts it back
export const begin = ({ el, rich, commit }: Options) => {
  const before = el.innerHTML
  const read = () => (rich ? toMarkdown(el) : (el.textContent ?? "").replace(/\s+/g, " ").trim())
  const start = read()
  let cancelled = false
  let ended = false
  const focusout = () => setTimeout(() => !(document.activeElement === el || chip.focused()) && end())
  const chip = linkChip(el, focusout)

  const keydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") cancelled = true
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault()
      el.blur()
    }
    // The Config's text only supports bold and links
    if (shortcut(event, "i") || shortcut(event, "u") || (!rich && shortcut(event, "b"))) event.preventDefault()
    if (rich && shortcut(event, "b")) {
      event.preventDefault()
      document.execCommand("bold")
    }
    if (rich && shortcut(event, "k")) {
      event.preventDefault()
      makeLink(el, chip)
    }
  }
  const paste = (event: ClipboardEvent) => {
    event.preventDefault()
    document.execCommand("insertText", false, (event.clipboardData?.getData("text/plain") ?? "").replace(/\s+/g, " "))
  }
  const draft = () => keepDraft({ path: el.dataset.bpField ?? "", html: el.innerHTML, caret: caretOffset(el) ?? 0 })
  const selection = () => rich && chip.follow()

  // Both the field and its link chip can lose focus, but a field is only saved once
  const end = () => {
    if (ended) return
    ended = true
    el.removeEventListener("keydown", keydown)
    el.removeEventListener("paste", paste)
    el.removeEventListener("focusout", focusout)
    document.removeEventListener("selectionchange", selection)
    removeEventListener("beforeunload", draft)
    el.removeAttribute("contenteditable")
    chip.remove()
    const text = read()
    if (cancelled || text === start) {
      el.innerHTML = before
      return
    }
    // One save at a time, so two fields edited in quick succession land in order
    ending = ending.then(async () => {
      const error = await commit(text)
      if (error === undefined) return
      el.innerHTML = before
      toast(error)
    })
  }

  el.contentEditable = rich ? "true" : "plaintext-only"
  // Prose is spellchecked; names, dates and URLs are not
  el.spellcheck = rich
  el.addEventListener("keydown", keydown)
  el.addEventListener("paste", paste)
  el.addEventListener("focusout", focusout)
  document.addEventListener("selectionchange", selection)
  addEventListener("beforeunload", draft)
}
