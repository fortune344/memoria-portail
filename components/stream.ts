/** Lit un flux texte (réponse IA) morceau par morceau. */
export async function readStream(body: ReadableStream<Uint8Array>, onText: (t: string) => void) {
  const reader = body.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onText(dec.decode(value, { stream: true }));
  }
}
