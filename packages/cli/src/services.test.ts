import { expect, test } from "bun:test"
import { quote } from "./services.ts"

test("quotes Windows arguments that cmd.exe would split or interpret", () => {
  expect(quote("C:\\Users\\Jane Doe\\r\\portfolio-blog.json")).toBe('"C:\\Users\\Jane Doe\\r\\portfolio-blog.json"')
  expect(quote('say "hi"')).toBe('"say ""hi"""')
  expect(quote("--package=shadcn@4.24.1")).toBe("--package=shadcn@4.24.1")
})
