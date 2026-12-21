import presetHaloDesignTokens from '@halo-dev/design-tokens/unocss'
import { defineConfig, presetWind4, transformerCompileClass } from 'unocss'

const haloDesignTokens = presetHaloDesignTokens({ preset: 'wind4' })

export default defineConfig({
  presets: [
    presetWind4({
      dark: {
        dark: '[data-theme="dark"]',
      },
      preflights: {
        reset: false,
        theme: false,
        property: false,
      },
      variablePrefix: 'summaraid-',
    }),
    {
      ...haloDesignTokens,
      preflights: [],
    },
  ],
  transformers: [transformerCompileClass()],
  outputToCssLayers: {
    cssLayerName: (layer) =>
      layer === 'default'
        ? 'halo-plugins.summaraidGPT'
        : `halo-plugins.summaraidGPT.${layer}`,
  },
})
