import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  devIndicators: false,
  outputFileTracingIncludes: { '/**': ['./data/boards.json.gz'] },
}

export default config
