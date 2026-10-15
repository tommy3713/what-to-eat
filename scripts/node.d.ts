// scripts/ 在本機用 Node 執行，只用到極少數 Node API。
// 專案沒有安裝 @types/node（新增依賴需先徵得同意），這裡只宣告實際用到的部分。

declare const process: {
  argv: string[]
  env: Record<string, string | undefined>
  exitCode: number | undefined
}

declare module 'node:fs/promises' {
  export function readFile(path: string, encoding: 'utf8'): Promise<string>
}
