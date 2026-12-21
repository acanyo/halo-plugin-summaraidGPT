import { rsbuildConfig } from '@halo-dev/ui-plugin-bundler-kit/rsbuild'
import Icons from 'unplugin-icons/rspack'
import { pluginSass } from '@rsbuild/plugin-sass'
import type { RsbuildConfig } from '@rsbuild/core'
import { UnoCSSRspackPlugin } from '@unocss/webpack/rspack'

interface PostcssNode {
  type: string
  name?: string
  params?: string
  prop?: string
  value?: string
  clone: () => PostcssNode
  remove: () => void
}

interface PostcssContainer {
  nodes?: PostcssNode[]
  append: (node: PostcssNode) => void
  each: (callback: (node: PostcssNode) => void) => void
  walkDecls?: (callback: (decl: PostcssNode) => void) => void
  walkAtRules?: (name: string, callback: (rule: PostcssNode) => void) => void
  source?: { input?: { file?: string } }
}

interface PostcssHelpers {
  AtRule: new (opts: { name: string; params: string }) => PostcssContainer & PostcssNode
}

const wrapSharedStylesInPluginLayer = () => ({
  postcssPlugin: 'wrap-shared-styles-in-plugin-layer',
  Once(root: PostcssContainer, { AtRule }: PostcssHelpers) {
    const file = root.source?.input?.file || ''
    if (!/[\\/]shared[\\/].*\.css$/.test(file)) {
      return
    }
    const renamedKeyframes = new Map<string, string>()
    root.walkAtRules?.('keyframes', (rule) => {
      if (rule.params && !rule.params.startsWith('summaraidGPT-')) {
        const nextName = `summaraidGPT-${rule.params}`
        renamedKeyframes.set(rule.params, nextName)
        rule.params = nextName
      }
    })
    if (renamedKeyframes.size > 0) {
      root.walkDecls?.((decl) => {
        if (decl.prop && /^animation(-name)?$/.test(decl.prop) && decl.value) {
          let nextValue = decl.value
          for (const [from, to] of renamedKeyframes) {
            nextValue = nextValue.replace(new RegExp(`\\b${from}\\b`, 'g'), to)
          }
          decl.value = nextValue
        }
      })
    }
    const layer = new AtRule({ name: 'layer', params: 'halo-plugins.summaraidGPT' })
    root.each((node) => {
      if (node.type === 'atrule' && node.name === 'import') {
        return
      }
      layer.append(node.clone())
      node.remove()
    })
    if (layer.nodes?.length) {
      root.append(layer)
    }
  },
})

export default rsbuildConfig({
  rsbuild: {
    resolve: {
      alias: {
        '@': './src',
      },
    },
    plugins: [pluginSass()],
    tools: {
      postcss: (_opts, { addPlugins }) => {
        addPlugins(wrapSharedStylesInPluginLayer())
      },
      rspack: {
        plugins: [Icons({ compiler: 'vue3' }), UnoCSSRspackPlugin()],
        module: {
          rules: [{ test: /speech-models\.json$/, type: 'json' }],
        },
      },
    },
  },
}) as RsbuildConfig
