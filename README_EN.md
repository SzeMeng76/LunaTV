<div align="center">

[![English Doc](https://img.shields.io/badge/Doc-English-blue)](README_EN.md)
[![中文文档](https://img.shields.io/badge/文档-中文-blue)](README.md)

</div>

---

# LunaTV Enhanced Edition

<div align="center">
  <img src="public/logo.png" alt="LunaTV Logo" width="120">
</div>

> 🎬 **LunaTV Enhanced Edition** is a comprehensive video streaming platform based on MoonTV with extensive enhancements. Features include **YouTube Integration**, **Cloud Drive Search**, **AI Recommendations**, **Short Drama**, **IPTV Live TV**, **Bangumi Anime**, **Watch Statistics**, **Danmaku System**, and 60+ major feature additions for the ultimate viewing experience.

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16.3.6-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.3.0-61dafb?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-3178c6?logo=typescript)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.1.18-38bdf8?logo=tailwindcss)
![ArtPlayer](https://img.shields.io/badge/ArtPlayer-5.4.0-ff6b6b)
![HLS.js](https://img.shields.io/badge/HLS.js-1.7.3-ec407a)
![License](https://img.shields.io/badge/License-MIT-green)
![Docker Ready](https://img.shields.io/badge/Docker-ready-blue?logo=docker)
![Version](https://img.shields.io/badge/Version-6.6.5-orange)

</div>

---

## 📢 About

This project is a deep fork of **MoonTV**, starting from **v4.3.1** and continuously iterated to the current **v6.6.5**, with 60+ major feature modules and 400+ detail optimizations. See [CHANGELOG](CHANGELOG) for all new features.

## ⚠️ Disclaimer

This project is for educational purposes only. Do not use for commercial purposes. All video content comes from third-party platforms. This project does not store any video files. Users are solely responsible for any legal consequences arising from the use of this project.

## 💡 Key Enhancements

### 🎥 Content Ecosystem

- **Multi-User Watch Room**: Synchronized playback, screen sharing, real-time chat, voice calls, WebRTC streaming, adjustable quality presets → [Documentation](docs/deployment/WATCH_ROOM_DEPLOYMENT.md)
- **Emby Private Library**: Complete Emby media server integration with passwordless login, auth mode switcher, and multi-audio track playback → [Documentation](docs/integration/EMBY_GUIDE.md)
- **YouTube Integration**: Full YouTube search, playback, live streaming, popular videos with region selector
- **Bilibili Integration**: Bilibili search and playback with UP主 videos, popular videos, QR code login, cookie management
- **Cloud Drive Search**: Advanced filtering and cache management, PanSou authentication support
- **ACG Torrent Search**: Mikan Project dual-source system + Nyaa search with download export
- **IPTV Live TV**: m3u/m3u8 subscription, FLV streaming, EPG guide, M3U import/export
- **Bangumi Anime**: Intelligent anime detection and API integration
- **Traditional Chinese Search**: Smart conversion and multi-strategy search
- **Search List View**: Grid/list dual view mode with image preview and quick play button
- **Douban Quick Info Panel**: Mobile ActionSheet with Douban details via quick-info and suggest API

### 🎬 Player Enhancements

- **TMDB Hero Banner**: Play page uses TMDB backdrop as main visual with logo, poster, rating, overview, and multi-season badge
- **Episode Selector Enhancement**: Manual speed test feature with real-time source status badges (Available/Unavailable/Testing)
- **Control Bar Opacity Control**: Customizable control bar obstruction (10-80%), real-time transparency and blur adjustment for better subtitle visibility
- **Seek Buttons**: Customizable seek forward/backward buttons with Netflix-style design and responsive layout
- **Ultrawide Monitor Support**: Video display mode control for ultrawide monitors
- **Skip Presets**: Flexible intro/outro template system with import/export and validation
- **Persistent Playback Rate**: Remember playback speed settings across sessions
- **Multi-Audio Track Support**: Auto-select browser-compatible audio tracks for Emby playback with track switching; custom X-Emby-Authorization header support
- **Video Resolution Filtering**: Auto-infer video stream resolution with resolution-based source filtering
- **HLS Concurrent Segment Prefetch**: Prefetches the next 2-3 segments alongside the main load for 2-4x faster buffering; 50MB cache cap and failure circuit breaker, ad filtering preserved
- **Chunked Segment Download**: Range-capable sources can use a two-way split for 2–32 MiB segments. All requests count against one per-task concurrency limit.

### 🔔 Content Tracking System

- **Upcoming Content Reminders**: Complete watchlist and reminder system for upcoming content
- **Auto Release Notifications**: Automatic push notifications when favorited content is released
- **Invite Code System**: Registration system with invite codes, history tracking, and management

### 🤖 AI Recommendation System

- **AI Assistant**: GPT-5/o series models support, streaming → [Documentation](docs/features/AI_FEATURES.md)
- **Tavily Search Mode**: Search mode without AI API
- **TMDB Actor Search**: Complete actor search, filtering, and caching
- **Release Calendar**: Preview and track upcoming content

### 💬 Danmaku Ecosystem

- **Third-party Danmaku API**: Integration with Tencent, iQiyi, Youku, Bilibili
- **Smart Performance**: Tiered rendering, Web Worker acceleration
- **Manual Danmaku Matching**: Precise danmaku retrieval
- **Comprehensive Settings**: Complete danmaku configuration panel

### 📊 Performance & Monitoring

- **Performance Dashboard**: Complete API performance monitoring
- **Traffic Monitoring**: Real traffic monitoring and domain analysis
- **Enhanced Watch Statistics**: Records login IP, geolocation (city/region/country), device type, browser and OS per login — visible to admins in the stats dashboard
- **Kvrocks Persistence**: High-performance caching system
- **TanStack Query Full Integration**:
  - Smart data caching and automatic revalidation
  - Infinite scroll optimization (Douban, ShortDrama pages)
  - Virtual scrolling for large list performance
  - Unified API cache strategy (2 hours)
  - Reduced unnecessary network requests and re-renders

## 🚀 Quick Start

### Docker Deployment (Recommended)

```bash
# Clone the project
git clone https://github.com/SzeMeng76/LunaTV.git
cd LunaTV

# Copy environment variables
cp .env.example .env

# Edit .env file and configure necessary environment variables
nano .env

# Start services
docker-compose up -d
```

Visit `http://localhost:3000` to use.

### Local Development

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev
```

**Detailed Deployment Guide**: [View Full Documentation](docs/deployment/DEPLOYMENT.md)

## 📚 Documentation

### Core Documentation

- 📖 [Documentation Center](docs/README.md) - Navigation page for all docs
- 🚀 [Deployment Guide](docs/deployment/DEPLOYMENT.md) - Docker, Vercel deployment
- ⚙️ [Configuration](docs/deployment/CONFIGURATION.md) - Environment variables and settings
- 📱 [Mobile Guide](docs/mobile/MOBILE.md) - Mobile APP and AndroidTV usage

### Feature Documentation

- 🤖 [AI Features](docs/features/AI_FEATURES.md)
- 📥 [Download Features](docs/features/DOWNLOAD_FEATURES.md)
- 📺 [Virtual Scroll Guide](docs/features/VIRTUAL_SCROLL_GUIDE.md)
- 🎥 [Watch Room Deployment](docs/deployment/WATCH_ROOM_DEPLOYMENT.md)

### Integration Guides

- 🎬 [Emby Integration](docs/integration/EMBY_GUIDE.md)
- 📺 [TVBox Integration](docs/integration/TVBOX.md)
- 🔒 [TVBox Security](docs/integration/TVBOX_SECURITY.md)

### Authentication

- 🔐 [OIDC Setup](docs/authentication/OIDC_SETUP.md)
- 💬 [Telegram Auth](docs/authentication/TELEGRAM_AUTH.md)
- 🌐 [Trusted Network](docs/authentication/TRUSTED_NETWORK.md)

### Advanced Configuration

- 🔧 [Proxy Config](docs/advanced/PROXY_CONFIG.md)
- 🚫 [Ad Filter](docs/advanced/CUSTOM_AD_FILTER.md)
- ⏭️ [Skip Controller](docs/advanced/SKIP_CONTROLLER_GUIDE.md)

## 🔧 Tech Stack

- **Frontend**: Next.js 16.3.6 + React 19.3.0
- **Language**: TypeScript 5.8.3
- **Styling**: TailwindCSS 4.1.18
- **Video Player**: ArtPlayer 5.4.0 + HLS.js 1.7.3
- **State Management**: TanStack Query 5.103.1 (fully migrated, optimized data fetching and caching)
- **Database**: Upstash Redis / Kvrocks / SQLite (three storage backends available)
- **Deployment**: Docker / Vercel / Render / Tencent EdgeOne

## 📜 Changelog

See [CHANGELOG](CHANGELOG) for all version updates.

## 🔐 Security & Privacy

For detailed security configuration and privacy protection, see [Security Documentation](docs/security/SECURITY.md).

## 📄 License

[![CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

This project is licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

**This means**:

- ✅ You are free to share, copy, and modify this project
- ✅ You must give appropriate credit and provide a link to the license
- ❌ You may not use this project for commercial purposes
- ⚠️ If you remix, transform, or build upon the material, you must distribute your contributions under the same license

© 2025-2026 LunaTV Enhanced Edition & Contributors

Based on [MoonTV](https://github.com/MoonTechLab/LunaTV).

## 🙏 Acknowledgments

### Original Projects

- [MoonTV](https://github.com/MoonTechLab/LunaTV) — Original project
- [Selene](https://github.com/MoonTechLab/Selene) — Official mobile APP (iOS / Android phones)
- [Selene-TV](https://github.com/MoonTechLab/Selene-TV) — Official Android TV client, optimized for remote control devices
- [LibreTV](https://github.com/LibreSpark/LibreTV) — Inspiration source

### Core Dependencies

- [Next.js](https://nextjs.org/) — React framework
- [ArtPlayer](https://github.com/zhw2590582/ArtPlayer) — Powerful web video player
- [HLS.js](https://github.com/video-dev/hls.js) — HLS streaming support
- [TanStack Virtual](https://github.com/TanStack/virtual) — Virtual scrolling component
- [Tailwind CSS](https://tailwindcss.com/) — CSS framework

### Data Sources & Services

- [Douban](https://movie.douban.com/) — Movie information data
- [TMDB](https://www.themoviedb.org/) — Movie database
- [Bangumi](https://bangumi.tv/) — Anime information

### Design & Implementation References

This project references design ideas and implementations from these excellent open-source projects:

- **[MoonTVPlus](https://github.com/mtvpls/MoonTVPlus)** — Watch room sync playback, mobile optimization
- **[DecoTV](https://github.com/Decohererk/DecoTV)** — TVBox security strategy, performance optimization, UI design

Thanks to these projects and their authors for their open-source contributions!

### Special Thanks

- All sites providing free video APIs
- Open-source community contributors
- Users who provide feedback

---

## 📊 Star History

<a href="https://www.star-history.com/?repos=SzeMeng76%2FLunaTV&type=date&legend=top-left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=SzeMeng76/LunaTV&type=date&theme=dark&legend=top-left&sealed_token=iij9XuMQwh5rb8SNAKGkKG5rQoIEeYszjWID7ySfhAdCizmcs0StkAebYFZMZOzsSKDK1sYEu3OfbTZO9KQmhzwxg11xBpI8j_clH-lZWfr14521J0-L7Q" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=SzeMeng76/LunaTV&type=date&legend=top-left&sealed_token=iij9XuMQwh5rb8SNAKGkKG5rQoIEeYszjWID7ySfhAdCizmcs0StkAebYFZMZOzsSKDK1sYEu3OfbTZO9KQmhzwxg11xBpI8j_clH-lZWfr14521J0-L7Q" />
    <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=SzeMeng76/LunaTV&type=date&legend=top-left&sealed_token=iij9XuMQwh5rb8SNAKGkKG5rQoIEeYszjWID7ySfhAdCizmcs0StkAebYFZMZOzsSKDK1sYEu3OfbTZO9KQmhzwxg11xBpI8j_clH-lZWfr14521J0-L7Q" />
  </picture>
</a>

---

<div align="center">

**If this project helps you, please give it a ⭐ Star!**

Made with ❤️ by LunaTV Enhanced Edition Team

</div>
