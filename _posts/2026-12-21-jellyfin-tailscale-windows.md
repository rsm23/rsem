---
title: "My Windows Jellyfin setup with Tailscale"
description: "How I run Jellyfin on a Windows PC, reach it over Tailscale, and check where playback problems start."
---

My Jellyfin server runs on a separate Windows PC. It scans my media folders and serves the library to my TVs and other devices. Tailscale gives my devices a route back to that PC when they’re on a different network. Windows also runs a separate service for Jellyfin’s remote HTTPS endpoint.

## What runs on the PC

The Jellyfin server, Tailscale, and the HTTPS service are all configured to start automatically. Jellyfin owns the library and streams the media. Tailscale connects the PC to my tailnet, the private network shared by my enrolled devices. Jellyfin still requires its own sign-in.

I keep track of three addresses, each for a different check.

| What I’m checking | Address to substitute |
| --- | --- |
| Jellyfin from the Windows PC itself | `<LOCAL_JELLYFIN_BASE_URL>` |
| The Windows PC from another Tailscale device | `<WINDOWS_TAILNET_HOST_OR_IP>` |
| Jellyfin from a remote client | `<REMOTE_JELLYFIN_HTTPS_URL>` |

Use the local Jellyfin base URL without a trailing slash in the examples below. For the tailnet check, use the PC’s Tailscale address or its MagicDNS name if you have MagicDNS enabled.

## What I check after an update

I start with Jellyfin on the Windows PC. Its health endpoint returned HTTP 200 on my setup, which gave me a baseline before checking access from another device.

```powershell
(Invoke-WebRequest -Uri '<LOCAL_JELLYFIN_BASE_URL>/health').StatusCode
```

I also check that the Tailscale backend is running and that the device is online. This prints just the two fields I need.

```powershell
$status = tailscale status --json | ConvertFrom-Json
$status.BackendState
$status.Self.Online
```

From another device on the tailnet, I can test whether Tailscale reaches the Windows PC.

```powershell
tailscale ping '<WINDOWS_TAILNET_HOST_OR_IP>'
```

For the full check, I open `<REMOTE_JELLYFIN_HTTPS_URL>` in a Jellyfin client from a different network, sign in, and start a video. A successful ping confirms a path to the device. Playback also depends on the HTTPS endpoint, Jellyfin, and the client. The separate checks help me find which one needs attention.

## When a TV buffers

One 4K HDR movie kept buffering on my LG TV. In Jellyfin’s logs, the server was remuxing it into HLS segments and repeatedly restarting at the same playback positions. Plex used Direct Play for the same file on the same TV.

That comparison gave me a better place to start than changing the network. Direct Play sends the original file. Remuxing repackages the streams for the player, and video transcoding re-encodes the video. Now when only one title or client struggles, I check the playback method in Jellyfin’s dashboard and compare the same file on another client before changing Tailscale or Windows settings.
