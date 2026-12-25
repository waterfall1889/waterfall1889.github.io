export interface ResearchItem {
  id: string
  period: string
  title: string
  org: string
  description: string
  tags?: string[]
}

export const research: ResearchItem[] = []
