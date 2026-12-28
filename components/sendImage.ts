/** 그림을 다른 앱으로 보낸다. 보내기 창이 없는 브라우저에서는 내려받는다. */
export async function sendImage(file: File, text: string) {
  const sent =
    navigator.canShare?.({ files: [file] }) === true &&
    (await navigator.share({ files: [file], text }).then(
      () => true,
      (e: Error) => e.name === 'AbortError',
    ))
  if (sent) return
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
