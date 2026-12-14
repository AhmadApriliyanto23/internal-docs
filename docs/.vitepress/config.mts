import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

export default withMermaid(defineConfig({
  base: '/internal-docs/',
  title: 'Frontend Dev Wiki',
  description: 'Dokumentasi internal aplikasi frontend — Ahmad Apriliyanto',
  lang: 'id-ID',
  ignoreDeadLinks: true,
  mermaid: {
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'default',
  },
  themeConfig: {
    siteTitle: 'Frontend Dev Wiki',
    nav: [
      { text: 'Beranda', link: '/' },
      { text: 'Daftar Aplikasi', link: '/apps/daftar-aplikasi' },
      { text: 'Issue', link: '/issues/anjungan' },
    ],

    sidebar: [
      {
        text: 'Mulai',
        items: [
          { text: 'Pendahuluan', link: '/pendahuluan' },
          { text: 'Tools', link: '/tools' },
        ],
      },
      {
        text: 'Aplikasi',
        items: [
          { text: 'Daftar Aplikasi', link: '/apps/daftar-aplikasi' },
          { text: 'Smart', link: '/apps/smart' },
          { text: 'Anjungan', link: '/apps/anjungan' },
          { text: 'Vedika', link: '/apps/vedika' },
          { text: 'Daftar Online', link: '/apps/daftar-online' },
          { text: 'Bridging / logistik', link: '/apps/bridging' },
          { text: 'Dashboard', link: '/apps/dashboard' },
          { text: 'Flutter', link: '/apps/flutter' },
          { text: 'Aduan IT', link: '/apps/aduan-it' },
        ],
      },
      {
        text: 'Troubleshoot & Issue',
        items: [
          { text: 'Smart', link: '/issues/smart' },
          { text: 'Anjungan', link: '/issues/anjungan' },
          { text: 'Chrome', link: '/issues/chrome' },
          { text: 'Docker Laravel', link: '/issues/docker-laravel-vite' },
        ],
      },
    ],

    footer: {
      message: 'Dokumentasi Internal — Dilarang disebarkan ke pihak luar.',
      copyright: 'Dibuat oleh Ahmad Apriliyanto — Frontend Programmer',
    },

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: 'https://github.com/USERNAME/REPO/edit/main/docs/:path',
      text: 'Edit halaman ini di GitHub',
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/USERNAME/REPO' },
    ],
  },
}))