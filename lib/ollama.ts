export interface OllamaModel {
  name: string
  size: number
  modified_at: string
}

export async function getModels(baseUrl: string): Promise<OllamaModel[]> {
  const res = await fetch(`${baseUrl}/api/tags`, {
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) throw new Error(`Ollama responded with ${res.status}`)
  const data = await res.json()
  return (data.models || []) as OllamaModel[]
}
