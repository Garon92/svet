// Neznámému archivu nepovolíme rozbalit víc, než je velikost jednoho bloku.
export async function rozbalBlok(b,velikost,format='deflate') {
  const proud=new Blob([b]).stream().pipeThrough(new DecompressionStream(format)).getReader();
  const data=new Uint8Array(velikost);
  let delka=0;
  for (;;) {
    const {value,done}=await proud.read();
    if (done) break;
    if (delka+value.length>data.length) { await proud.cancel(); return; }
    data.set(value,delka); delka+=value.length;
  }
  if (delka===data.length) return data;
}
