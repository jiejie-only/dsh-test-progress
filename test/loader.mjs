// ESM resolve hook used by `npm test`: map the DSH peer dependency to the local stub.
export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@deepseek-ai/dsh-session-store') {
    return { url: new URL('./stub-session-store.mjs', import.meta.url).href, shortCircuit: true }
  }
  return nextResolve(specifier, context)
}
