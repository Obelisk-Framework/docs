import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Obelisk Framework',
  description: 'A modern FiveM framework with Lua, Vue 3, and MariaDB/PostgreSQL',
  base: '/',
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/logo.png' }]
  ],

  themeConfig: {
    logo: '/logo.png',

    nav: [
      {
        text: 'Guide',
        items: [
          { text: 'Introduction', link: '/guide/introduction' },
          { text: 'Installation', link: '/guide/installation' },
          { text: 'Quick Start', link: '/guide/quick-start' },
          { text: 'Plugin Standards', link: '/guide/plugin-standards' },
          { text: 'Troubleshooting', link: '/guide/troubleshooting' },
          { text: 'Testing', link: '/guide/testing' },
          { text: 'Deployment & Upgrades', link: '/guide/deployment' }
        ]
      },
      { text: 'Architecture', link: '/architecture/' },
      { text: 'Cookbook', link: '/cookbook/' },
      { text: 'API Reference', link: '/reference/' },
      { text: 'CLI', link: '/cli/index' },
      {
        text: 'More',
        items: [
          { text: 'Concepts', link: '/concepts/orm' },
          { text: 'Modules', link: '/modules/items' },
          { text: 'Plugin Examples', link: '/examples/building-a-plugin' },
          { text: 'Existing Modules & Plugins', link: '/reference/existing-plugins' },
          { text: 'Plugin Hub', link: '/plugin-hub' }
        ]
      }
    ],

    search: {
      provider: 'local'
    },

    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Introduction', link: '/guide/introduction' },
            { text: 'Installation', link: '/guide/installation' },
            { text: 'Quick Start', link: '/guide/quick-start' },
            { text: 'Plugin Standards', link: '/guide/plugin-standards' },
            { text: 'Troubleshooting', link: '/guide/troubleshooting' },
            { text: 'Testing', link: '/guide/testing' },
            { text: 'Deployment & Upgrades', link: '/guide/deployment' }
          ]
        }
      ],
      '/architecture/': [
        {
          text: 'Architecture',
          items: [{ text: 'Overview', link: '/architecture/' }]
        }
      ],
      '/cookbook/': [
        {
          text: 'Cookbook',
          items: [
            { text: 'Overview', link: '/cookbook/' },
            { text: 'Building a Plugin', link: '/examples/building-a-plugin' }
          ]
        }
      ],
      '/concepts/': [
        {
          text: 'Concepts',
          items: [
            { text: 'ORM', link: '/concepts/orm' },
            { text: 'Services', link: '/concepts/services' },
            { text: 'WebView & NUI', link: '/concepts/webview' },
            { text: 'Modules & Plugins', link: '/concepts/modules-and-plugins' }
          ]
        }
      ],
      '/modules/': [
        {
          text: 'Modules',
          items: [
            { text: 'Items', link: '/modules/items' },
            { text: 'Vehicles', link: '/modules/vehicles' }
          ]
        }
      ],
      '/cli/': [
        {
          text: 'CLI',
          items: [
            { text: 'Command Reference', link: '/cli/index' }
          ]
        }
      ],
      '/examples/': [
        {
          text: 'Examples',
          items: [
            { text: 'Building a Plugin', link: '/examples/building-a-plugin' }
          ]
        }
      ],
      '/reference/': [
        {
          text: 'Reference',
          items: [
            { text: 'Overview', link: '/reference/' },
            { text: 'ORM API Reference', link: '/reference/orm' },
            { text: 'Existing Plugins', link: '/reference/existing-plugins' }
          ]
        }
      ],
      '/reference/api/': [
        {
          text: 'API Reference',
          items: [
            { text: 'Overview', link: '/reference/' },
            { text: 'Obelisk Events', link: '/reference/api/obelisk-events' },
            { text: 'Player', link: '/reference/api/player' },
            { text: 'Actions', link: '/reference/api/action' },
            { text: 'Hooks', link: '/reference/api/hooks' },
            { text: 'Policies', link: '/reference/api/policy' },
            { text: 'Interactions', link: '/reference/api/interaction' },
            { text: 'Interaction Types', link: '/reference/api/interaction-type' },
            { text: 'Keybinds', link: '/reference/api/keybind' },
            { text: 'Notifications', link: '/reference/api/notification' },
            { text: 'Progress', link: '/reference/api/progress' },
            { text: 'Animation', link: '/reference/api/animation' },
            { text: 'Blips', link: '/reference/api/blip' },
            { text: 'Entity Streaming', link: '/reference/api/entity-streamer' },
            { text: 'Markers', link: '/reference/api/marker' },
            { text: 'Peds', link: '/reference/api/ped' },
            { text: 'Permissions', link: '/reference/api/permission' },
            { text: 'Spawn Manager', link: '/reference/api/spawn-manager' },
            { text: 'Cron Expressions', link: '/reference/api/cron-expression' },
            { text: 'Death', link: '/reference/api/death' },
            { text: 'Injury', link: '/reference/api/injury' },
            { text: 'Instances', link: '/reference/api/instance' },
            { text: 'Migrations', link: '/reference/api/migration' },
            { text: 'Scheduler', link: '/reference/api/scheduler' },
            { text: 'Secure Events', link: '/reference/api/secure-event' },
            { text: 'Settings', link: '/reference/api/settings' },
            { text: 'Shared Utilities', link: '/reference/api/shared-utilities' },
            { text: 'Storage', link: '/reference/api/storage' },
            { text: 'Unique IDs', link: '/reference/api/unique-id' },
            { text: 'Weather', link: '/reference/api/weather' },
            { text: 'WebView', link: '/reference/api/webview' }
          ]
        }
      ]
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/Obelisk-Framework/framework' }
    ]
  }
})
