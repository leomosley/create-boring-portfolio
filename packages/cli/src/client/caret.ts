const texts = (el: Node) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const found: Array<Text> = []
  while (walker.nextNode()) found.push(walker.currentNode as Text)
  return found
}

// How many characters into el the caret is
export const caretOffset = (el: HTMLElement) => {
  const selection = getSelection()
  if (!selection?.rangeCount || !selection.focusNode || !el.contains(selection.focusNode)) return undefined
  const range = document.createRange()
  range.selectNodeContents(el)
  range.setEnd(selection.focusNode, selection.focusOffset)
  return range.toString().length
}

const select = (range: Range) => {
  getSelection()?.removeAllRanges()
  getSelection()?.addRange(range)
}

export const placeCaret = (el: HTMLElement, offset: number) => {
  const range = document.createRange()
  let left = offset
  const node = texts(el).find((text) => {
    if (left <= text.length) return true
    left -= text.length
    return false
  })
  if (node) range.setStart(node, left)
  else range.selectNodeContents(el)
  range.collapse(node !== undefined)
  select(range)
}

export const selectAll = (el: HTMLElement) => {
  const range = document.createRange()
  range.selectNodeContents(el)
  select(range)
}
